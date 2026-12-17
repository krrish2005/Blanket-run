import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DELIVERY_STATUS, REQUEST_STATUS } from "../src/config/constants.mjs";
import { MemoryRepository } from "../src/lib/memory-store.mjs";
import { DynamoRepository } from "../src/lib/repository.mjs";
import { BlanketRunService } from "../src/services/blanketRunService.mjs";

describe("BlanketRunService - Inventory & Requests", () => {
  it("adds inventory and rejects invalid quantities", async () => {
    const repo = new MemoryRepository({ seeded: false });
    const service = new BlanketRunService(repo);

    const added = await service.addInventory({
      itemId: "FLEECE",
      quantity: 50,
      donorSource: "Winter Drive"
    });
    assert.equal(added.item.quantityAvailable, 50);

    const addedMore = await service.addInventory({
      itemId: "FLEECE",
      quantity: 25
    });
    assert.equal(addedMore.item.quantityAvailable, 75);

    await assert.rejects(
      () => service.addInventory({ itemId: "FLEECE", quantity: 0 }),
      (err) => err.statusCode === 400 && err.code === "VALIDATION_ERROR"
    );

    await assert.rejects(
      () => service.addInventory({ itemId: "FLEECE", quantity: -10 }),
      (err) => err.statusCode === 400 && err.code === "VALIDATION_ERROR"
    );

    await assert.rejects(
      () => service.addInventory({ itemId: "UNKNOWN", quantity: 10 }),
      (err) => err.statusCode === 400 && err.code === "VALIDATION_ERROR"
    );
  });

  it("approves request atomically, reserves stock, and prevents approval when stock is insufficient", async () => {
    const repo = new MemoryRepository({ seeded: false });
    const service = new BlanketRunService(repo);

    await service.addInventory({ itemId: "WOOL", quantity: 30 });

    const { item: req1 } = await service.createRequest({
      shelterName: "North Shelter",
      location: "100 Main St",
      itemId: "WOOL",
      quantityRequested: 20,
      urgency: "CRITICAL"
    });

    const { item: req2 } = await service.createRequest({
      shelterName: "South Shelter",
      location: "200 Oak Ave",
      itemId: "WOOL",
      quantityRequested: 15,
      urgency: "HIGH"
    });

    // First approval succeeds: 30 available -> 10 available, 20 allocated
    const approved = await service.reviewRequest(req1.requestId, {
      decision: "APPROVED",
      reviewedBy: "Lead Coordinator"
    });
    assert.equal(approved.request.status, REQUEST_STATUS.APPROVED);
    assert.equal(approved.delivery.status, DELIVERY_STATUS.AVAILABLE);
    assert.equal(approved.inventoryItem.quantityAvailable, 10);
    assert.equal(approved.inventoryItem.quantityAllocated, 20);

    // Second approval fails because only 10 remain while 15 requested
    await assert.rejects(
      () => service.reviewRequest(req2.requestId, { decision: "APPROVED" }),
      (err) => err.statusCode === 409 && err.code === "INSUFFICIENT_INVENTORY"
    );

    // Double review of req1 fails
    await assert.rejects(
      () => service.reviewRequest(req1.requestId, { decision: "REJECTED" }),
      (err) => err.statusCode === 409 && err.code === "REQUEST_ALREADY_REVIEWED"
    );
  });
});

