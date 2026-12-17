import { BLANKET_TYPES } from "../constants.js";

const STORAGE_KEY = "blanket_run_browser_demo_v1";

function buildInitialDemoState() {
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60_000).toISOString();

  return {
    inventory: [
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
      },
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
      },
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
      },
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
    ],
    requests: [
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
        status: "PENDING",
        notes: "Heating unit partial outage on 2nd floor; temperatures dropping below -6C tonight.",
        deliveryId: null,
        reviewedBy: null,
        reviewNotes: "",
        reviewedAt: null,
        createdAt: minsAgo(18),
        updatedAt: minsAgo(18)
      },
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
        status: "PENDING",
        notes: "12 new families arrived from storm shelter transfer.",
        deliveryId: null,
        reviewedBy: null,
        reviewNotes: "",
        reviewedAt: null,
        createdAt: minsAgo(42),
        updatedAt: minsAgo(42)
      },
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
        status: "APPROVED",
        notes: "Late-night intake surge expected.",
        deliveryId: "del-2001",
        reviewedBy: "Coordinator Sam",
        reviewNotes: "Approved from Central Winter Hub stock.",
        reviewedAt: minsAgo(35),
        createdAt: minsAgo(80),
        updatedAt: minsAgo(35)
      },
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
        status: "APPROVED",
        notes: "Overnight warming cots.",
        deliveryId: "del-2002",
        reviewedBy: "Coordinator Sam",
        reviewNotes: "Dispatched via volunteer courier.",
        reviewedAt: minsAgo(75),
        createdAt: minsAgo(140),
        updatedAt: minsAgo(75)
      },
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
        status: "APPROVED",
        notes: "Weekend overflow capacity.",
        deliveryId: "del-2003",
        reviewedBy: "Coordinator Sam",
        reviewNotes: "Volunteer pickup scheduled.",
        reviewedAt: minsAgo(110),
        createdAt: minsAgo(190),
        updatedAt: minsAgo(110)
      }
    ],
    deliveries: [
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
        status: "AVAILABLE",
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
      },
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
        status: "PICKED_UP",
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
      },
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
        status: "ASSIGNED",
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
  };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = buildInitialDemoState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return buildInitialDemoState();
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

