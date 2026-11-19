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

/**
 * A saved budget range in words (FR-AUTH-07). Budgets are per night in EUR.
 * @param {number|null|undefined} minBudget
 * @param {number|null|undefined} maxBudget
 * @returns {string} e.g. "EUR 50 – 120 per night", "Up to EUR 120 per night" or "Any budget"
 */
export function describeBudget(minBudget, maxBudget) {
  const hasMin = typeof minBudget === "number";
  const hasMax = typeof maxBudget === "number";
  if (hasMin && hasMax) return `EUR ${formatPrice(minBudget)} – ${formatPrice(maxBudget)} per night`;
  if (hasMin) return `From EUR ${formatPrice(minBudget)} per night`;
  if (hasMax) return `Up to EUR ${formatPrice(maxBudget)} per night`;
  return "Any budget";
}

/** Display names for the room types in ROOM_TYPES. */
export const ROOM_TYPE_LABELS = {
  single: "Single room",
  double: "Double room",
  family: "Family room",
  suite: "Suite",
};

/** Display names for the result orders in SEARCH_SORTS (FR-SEARCH-06). */
export const SEARCH_SORT_LABELS = {
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
};

/**
 * @param {string} type one of ROOM_TYPES
 * @returns {string} display name, or the type itself if unknown
 */
export function roomTypeLabel(type) {
  return ROOM_TYPES.includes(type) ? ROOM_TYPE_LABELS[type] : type;
}
