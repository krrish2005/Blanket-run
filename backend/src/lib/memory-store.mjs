import { BLANKET_TYPES, DELIVERY_STATUS, REQUEST_STATUS } from "../config/constants.mjs";
import { HttpError } from "./http.mjs";
import { assertValidDeliveryTransition } from "./validation.mjs";

export function createSeedData() {
  const now = new Date();
  const minsAgo = (m) => new Date(now.getTime() - m * 60_000).toISOString();

  const inventory = new Map([
    [
      "FLEECE",
      {
        itemId: "FLEECE",
        blanketType: "Thermal Fleece",
        description: BLANKET_TYPES[0].description,
        quantityAvailable: 145,
        quantityAllocated: 45,
        quantityDelivered: 80,
        lastDonor: "Northside Community Drive",
        storageHub: "Central Winter Hub",
        createdAt: minsAgo(600),
        updatedAt: minsAgo(25)
      }
    ],
    [
      "WOOL",
      {
        itemId: "WOOL",
        blanketType: "Heavy Wool",
        description: BLANKET_TYPES[1].description,
        quantityAvailable: 72,
        quantityAllocated: 30,
        quantityDelivered: 40,
        lastDonor: "Alpine Textile Co.",
        storageHub: "Central Winter Hub",
        createdAt: minsAgo(600),
        updatedAt: minsAgo(40)
      }
    ],
    [
      "EMERGENCY_FOIL",
      {
        itemId: "EMERGENCY_FOIL",
        blanketType: "Emergency Thermal Foil",
        description: BLANKET_TYPES[2].description,
        quantityAvailable: 210,
        quantityAllocated: 0,
        quantityDelivered: 120,
        lastDonor: "Metro Relief Foundation",
        storageHub: "East Transit Depot",
        createdAt: minsAgo(600),
        updatedAt: minsAgo(90)
      }
    ],
    [
      "QUILT",
      {
        itemId: "QUILT",
        blanketType: "Winter Quilt",
        description: BLANKET_TYPES[3].description,
        quantityAvailable: 38,
        quantityAllocated: 25,
        quantityDelivered: 15,
        lastDonor: "St. Jude Parish",
        storageHub: "Central Winter Hub",
        createdAt: minsAgo(600),
        updatedAt: minsAgo(55)
      }
    ]
  ]);

  const requests = new Map([
    [
      "req-1001",
      {
        requestId: "req-1001",
        shelterName: "Harborview Night Shelter",
        location: "412 Pier Ave, North District",
        contactName: "Maya Lin",
        contactPhone: "555-0142",
        itemId: "WOOL",
        blanketType: "Heavy Wool",
        quantityRequested: 35,
        urgency: "CRITICAL",
        status: REQUEST_STATUS.PENDING,
        notes: "Heating unit partial outage on 2nd floor; temperatures dropping below -6C tonight.",
        deliveryId: null,
        reviewedBy: null,
        reviewNotes: "",
        reviewedAt: null,
        createdAt: minsAgo(18),
        updatedAt: minsAgo(18)
      }
    ],
    [
      "req-1002",
      {
        requestId: "req-1002",
        shelterName: "Cedar Creek Family Refuge",
        location: "88 Cedar St, Westside",
        contactName: "David Okafor",
        contactPhone: "555-0198",
        itemId: "QUILT",
        blanketType: "Winter Quilt",
        quantityRequested: 20,
        urgency: "HIGH",
        status: REQUEST_STATUS.PENDING,
        notes: "12 new families arrived from storm shelter transfer.",
        deliveryId: null,
        reviewedBy: null,
        reviewNotes: "",
        reviewedAt: null,
        createdAt: minsAgo(42),
        updatedAt: minsAgo(42)
      }
    ],
    [
      "req-1003",
      {
        requestId: "req-1003",
        shelterName: "Union Station Outreach Hub",
        location: "15 Rail Plaza, Downtown",
        contactName: "Elena Torres",
        contactPhone: "555-0117",
        itemId: "FLEECE",
        blanketType: "Thermal Fleece",
        quantityRequested: 45,
        urgency: "HIGH",
        status: REQUEST_STATUS.APPROVED,
        notes: "Late-night intake surge expected.",
        deliveryId: "del-2001",
        reviewedBy: "Coordinator Sam",
        reviewNotes: "Approved from Central Winter Hub stock.",
        reviewedAt: minsAgo(35),
        createdAt: minsAgo(80),
        updatedAt: minsAgo(35)
      }
    ],
    [
      "req-1004",
      {
        requestId: "req-1004",
        shelterName: "Oakridge Warming Center",
        location: "290 Oakridge Rd, South",
        contactName: "Marcus Vance",
        contactPhone: "555-0165",
        itemId: "WOOL",
        blanketType: "Heavy Wool",
        quantityRequested: 30,
        urgency: "MEDIUM",
        status: REQUEST_STATUS.APPROVED,
        notes: "Overnight warming cots.",
        deliveryId: "del-2002",
        reviewedBy: "Coordinator Sam",
        reviewNotes: "Dispatched via volunteer courier.",
        reviewedAt: minsAgo(75),
        createdAt: minsAgo(140),
        updatedAt: minsAgo(75)
      }
    ],
    [
      "req-1005",
      {
        requestId: "req-1005",
        shelterName: "Meadowbrook Youth Hostel",
        location: "50 Meadow Ln, East",
        contactName: "Priya Nair",
        contactPhone: "555-0133",
        itemId: "QUILT",
        blanketType: "Winter Quilt",
        quantityRequested: 25,
        urgency: "LOW",
        status: REQUEST_STATUS.APPROVED,
        notes: "Weekend overflow capacity.",
        deliveryId: "del-2003",
        reviewedBy: "Coordinator Sam",
        reviewNotes: "Volunteer pickup scheduled.",
        reviewedAt: minsAgo(110),
        createdAt: minsAgo(190),
        updatedAt: minsAgo(110)
      }
    ]
  ]);

  const deliveries = new Map([
    [
      "del-2001",
      {
        deliveryId: "del-2001",
        requestId: "req-1003",
        shelterName: "Union Station Outreach Hub",
        location: "15 Rail Plaza, Downtown",
        contactName: "Elena Torres",
        contactPhone: "555-0117",
        itemId: "FLEECE",
        blanketType: "Thermal Fleece",
        quantity: 45,
        urgency: "HIGH",
        status: DELIVERY_STATUS.AVAILABLE,
        volunteerId: null,
        volunteerName: null,
        volunteerPhone: null,
        vehicleType: null,
        notes: "Pickup from Central Winter Hub loading bay B.",
        claimedAt: null,
        pickedUpAt: null,
        deliveredAt: null,
        createdAt: minsAgo(35),
        updatedAt: minsAgo(35)
      }
    ],
    [
      "del-2002",
      {
        deliveryId: "del-2002",
        requestId: "req-1004",
        shelterName: "Oakridge Warming Center",
        location: "290 Oakridge Rd, South",
        contactName: "Marcus Vance",
        contactPhone: "555-0165",
        itemId: "WOOL",
        blanketType: "Heavy Wool",
        quantity: 30,
        urgency: "MEDIUM",
        status: DELIVERY_STATUS.PICKED_UP,
        volunteerId: "vol-jordan",
        volunteerName: "Jordan Patel",
        volunteerPhone: "555-0188",
        vehicleType: "Cargo Van",
        notes: "En route via South Arterial.",
        claimedAt: minsAgo(60),
        pickedUpAt: minsAgo(20),
        deliveredAt: null,
        createdAt: minsAgo(75),
        updatedAt: minsAgo(20)
      }
    ],
    [
      "del-2003",
      {
        deliveryId: "del-2003",
        requestId: "req-1005",
        shelterName: "Meadowbrook Youth Hostel",
        location: "50 Meadow Ln, East",
        contactName: "Priya Nair",
        contactPhone: "555-0133",
        itemId: "QUILT",
        blanketType: "Winter Quilt",
        quantity: 25,
        urgency: "LOW",
        status: DELIVERY_STATUS.ASSIGNED,
        volunteerId: "vol-claire",
        volunteerName: "Claire Moreau",
        volunteerPhone: "555-0174",
        vehicleType: "SUV",
        notes: "Scheduled for hub pickup at 18:30.",
        claimedAt: minsAgo(90),
        pickedUpAt: null,
        deliveredAt: null,
        createdAt: minsAgo(110),
        updatedAt: minsAgo(90)
      }
    ]
  ]);

  return { inventory, requests, deliveries };
}

