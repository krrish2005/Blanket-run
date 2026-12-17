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

export const URGENCY_OPTIONS = [
  { value: "CRITICAL", label: "Critical (Immediate Tonight)" },
  { value: "HIGH", label: "High (Within 12h)" },
  { value: "MEDIUM", label: "Medium (24-48h)" },
  { value: "LOW", label: "Low (Reserve Stock)" }
];

export const DELIVERY_STEPS = [
  { key: "ASSIGNED", label: "Assigned" },
  { key: "PICKED_UP", label: "Picked Up" },
  { key: "DELIVERED", label: "Delivered" }
];

export function formatRelativeTime(iso) {
  if (!iso) return "—";
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.round(diffMs / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(iso).toLocaleDateString();
}
