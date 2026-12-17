import {
  GetCommand,
  PutCommand,
  QueryCommand,
  ScanCommand,
  TransactWriteCommand,
  UpdateCommand
} from "@aws-sdk/lib-dynamodb";
import { BLANKET_TYPES, DELIVERY_STATUS, REQUEST_STATUS } from "../config/constants.mjs";
import { getDynamoDocumentClient, getStorageMode, getTableNames } from "./dynamo-client.mjs";
import { HttpError } from "./http.mjs";
import { MemoryRepository } from "./memory-store.mjs";
import { assertValidDeliveryTransition } from "./validation.mjs";

export class DynamoRepository {
  constructor(docClient = getDynamoDocumentClient(), tables = getTableNames()) {
    this.docClient = docClient;
    this.tables = tables;
  }

  async listInventory() {
    const res = await this.docClient.send(
      new ScanCommand({
        TableName: this.tables.inventoryTable
      })
    );

    const byId = new Map((res.Items || []).map((item) => [item.itemId, item]));
    return BLANKET_TYPES.map((catalogItem) => {
      const existing = byId.get(catalogItem.itemId);
      if (existing) {
        return existing;
      }
      return {
        itemId: catalogItem.itemId,
        blanketType: catalogItem.label,
        description: catalogItem.description,
        quantityAvailable: 0,
        quantityAllocated: 0,
        quantityDelivered: 0,
        lastDonor: "-",
        storageHub: "Central Winter Hub",
        createdAt: null,
        updatedAt: null
      };
    });
  }