export class MemoryRepository {
  constructor({ seeded = true } = {}) {
    if (seeded) {
      const seed = createSeedData();
      this.inventory = seed.inventory;
      this.requests = seed.requests;
      this.deliveries = seed.deliveries;
    } else {
      this.inventory = new Map();
      this.requests = new Map();
      this.deliveries = new Map();
    }
  }

  async listInventory() {
    const byId = new Map(this.inventory);
    return BLANKET_TYPES.map((catalogItem) => {
      const existing = byId.get(catalogItem.itemId);
      if (existing) {
        return { ...existing };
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
    const existing = this.inventory.get(itemId);

    const updated = {
      itemId,
      blanketType: catalogItem.label,
      description: catalogItem.description,
      quantityAvailable: (existing?.quantityAvailable || 0) + quantity,
      quantityAllocated: existing?.quantityAllocated || 0,
      quantityDelivered: existing?.quantityDelivered || 0,
      lastDonor: donorSource,
      storageHub,
      lastNotes: notes,
      createdAt: existing?.createdAt || now,
      updatedAt: now
    };

    this.inventory.set(itemId, updated);
    return { ...updated };
  }

  async listRequests(statusFilter) {
    const all = Array.from(this.requests.values()).map((r) => ({ ...r }));
    const filtered = statusFilter ? all.filter((r) => r.status === statusFilter) : all;
    return filtered.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }

  async createRequest(input, requestId) {
    const catalogItem = BLANKET_TYPES.find((b) => b.itemId === input.itemId);
    const now = new Date().toISOString();

    if (this.requests.has(requestId)) {
      throw new HttpError(409, "DUPLICATE_REQUEST", "Request ID already exists.");
    }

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

    this.requests.set(requestId, record);
    return { ...record };
  }

  async approveRequest({ requestId, deliveryId, reviewedBy, reviewNotes }) {
    const request = this.requests.get(requestId);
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

    const stock = this.inventory.get(request.itemId);
    const available = stock?.quantityAvailable || 0;
    if (!stock || available < request.quantityRequested) {
      throw new HttpError(
        409,
        "INSUFFICIENT_INVENTORY",
        `Not enough ${request.blanketType} blankets in stock (available: ${available}, requested: ${request.quantityRequested}).`
      );
    }

    const now = new Date().toISOString();

    // Atomic in-memory transaction across inventory, request, and delivery
    const updatedStock = {
      ...stock,
      quantityAvailable: stock.quantityAvailable - request.quantityRequested,
      quantityAllocated: (stock.quantityAllocated || 0) + request.quantityRequested,
      updatedAt: now
    };

    const updatedRequest = {
      ...request,
      status: REQUEST_STATUS.APPROVED,
      deliveryId,
      reviewedBy,
      reviewNotes,
      reviewedAt: now,
      updatedAt: now
    };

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
      volunteerId: null,
      volunteerName: null,
      volunteerPhone: null,
      vehicleType: null,
      notes: request.notes || "",
      claimedAt: null,
      pickedUpAt: null,
      deliveredAt: null,
      createdAt: now,
      updatedAt: now
    };

    this.inventory.set(request.itemId, updatedStock);
    this.requests.set(requestId, updatedRequest);
    this.deliveries.set(deliveryId, delivery);

    return {
      request: { ...updatedRequest },
      delivery: { ...delivery },
      inventoryItem: { ...updatedStock }
    };
  }

  async rejectRequest({ requestId, reviewedBy, reviewNotes }) {
    const request = this.requests.get(requestId);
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
    const updatedRequest = {
      ...request,
      status: REQUEST_STATUS.REJECTED,
      reviewedBy,
      reviewNotes,
      reviewedAt: now,
      updatedAt: now
    };
    this.requests.set(requestId, updatedRequest);

    return { request: { ...updatedRequest } };
  }

  async listDeliveries(statusFilter) {
    const all = Array.from(this.deliveries.values()).map((d) => ({ ...d }));
    const filtered = statusFilter ? all.filter((d) => d.status === statusFilter) : all;
    return filtered.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  }

  async claimDelivery({ deliveryId, volunteerId, volunteerName, volunteerPhone, vehicleType }) {
    const current = this.deliveries.get(deliveryId);
    if (!current) {
      throw new HttpError(404, "NOT_FOUND", `Delivery '${deliveryId}' was not found.`);
    }

    // Mirrors DynamoDB ConditionExpression:
    // attribute_exists(deliveryId) AND #status = :available AND attribute_not_exists(volunteerId)
    if (current.status !== DELIVERY_STATUS.AVAILABLE || current.volunteerId) {
      throw new HttpError(
        409,
        "DELIVERY_ALREADY_CLAIMED",
        `Delivery '${deliveryId}' has already been claimed by ${current.volunteerName || "another volunteer"}.`
      );
    }

    const now = new Date().toISOString();
    const updated = {
      ...current,
      status: DELIVERY_STATUS.ASSIGNED,
      volunteerId,
      volunteerName,
      volunteerPhone,
      vehicleType,
      claimedAt: now,
      updatedAt: now
    };

    this.deliveries.set(deliveryId, updated);
    return { ...updated };
  }

  async updateDeliveryStatus({ deliveryId, nextStatus, notes }) {
    const current = this.deliveries.get(deliveryId);
    if (!current) {
      throw new HttpError(404, "NOT_FOUND", `Delivery '${deliveryId}' was not found.`);
    }

    assertValidDeliveryTransition(current.status, nextStatus);

    const now = new Date().toISOString();
    const updated = {
      ...current,
      status: nextStatus,
      ...(notes ? { notes } : {}),
      ...(nextStatus === DELIVERY_STATUS.PICKED_UP ? { pickedUpAt: now } : {}),
      ...(nextStatus === DELIVERY_STATUS.DELIVERED ? { deliveredAt: now } : {}),
      updatedAt: now
    };

    if (nextStatus === DELIVERY_STATUS.DELIVERED) {
      const stock = this.inventory.get(current.itemId);
      if (stock) {
        this.inventory.set(current.itemId, {
          ...stock,
          quantityAllocated: Math.max(0, (stock.quantityAllocated || 0) - current.quantity),
          quantityDelivered: (stock.quantityDelivered || 0) + current.quantity,
          updatedAt: now
        });
      }
    }

    this.deliveries.set(deliveryId, updated);
    return { ...updated };
  }
}
