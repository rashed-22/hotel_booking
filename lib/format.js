import { ROOM_TYPES } from "@/lib/constants";

/**
 * Format a price for display (prices are in EUR, A-03).
 * @param {number} value e.g. 89 or 89.5
 * @returns {string} "89" or "89.50"
 */
export function formatPrice(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

// Date strings are read as midnight UTC and shown in UTC, so the day shown is
// always the day in the string, in any time zone.
const SHORT_DATE = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const LONG_DATE = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const MONTH_TITLE = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

function toUtcDate(dateString) {
  return new Date(`${dateString}T00:00:00Z`);
}

/**
 * @param {string} dateString YYYY-MM-DD
 * @returns {string} e.g. "Sat 12 Dec"
 */
export function formatShortDate(dateString) {
  return SHORT_DATE.format(toUtcDate(dateString));
}

/**
 * For screen readers (aria-label of calendar days).
 * @param {string} dateString YYYY-MM-DD
 * @returns {string} e.g. "Saturday 12 December 2026"
 */
export function formatLongDate(dateString) {
  return LONG_DATE.format(toUtcDate(dateString));
}

/**
 * @param {string} monthStart YYYY-MM-01
 * @returns {string} e.g. "December 2026"
 */
export function formatMonthTitle(monthStart) {
  return MONTH_TITLE.format(toUtcDate(monthStart));
}

/**
 * @param {number} count
 * @param {string} singular e.g. "night"
 * @param {string} [plural] defaults to singular + "s"
 * @returns {string} e.g. "1 night", "3 nights"
 */
export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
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