  async addInventory({ itemId, quantity, donorSource, storageHub, notes }) {
    const catalogItem = BLANKET_TYPES.find((b) => b.itemId === itemId);
    const now = new Date().toISOString();

    const res = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tables.inventoryTable,
        Key: { itemId },
        UpdateExpression: [
          "SET blanketType = if_not_exists(blanketType, :label)",
          "description = if_not_exists(description, :desc)",
          "quantityAvailable = if_not_exists(quantityAvailable, :zero) + :qty",
          "quantityAllocated = if_not_exists(quantityAllocated, :zero)",
          "quantityDelivered = if_not_exists(quantityDelivered, :zero)",
          "lastDonor = :donor",
          "storageHub = :hub",
          "lastNotes = :notes",
          "createdAt = if_not_exists(createdAt, :now)",
          "updatedAt = :now"
        ].join(", "),
        ExpressionAttributeValues: {
          ":label": catalogItem.label,
          ":desc": catalogItem.description,
          ":zero": 0,
          ":qty": quantity,
          ":donor": donorSource,
          ":hub": storageHub,
          ":notes": notes,
          ":now": now
        },
        ReturnValues: "ALL_NEW"
      })
    );

    return res.Attributes;
  }

  async listRequests(statusFilter) {
    let items;
    if (statusFilter) {
      const res = await this.docClient.send(
        new QueryCommand({
          TableName: this.tables.requestsTable,
          IndexName: "StatusCreatedAtIndex",
          KeyConditionExpression: "#status = :status",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: { ":status": statusFilter },
          ScanIndexForward: false
        })
      );
      items = res.Items || [];
    } else {
      const res = await this.docClient.send(
        new ScanCommand({
          TableName: this.tables.requestsTable
        })
      );
      items = res.Items || [];
    }

    return items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }

  async createRequest(input, requestId) {
    const catalogItem = BLANKET_TYPES.find((b) => b.itemId === input.itemId);
    const now = new Date().toISOString();

    const record = {
      requestId,
      shelterName: input.shelterName,
      location: input.location,
      contactName: input.contactName,
      contactPhone: input.contactPhone,
      itemId: input.itemId,
      blanketType: catalogItem.label,
      quantityRequested: input.quantityRequested,
      urgency: input.urgency,
      status: REQUEST_STATUS.PENDING,
      notes: input.notes,
      deliveryId: null,
      reviewedBy: null,
      reviewNotes: "",
      reviewedAt: null,
      createdAt: now,
      updatedAt: now
    };

    try {
      await this.docClient.send(
        new PutCommand({
          TableName: this.tables.requestsTable,
          Item: record,
          ConditionExpression: "attribute_not_exists(requestId)"
        })
      );
    } catch (err) {
      if (err?.name === "ConditionalCheckFailedException") {
        throw new HttpError(409, "DUPLICATE_REQUEST", "Request ID already exists.");
      }
      throw err;
    }

    return record;
  }

  async approveRequest({ requestId, deliveryId, reviewedBy, reviewNotes }) {
    const existingRes = await this.docClient.send(
      new GetCommand({
        TableName: this.tables.requestsTable,
        Key: { requestId }
      })
    );

    const request = existingRes.Item;
    if (!request) {
      throw new HttpError(404, "NOT_FOUND", `Shelter request '${requestId}' was not found.`);
    }
    if (request.status !== REQUEST_STATUS.PENDING) {
      throw new HttpError(
        409,
        "REQUEST_ALREADY_REVIEWED",
        `Request '${requestId}' is already ${request.status}.`
      );
    }

    const now = new Date().toISOString();
    const delivery = {
      deliveryId,
      requestId,
      shelterName: request.shelterName,
      location: request.location,
      contactName: request.contactName,
      contactPhone: request.contactPhone,
      itemId: request.itemId,
      blanketType: request.blanketType,
      quantity: request.quantityRequested,
      urgency: request.urgency,
      status: DELIVERY_STATUS.AVAILABLE,
      notes: request.notes || "",
      createdAt: now,
      updatedAt: now
    };

    try {
      await this.docClient.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: this.tables.requestsTable,
                Key: { requestId },
                ConditionExpression: "attribute_exists(requestId) AND #status = :pending",
                UpdateExpression:
                  "SET #status = :approved, deliveryId = :deliveryId, reviewedBy = :reviewedBy, reviewNotes = :reviewNotes, reviewedAt = :now, updatedAt = :now",
                ExpressionAttributeNames: { "#status": "status" },
                ExpressionAttributeValues: {
                  ":pending": REQUEST_STATUS.PENDING,
                  ":approved": REQUEST_STATUS.APPROVED,
                  ":deliveryId": deliveryId,
                  ":reviewedBy": reviewedBy,
                  ":reviewNotes": reviewNotes,
                  ":now": now
                }
              }
            },
            {
              Update: {
                TableName: this.tables.inventoryTable,
                Key: { itemId: request.itemId },
                ConditionExpression: "attribute_exists(itemId) AND quantityAvailable >= :qty",
                UpdateExpression:
                  "SET quantityAvailable = quantityAvailable - :qty, quantityAllocated = if_not_exists(quantityAllocated, :zero) + :qty, updatedAt = :now",
                ExpressionAttributeValues: {
                  ":qty": request.quantityRequested,
                  ":zero": 0,
                  ":now": now
                }
              }
            },
            {
              Put: {
                TableName: this.tables.deliveriesTable,
                Item: delivery,
                ConditionExpression: "attribute_not_exists(deliveryId)"
              }
            }
          ]
        })
      );
    } catch (err) {
      if (err?.name === "TransactionCanceledException") {
        const reasons = err.CancellationReasons || [];
        if (reasons[0]?.Code === "ConditionalCheckFailed") {
          throw new HttpError(
            409,
            "REQUEST_ALREADY_REVIEWED",
            `Request '${requestId}' was already reviewed.`
          );
        }
        if (reasons[1]?.Code === "ConditionalCheckFailed") {
          throw new HttpError(
            409,
            "INSUFFICIENT_INVENTORY",
            `Insufficient ${request.blanketType} blankets in stock to approve ${request.quantityRequested} units.`
          );
        }
        throw new HttpError(409, "TRANSACTION_CONFLICT", "Approval transaction conflicted with current state.");
      }
      throw err;
    }

    return {
      request: {
        ...request,
        status: REQUEST_STATUS.APPROVED,
        deliveryId,
        reviewedBy,
        reviewNotes,
        reviewedAt: now,
        updatedAt: now
      },
      delivery
    };
  }

  async rejectRequest({ requestId, reviewedBy, reviewNotes }) {
    const now = new Date().toISOString();

    try {
      const res = await this.docClient.send(
        new UpdateCommand({
          TableName: this.tables.requestsTable,
          Key: { requestId },
          ConditionExpression: "attribute_exists(requestId) AND #status = :pending",
          UpdateExpression:
            "SET #status = :rejected, reviewedBy = :reviewedBy, reviewNotes = :reviewNotes, reviewedAt = :now, updatedAt = :now",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: {
            ":pending": REQUEST_STATUS.PENDING,
            ":rejected": REQUEST_STATUS.REJECTED,
            ":reviewedBy": reviewedBy,
            ":reviewNotes": reviewNotes,
            ":now": now
          },
          ReturnValues: "ALL_NEW"
        })
      );
      return { request: res.Attributes };
    } catch (err) {
      if (err?.name === "ConditionalCheckFailedException") {
        const check = await this.docClient.send(
          new GetCommand({
            TableName: this.tables.requestsTable,
            Key: { requestId }
          })
        );
        if (!check.Item) {
          throw new HttpError(404, "NOT_FOUND", `Shelter request '${requestId}' was not found.`);
        }
        throw new HttpError(
          409,
          "REQUEST_ALREADY_REVIEWED",
          `Request '${requestId}' is already ${check.Item.status}.`
        );
      }
      throw err;
    }
  }

  async listDeliveries(statusFilter) {
    let items;
    if (statusFilter) {
      const res = await this.docClient.send(
        new QueryCommand({
          TableName: this.tables.deliveriesTable,
          IndexName: "StatusCreatedAtIndex",
          KeyConditionExpression: "#status = :status",
          ExpressionAttributeNames: { "#status": "status" },
          ExpressionAttributeValues: { ":status": statusFilter },
          ScanIndexForward: false
        })
      );
      items = res.Items || [];
    } else {
      const res = await this.docClient.send(
        new ScanCommand({
          TableName: this.tables.deliveriesTable
        })
      );
      items = res.Items || [];
    }

    return items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }

  async claimDelivery({ deliveryId, volunteerId, volunteerName, volunteerPhone, vehicleType }) {
    const now = new Date().toISOString();

    try {
      // Atomic conditional write prevents two volunteers from claiming the same delivery.
      const res = await this.docClient.send(
        new UpdateCommand({
          TableName: this.tables.deliveriesTable,
          Key: { deliveryId },
          ConditionExpression:
            "attribute_exists(deliveryId) AND #status = :available AND attribute_not_exists(volunteerId)",
          UpdateExpression:
            "SET #status = :assigned, volunteerId = :volunteerId, volunteerName = :volunteerName, volunteerPhone = :volunteerPhone, vehicleType = :vehicleType, claimedAt = :now, updatedAt = :now",
          ExpressionAttributeNames: {
            "#status": "status"
          },
          ExpressionAttributeValues: {
            ":available": DELIVERY_STATUS.AVAILABLE,
            ":assigned": DELIVERY_STATUS.ASSIGNED,
            ":volunteerId": volunteerId,
            ":volunteerName": volunteerName,
            ":volunteerPhone": volunteerPhone,
            ":vehicleType": vehicleType,
            ":now": now
          },
          ReturnValues: "ALL_NEW"
        })
      );

      return res.Attributes;
    } catch (err) {
      if (err?.name === "ConditionalCheckFailedException") {
        const existingRes = await this.docClient.send(
          new GetCommand({
            TableName: this.tables.deliveriesTable,
            Key: { deliveryId }
          })
        );
        if (!existingRes.Item) {
          throw new HttpError(404, "NOT_FOUND", `Delivery '${deliveryId}' was not found.`);
        }
        throw new HttpError(
          409,
          "DELIVERY_ALREADY_CLAIMED",
          `Delivery '${deliveryId}' has already been claimed by ${existingRes.Item.volunteerName || "another volunteer"}.`
        );
      }
      throw err;
    }
  }

  async updateDeliveryStatus({ deliveryId, nextStatus, notes }) {
    const existingRes = await this.docClient.send(
      new GetCommand({
        TableName: this.tables.deliveriesTable,
        Key: { deliveryId }
      })
    );
    const current = existingRes.Item;
    if (!current) {
      throw new HttpError(404, "NOT_FOUND", `Delivery '${deliveryId}' was not found.`);
    }

    assertValidDeliveryTransition(current.status, nextStatus);

    const now = new Date().toISOString();

    if (nextStatus === DELIVERY_STATUS.PICKED_UP) {
      try {
        const res = await this.docClient.send(
          new UpdateCommand({
            TableName: this.tables.deliveriesTable,
            Key: { deliveryId },
            ConditionExpression: "attribute_exists(deliveryId) AND #status = :expected",
            UpdateExpression: notes
              ? "SET #status = :next, pickedUpAt = :now, updatedAt = :now, notes = :notes"
              : "SET #status = :next, pickedUpAt = :now, updatedAt = :now",
            ExpressionAttributeNames: { "#status": "status" },
            ExpressionAttributeValues: {
              ":expected": current.status,
              ":next": nextStatus,
              ":now": now,
              ...(notes ? { ":notes": notes } : {})
            },
            ReturnValues: "ALL_NEW"
          })
        );
        return res.Attributes;
      } catch (err) {
        if (err?.name === "ConditionalCheckFailedException") {
          throw new HttpError(
            409,
            "CONCURRENT_STATUS_UPDATE",
            "Delivery status changed concurrently. Please refresh and try again."
          );
        }
        throw err;
      }
    }

    // Transition to DELIVERED atomically reconciles allocated vs delivered inventory
    try {
      await this.docClient.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Update: {
                TableName: this.tables.deliveriesTable,
                Key: { deliveryId },
                ConditionExpression: "attribute_exists(deliveryId) AND #status = :expected",
                UpdateExpression: notes
                  ? "SET #status = :next, deliveredAt = :now, updatedAt = :now, notes = :notes"
                  : "SET #status = :next, deliveredAt = :now, updatedAt = :now",
                ExpressionAttributeNames: { "#status": "status" },
                ExpressionAttributeValues: {
                  ":expected": current.status,
                  ":next": nextStatus,
                  ":now": now,
                  ...(notes ? { ":notes": notes } : {})
                }
              }
            },
            {
              Update: {
                TableName: this.tables.inventoryTable,
                Key: { itemId: current.itemId },
                ConditionExpression: "attribute_exists(itemId) AND quantityAllocated >= :qty",
                UpdateExpression:
                  "SET quantityAllocated = quantityAllocated - :qty, quantityDelivered = if_not_exists(quantityDelivered, :zero) + :qty, updatedAt = :now",
                ExpressionAttributeValues: {
                  ":qty": current.quantity,
                  ":zero": 0,
                  ":now": now
                }
              }
            }
          ]
        })
      );
    } catch (err) {
      if (err?.name === "TransactionCanceledException") {
        throw new HttpError(
          409,
          "CONCURRENT_STATUS_UPDATE",
          "Delivery completion conflicted with current delivery or inventory state."
        );
      }
      throw err;
    }

    return {
      ...current,
      status: nextStatus,
      ...(notes ? { notes } : {}),
      deliveredAt: now,
      updatedAt: now
    };
  }
}

let sharedMemoryRepo = null;

export function getRepository() {
  if (getStorageMode() === "dynamodb") {
    return new DynamoRepository();
  }
  if (!sharedMemoryRepo) {
    sharedMemoryRepo = new MemoryRepository({ seeded: true });
  }
  return sharedMemoryRepo;
}
