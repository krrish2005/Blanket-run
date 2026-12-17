export const BLANKET_TYPES = [
  {
    itemId: "FLEECE",
    label: "Thermal Fleece",
    description: "Lightweight, quick-dry thermal fleece blankets for indoor & shelter beds"
  },
  {
    itemId: "WOOL",
    label: "Heavy Wool",
    description: "Insulating heavy-gauge wool blankets for sub-zero nights"
  },
  {
    itemId: "EMERGENCY_FOIL",
    label: "Emergency Thermal Foil",
    description: "Compact windproof/waterproof heat-reflective blankets for street outreach"
  },
  {
    itemId: "QUILT",
    label: "Winter Quilt",
    description: "Thick quilted cotton-poly blankets for family & pediatric shelters"
  }
];

export const VALID_BLANKET_IDS = new Set(BLANKET_TYPES.map((b) => b.itemId));

export const URGENCY_LEVELS = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];
export const VALID_URGENCY_LEVELS = new Set(URGENCY_LEVELS);

export const REQUEST_STATUS = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED"
};

export const DELIVERY_STATUS = {
  AVAILABLE: "AVAILABLE",
  ASSIGNED: "ASSIGNED",
  PICKED_UP: "PICKED_UP",
  DELIVERED: "DELIVERED"
};

export const VALID_DELIVERY_TRANSITIONS = {
  [DELIVERY_STATUS.ASSIGNED]: [DELIVERY_STATUS.PICKED_UP],
  [DELIVERY_STATUS.PICKED_UP]: [DELIVERY_STATUS.DELIVERED],
  [DELIVERY_STATUS.DELIVERED]: []
};
