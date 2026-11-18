import { ROOM_TYPES } from "@/lib/constants";

/**
 * Format a price for display (prices are in EUR, A-03).
 * @param {number} value e.g. 89 or 89.5
 * @returns {string} "89" or "89.50"
 */
export function formatPrice(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

/** Display names for the room types in ROOM_TYPES. */
export const ROOM_TYPE_LABELS = {
  single: "Single room",
  double: "Double room",
  family: "Family room",
  suite: "Suite",
};

/**
 * @param {string} type one of ROOM_TYPES
 * @returns {string} display name, or the type itself if unknown
 */
export function roomTypeLabel(type) {
  return ROOM_TYPES.includes(type) ? ROOM_TYPE_LABELS[type] : type;
}