function shortId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export const demoClient = {
  reset() {
    const initial = buildInitialDemoState();
    saveState(initial);
    return initial;
  },

  async getHealth() {
    return {
      status: "ok",
      storageMode: "browser-demo",
      isAwsConnected: false
    };
  },

  async getDashboardStats() {
    const state = loadState();
    const inventory = state.inventory.reduce(
      (acc, item) => {
        acc.availableBlankets += item.quantityAvailable || 0;
        acc.allocatedBlankets += item.quantityAllocated || 0;
        acc.deliveredBlankets += item.quantityDelivered || 0;
        return acc;
      },
      { availableBlankets: 0, allocatedBlankets: 0, deliveredBlankets: 0 }
    );

    const requests = {
      total: state.requests.length,
      pending: state.requests.filter((r) => r.status === "PENDING").length,
      approved: state.requests.filter((r) => r.status === "APPROVED").length,
      rejected: state.requests.filter((r) => r.status === "REJECTED").length,
      criticalPending: state.requests.filter((r) => r.status === "PENDING" && r.urgency === "CRITICAL").length,
      pendingBlanketsNeeded: state.requests
        .filter((r) => r.status === "PENDING")
        .reduce((sum, r) => sum + (r.quantityRequested || 0), 0)
    };

    const deliveries = {
      total: state.deliveries.length,
      availableToClaim: state.deliveries.filter((d) => d.status === "AVAILABLE").length,
      assigned: state.deliveries.filter((d) => d.status === "ASSIGNED").length,
      pickedUp: state.deliveries.filter((d) => d.status === "PICKED_UP").length,
      delivered: state.deliveries.filter((d) => d.status === "DELIVERED").length,
      activeInProgress: state.deliveries.filter((d) => d.status === "ASSIGNED" || d.status === "PICKED_UP").length
    };

    return { inventory, requests, deliveries, generatedAt: new Date().toISOString() };
  },

  async getInventory() {
    const state = loadState();
    return { items: state.inventory };
  },

  async addInventory(payload) {
    const qty = Number(payload.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error("Quantity must be a positive whole number.");
    }
    const state = loadState();
    const item = state.inventory.find((i) => i.itemId === payload.itemId);
    if (!item) {
      throw new Error("Invalid blanket type selected.");
    }
    const now = new Date().toISOString();
    item.quantityAvailable += qty;
    item.lastDonor = payload.donorSource?.trim() || "Community Donation";
    item.storageHub = payload.storageHub?.trim() || "Central Winter Hub";
    item.updatedAt = now;
    saveState(state);
    return { item };
  },

  async listRequests(statusFilter) {
    const state = loadState();
    const items = statusFilter
      ? state.requests.filter((r) => r.status === statusFilter)
      : state.requests;
    return {
      items: [...items].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    };
  },

  async createRequest(payload) {
    const qty = Number(payload.quantityRequested);
    if (!payload.shelterName?.trim() || !payload.location?.trim()) {
      throw new Error("Shelter name and location are required.");
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error("Requested quantity must be a positive whole number.");
    }
    const catalog = BLANKET_TYPES.find((b) => b.itemId === payload.itemId);
    if (!catalog) {
      throw new Error("Invalid blanket type.");
    }

    const state = loadState();
    const now = new Date().toISOString();
    const record = {
      requestId: shortId("req"),
      shelterName: payload.shelterName.trim(),
      location: payload.location.trim(),
      contactName: payload.contactName?.trim() || "",
      contactPhone: payload.contactPhone?.trim() || "",
      itemId: payload.itemId,
      blanketType: catalog.label,
      quantityRequested: qty,
      urgency: payload.urgency,
      status: "PENDING",
      notes: payload.notes?.trim() || "",
      deliveryId: null,
      reviewedBy: null,
      reviewNotes: "",
      reviewedAt: null,
      createdAt: now,
      updatedAt: now
    };
    state.requests.unshift(record);
    saveState(state);
    return { item: record };
  },

  async reviewRequest(requestId, payload) {
    const state = loadState();
    const request = state.requests.find((r) => r.requestId === requestId);
    if (!request) throw new Error("Request not found.");
    if (request.status !== "PENDING") {
      throw new Error(`Request is already ${request.status}.`);
    }

    const now = new Date().toISOString();
    if (payload.decision === "REJECTED") {
      request.status = "REJECTED";
      request.reviewedBy = payload.reviewedBy || "NGO Coordinator";
      request.reviewNotes = payload.reviewNotes || "";
      request.reviewedAt = now;
      request.updatedAt = now;
      saveState(state);
      return { request };
    }

    const stock = state.inventory.find((i) => i.itemId === request.itemId);
    if (!stock || stock.quantityAvailable < request.quantityRequested) {
      throw new Error(
        `Insufficient ${request.blanketType} stock (available: ${stock?.quantityAvailable || 0}, requested: ${request.quantityRequested}).`
      );
    }

    const deliveryId = shortId("del");
    stock.quantityAvailable -= request.quantityRequested;
    stock.quantityAllocated += request.quantityRequested;
    stock.updatedAt = now;

    request.status = "APPROVED";
    request.deliveryId = deliveryId;
    request.reviewedBy = payload.reviewedBy || "NGO Coordinator";
    request.reviewNotes = payload.reviewNotes || "";
    request.reviewedAt = now;
    request.updatedAt = now;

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
      status: "AVAILABLE",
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
    state.deliveries.unshift(delivery);
    saveState(state);
    return { request, delivery, inventoryItem: stock };
  },

  async listDeliveries(statusFilter) {
    const state = loadState();
    const items = statusFilter
      ? state.deliveries.filter((d) => d.status === statusFilter)
      : state.deliveries;
    return {
      items: [...items].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
    };
  },

  async claimDelivery(deliveryId, payload) {
    if (!payload.volunteerName?.trim()) {
      throw new Error("Volunteer name is required to claim a delivery.");
    }
    const state = loadState();
    const delivery = state.deliveries.find((d) => d.deliveryId === deliveryId);
    if (!delivery) throw new Error("Delivery not found.");
    if (delivery.status !== "AVAILABLE" || delivery.volunteerId) {
      throw new Error(`Delivery has already been claimed by ${delivery.volunteerName || "another volunteer"}.`);
    }

    const now = new Date().toISOString();
    delivery.status = "ASSIGNED";
    delivery.volunteerId = `vol-${payload.volunteerName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    delivery.volunteerName = payload.volunteerName.trim();
    delivery.volunteerPhone = payload.volunteerPhone?.trim() || "";
    delivery.vehicleType = payload.vehicleType || "Car / Hatch";
    delivery.claimedAt = now;
    delivery.updatedAt = now;
    saveState(state);
    return { item: delivery };
  },

  async updateDeliveryStatus(deliveryId, payload) {
    const state = loadState();
    const delivery = state.deliveries.find((d) => d.deliveryId === deliveryId);
    if (!delivery) throw new Error("Delivery not found.");

    const validNext = {
      ASSIGNED: "PICKED_UP",
      PICKED_UP: "DELIVERED"
    };
    if (validNext[delivery.status] !== payload.status) {
      throw new Error(`Cannot transition delivery from ${delivery.status} to ${payload.status}.`);
    }

    const now = new Date().toISOString();
    delivery.status = payload.status;
    if (payload.status === "PICKED_UP") {
      delivery.pickedUpAt = now;
    } else if (payload.status === "DELIVERED") {
      delivery.deliveredAt = now;
      const stock = state.inventory.find((i) => i.itemId === delivery.itemId);
      if (stock) {
        stock.quantityAllocated = Math.max(0, stock.quantityAllocated - delivery.quantity);
        stock.quantityDelivered += delivery.quantity;
        stock.updatedAt = now;
      }
    }
    delivery.updatedAt = now;
    saveState(state);
    return { item: delivery };
  }
};
