import {
  DELIVERY_STATUS,
  REQUEST_STATUS,
  VALID_BLANKET_IDS,
  VALID_DELIVERY_TRANSITIONS,
  VALID_URGENCY_LEVELS
} from "../config/constants.mjs";
import { HttpError } from "./http.mjs";

function requireNonEmptyString(value, fieldName, maxLen = 120) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new HttpError(400, "VALIDATION_ERROR", `${fieldName} is required.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLen) {
    throw new HttpError(400, "VALIDATION_ERROR", `${fieldName} must be ${maxLen} characters or fewer.`);
  }
  return trimmed;
}

function optionalString(value, fieldName, maxLen = 400) {
  if (value === undefined || value === null || value === "") {
    return "";
  }
  if (typeof value !== "string") {
    throw new HttpError(400, "VALIDATION_ERROR", `${fieldName} must be a string.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLen) {
    throw new HttpError(400, "VALIDATION_ERROR", `${fieldName} must be ${maxLen} characters or fewer.`);
  }
  return trimmed;
}

export function requirePositiveInt(value, fieldName, max = 10000) {
  const num = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof num !== "number" || !Number.isInteger(num) || num <= 0 || num > max) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} must be a whole number between 1 and ${max}.`
    );
  }
  return num;
}

export function validateAddInventory(body) {
  const itemId = requireNonEmptyString(body.itemId, "itemId", 40).toUpperCase();
  if (!VALID_BLANKET_IDS.has(itemId)) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      `Unsupported blanket type '${itemId}'. Valid types: ${Array.from(VALID_BLANKET_IDS).join(", ")}.`
    );
  }

  return {
    itemId,
    quantity: requirePositiveInt(body.quantity, "quantity", 50000),
    donorSource: optionalString(body.donorSource, "donorSource", 120) || "Community Donation",
    storageHub: optionalString(body.storageHub, "storageHub", 120) || "Central Winter Hub",
    notes: optionalString(body.notes, "notes", 300)
  };
}

export function validateCreateRequest(body) {
  const itemId = requireNonEmptyString(body.itemId || "FLEECE", "itemId", 40).toUpperCase();
  if (!VALID_BLANKET_IDS.has(itemId)) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      `Unsupported blanket type '${itemId}'. Valid types: ${Array.from(VALID_BLANKET_IDS).join(", ")}.`
    );
  }

  const urgency = requireNonEmptyString(body.urgency, "urgency", 20).toUpperCase();
  if (!VALID_URGENCY_LEVELS.has(urgency)) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      `urgency must be one of: ${Array.from(VALID_URGENCY_LEVELS).join(", ")}.`
    );
  }

  return {
    shelterName: requireNonEmptyString(body.shelterName, "shelterName", 120),
    location: requireNonEmptyString(body.location, "location", 160),
    contactName: optionalString(body.contactName, "contactName", 80),
    contactPhone: optionalString(body.contactPhone, "contactPhone", 40),
    itemId,
    quantityRequested: requirePositiveInt(body.quantityRequested, "quantityRequested", 5000),
    urgency,
    notes: optionalString(body.notes, "notes", 400)
  };
}

export function validateReviewDecision(body) {
  const decision = requireNonEmptyString(body.decision, "decision", 20).toUpperCase();
  if (decision !== REQUEST_STATUS.APPROVED && decision !== REQUEST_STATUS.REJECTED) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      "decision must be either APPROVED or REJECTED."
    );
  }

  return {
    decision,
    reviewedBy: optionalString(body.reviewedBy, "reviewedBy", 80) || "NGO Coordinator",
    reviewNotes: optionalString(body.reviewNotes, "reviewNotes", 300)
  };
}

export function validateClaimDelivery(body) {
  return {
    volunteerName: requireNonEmptyString(body.volunteerName, "volunteerName", 80),
    volunteerId: optionalString(body.volunteerId, "volunteerId", 80),
    volunteerPhone: optionalString(body.volunteerPhone, "volunteerPhone", 40),
    vehicleType: optionalString(body.vehicleType, "vehicleType", 60) || "Car / Hatch"
  };
}

export function validateDeliveryStatusUpdate(body) {
  const status = requireNonEmptyString(body.status, "status", 30).toUpperCase();
  const allowedNext = [DELIVERY_STATUS.PICKED_UP, DELIVERY_STATUS.DELIVERED];
  if (!allowedNext.includes(status)) {
    throw new HttpError(
      400,
      "VALIDATION_ERROR",
      `status must be one of: ${allowedNext.join(", ")}.`
    );
  }

  return {
    status,
    notes: optionalString(body.notes, "notes", 300)
  };
}

export function assertValidDeliveryTransition(currentStatus, nextStatus) {
  if (currentStatus === DELIVERY_STATUS.AVAILABLE) {
    throw new HttpError(
      409,
      "INVALID_STATUS_TRANSITION",
      "Delivery must be claimed by a volunteer before updating its delivery status."
    );
  }

  const allowed = VALID_DELIVERY_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new HttpError(
      409,
      "INVALID_STATUS_TRANSITION",
      `Cannot transition delivery from ${currentStatus} to ${nextStatus}.`
    );
  }
}
