import crypto from "node:crypto";
import { DELIVERY_STATUS, REQUEST_STATUS, URGENCY_LEVELS } from "../config/constants.mjs";
import { HttpError } from "../lib/http.mjs";
import {
  validateAddInventory,
  validateClaimDelivery,
  validateCreateRequest,
  validateDeliveryStatusUpdate,
  validateReviewDecision
} from "../lib/validation.mjs";

export class BlanketRunService {
  constructor(repository) {
    this.repo = repository;
  }

  async getInventory() {
    const items = await this.repo.listInventory();
    const totals = items.reduce(
      (acc, item) => {
        acc.totalAvailable += item.quantityAvailable || 0;
        acc.totalAllocated += item.quantityAllocated || 0;
        acc.totalDelivered += item.quantityDelivered || 0;
        return acc;
      },
      { totalAvailable: 0, totalAllocated: 0, totalDelivered: 0 }
    );
    return { items, summary: totals };
  }

  async addInventory(rawBody) {
    const input = validateAddInventory(rawBody);
    const item = await this.repo.addInventory(input);
    return { item };
  }

  async listRequests(statusFilter) {
    let normalizedStatus = null;
    if (statusFilter) {
      normalizedStatus = String(statusFilter).trim().toUpperCase();
      if (!Object.values(REQUEST_STATUS).includes(normalizedStatus)) {
        throw new HttpError(
          400,
          "VALIDATION_ERROR",
          `Invalid status filter '${statusFilter}'. Valid values: PENDING, APPROVED, REJECTED.`
        );
      }
    }
    const items = await this.repo.listRequests(normalizedStatus);
    return { items };
  }

  async createRequest(rawBody) {
    const input = validateCreateRequest(rawBody);
    const requestId = `req-${crypto.randomUUID().slice(0, 8)}`;
    const item = await this.repo.createRequest(input, requestId);
    return { item };
  }

  async reviewRequest(requestId, rawBody) {
    if (!requestId) {
      throw new HttpError(400, "VALIDATION_ERROR", "requestId path parameter is required.");
    }
    const { decision, reviewedBy, reviewNotes } = validateReviewDecision(rawBody);

    if (decision === REQUEST_STATUS.APPROVED) {
      const deliveryId = `del-${crypto.randomUUID().slice(0, 8)}`;
      return this.repo.approveRequest({
        requestId,
        deliveryId,
        reviewedBy,
        reviewNotes
      });
    }

    return this.repo.rejectRequest({
      requestId,
      reviewedBy,
      reviewNotes
    });
  }

  async listDeliveries(statusFilter) {
    let normalizedStatus = null;
    if (statusFilter) {
      normalizedStatus = String(statusFilter).trim().toUpperCase();
      if (!Object.values(DELIVERY_STATUS).includes(normalizedStatus)) {
        throw new HttpError(
          400,
          "VALIDATION_ERROR",
          `Invalid delivery status '${statusFilter}'. Valid values: AVAILABLE, ASSIGNED, PICKED_UP, DELIVERED.`
        );
      }
    }
    const items = await this.repo.listDeliveries(normalizedStatus);
    return { items };
  }

  async claimDelivery(deliveryId, rawBody) {
    if (!deliveryId) {
      throw new HttpError(400, "VALIDATION_ERROR", "deliveryId path parameter is required.");
    }
    const input = validateClaimDelivery(rawBody);
    const volunteerId =
      input.volunteerId ||
      `vol-${input.volunteerName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "member"}`;

    const delivery = await this.repo.claimDelivery({
      deliveryId,
      volunteerId,
      volunteerName: input.volunteerName,
      volunteerPhone: input.volunteerPhone,
      vehicleType: input.vehicleType
    });

    return { item: delivery };
  }

  async updateDeliveryStatus(deliveryId, rawBody) {
    if (!deliveryId) {
      throw new HttpError(400, "VALIDATION_ERROR", "deliveryId path parameter is required.");
    }
    const { status, notes } = validateDeliveryStatusUpdate(rawBody);
    const delivery = await this.repo.updateDeliveryStatus({
      deliveryId,
      nextStatus: status,
      notes
    });

    return { item: delivery };
  }

  async getDashboardStats() {
    const [inventoryItems, requests, deliveries] = await Promise.all([
      this.repo.listInventory(),
      this.repo.listRequests(),
      this.repo.listDeliveries()
    ]);

    const inventoryTotals = inventoryItems.reduce(
      (acc, item) => {
        acc.availableBlankets += item.quantityAvailable || 0;
        acc.allocatedBlankets += item.quantityAllocated || 0;
        acc.deliveredBlankets += item.quantityDelivered || 0;
        return acc;
      },
      { availableBlankets: 0, allocatedBlankets: 0, deliveredBlankets: 0 }
    );

    const requestCounts = {
      total: requests.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      criticalPending: 0,
      pendingBlanketsNeeded: 0
    };

    for (const req of requests) {
      if (req.status === REQUEST_STATUS.PENDING) {
        requestCounts.pending += 1;
        requestCounts.pendingBlanketsNeeded += req.quantityRequested || 0;
        if (req.urgency === URGENCY_LEVELS[0]) {
          requestCounts.criticalPending += 1;
        }
      } else if (req.status === REQUEST_STATUS.APPROVED) {
        requestCounts.approved += 1;
      } else if (req.status === REQUEST_STATUS.REJECTED) {
        requestCounts.rejected += 1;
      }
    }

    const deliveryCounts = {
      total: deliveries.length,
      availableToClaim: 0,
      assigned: 0,
      pickedUp: 0,
      delivered: 0,
      activeInProgress: 0
    };

    for (const del of deliveries) {
      if (del.status === DELIVERY_STATUS.AVAILABLE) {
        deliveryCounts.availableToClaim += 1;
      } else if (del.status === DELIVERY_STATUS.ASSIGNED) {
        deliveryCounts.assigned += 1;
        deliveryCounts.activeInProgress += 1;
      } else if (del.status === DELIVERY_STATUS.PICKED_UP) {
        deliveryCounts.pickedUp += 1;
        deliveryCounts.activeInProgress += 1;
      } else if (del.status === DELIVERY_STATUS.DELIVERED) {
        deliveryCounts.delivered += 1;
      }
    }

    return {
      inventory: inventoryTotals,
      requests: requestCounts,
      deliveries: deliveryCounts,
      generatedAt: new Date().toISOString()
    };
  }
}