describe("BlanketRunService - Duplicate Delivery Claim Prevention", () => {
  it("allows only one volunteer when two volunteers concurrently claim the same delivery", async () => {
    const repo = new MemoryRepository({ seeded: false });
    const service = new BlanketRunService(repo);

    await service.addInventory({ itemId: "FLEECE", quantity: 40 });
    const { item: req } = await service.createRequest({
      shelterName: "Harbor Shelter",
      location: "55 Pier St",
      itemId: "FLEECE",
      quantityRequested: 40,
      urgency: "HIGH"
    });
    const { delivery } = await service.reviewRequest(req.requestId, { decision: "APPROVED" });

    // Simulate simultaneous claim clicks by two volunteers
    const results = await Promise.allSettled([
      service.claimDelivery(delivery.deliveryId, {
        volunteerName: "Alice Kim",
        volunteerPhone: "555-0101",
        vehicleType: "SUV"
      }),
      service.claimDelivery(delivery.deliveryId, {
        volunteerName: "Bob Singh",
        volunteerPhone: "555-0202",
        vehicleType: "Van"
      })
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    assert.equal(fulfilled.length, 1, "Exactly one volunteer claim should succeed");
    assert.equal(rejected.length, 1, "The second concurrent claim must be rejected");
    assert.equal(rejected[0].reason.statusCode, 409);
    assert.equal(rejected[0].reason.code, "DELIVERY_ALREADY_CLAIMED");

    const deliveries = await service.listDeliveries();
    assert.equal(deliveries.items[0].status, DELIVERY_STATUS.ASSIGNED);
    assert.equal(deliveries.items[0].volunteerName, fulfilled[0].value.item.volunteerName);
  });

  it("sends atomic DynamoDB ConditionExpression and maps ConditionalCheckFailedException to 409", async () => {
    const sentCommands = [];
    const mockDocClient = {
      async send(command) {
        sentCommands.push(command);
        if (command.constructor.name === "UpdateCommand") {
          const err = new Error("The conditional request failed");
          err.name = "ConditionalCheckFailedException";
          throw err;
        }
        if (command.constructor.name === "GetCommand") {
          return {
            Item: {
              deliveryId: "del-999",
              status: DELIVERY_STATUS.ASSIGNED,
              volunteerName: "Existing Volunteer"
            }
          };
        }
        return {};
      }
    };

    const dynamoRepo = new DynamoRepository(mockDocClient, {
      inventoryTable: "Inv",
      requestsTable: "Req",
      deliveriesTable: "Del"
    });
    const service = new BlanketRunService(dynamoRepo);

    await assert.rejects(
      () =>
        service.claimDelivery("del-999", {
          volunteerName: "Late Volunteer"
        }),
      (err) =>
        err.statusCode === 409 &&
        err.code === "DELIVERY_ALREADY_CLAIMED" &&
        err.message.includes("Existing Volunteer")
    );

    const updateCmd = sentCommands.find((c) => c.constructor.name === "UpdateCommand");
    assert.ok(updateCmd, "Should issue an UpdateCommand");
    assert.equal(
      updateCmd.input.ConditionExpression,
      "attribute_exists(deliveryId) AND #status = :available AND attribute_not_exists(volunteerId)"
    );
    assert.equal(updateCmd.input.ExpressionAttributeValues[":available"], DELIVERY_STATUS.AVAILABLE);
    assert.equal(updateCmd.input.ExpressionAttributeValues[":assigned"], DELIVERY_STATUS.ASSIGNED);
  });
});

describe("BlanketRunService - Delivery Status Transitions & Stats", () => {
  it("enforces Assigned -> Picked Up -> Delivered transitions and reconciles inventory", async () => {
    const repo = new MemoryRepository({ seeded: false });
    const service = new BlanketRunService(repo);

    await service.addInventory({ itemId: "QUILT", quantity: 25 });
    const { item: req } = await service.createRequest({
      shelterName: "Eastside Haven",
      location: "90 Elm St",
      itemId: "QUILT",
      quantityRequested: 15,
      urgency: "MEDIUM"
    });
    const { delivery } = await service.reviewRequest(req.requestId, { decision: "APPROVED" });

    // Cannot mark PICKED_UP before claiming
    await assert.rejects(
      () => service.updateDeliveryStatus(delivery.deliveryId, { status: "PICKED_UP" }),
      (err) => err.statusCode === 409 && err.code === "INVALID_STATUS_TRANSITION"
    );

    await service.claimDelivery(delivery.deliveryId, { volunteerName: "Samira" });

    // Cannot jump directly from ASSIGNED to DELIVERED
    await assert.rejects(
      () => service.updateDeliveryStatus(delivery.deliveryId, { status: "DELIVERED" }),
      (err) => err.statusCode === 409 && err.code === "INVALID_STATUS_TRANSITION"
    );

    const pickedUp = await service.updateDeliveryStatus(delivery.deliveryId, {
      status: "PICKED_UP"
    });
    assert.equal(pickedUp.item.status, DELIVERY_STATUS.PICKED_UP);

    const delivered = await service.updateDeliveryStatus(delivery.deliveryId, {
      status: "DELIVERED"
    });
    assert.equal(delivered.item.status, DELIVERY_STATUS.DELIVERED);

    // Cannot revert DELIVERED -> PICKED_UP
    await assert.rejects(
      () => service.updateDeliveryStatus(delivery.deliveryId, { status: "PICKED_UP" }),
      (err) => err.statusCode === 409 && err.code === "INVALID_STATUS_TRANSITION"
    );

    const stats = await service.getDashboardStats();
    assert.equal(stats.inventory.availableBlankets, 10);
    assert.equal(stats.inventory.allocatedBlankets, 0);
    assert.equal(stats.inventory.deliveredBlankets, 15);
    assert.equal(stats.deliveries.delivered, 1);
  });
});
