/*
 * Booking rules from SRS 4.2 as plain functions (no database, no Next.js).
 * They run in the browser (instant form feedback) AND on the server (the real
 * check), so both always apply exactly the same rules. lib/availability.js
 * re-exports them next to the database query that uses the same overlap rule.
 *
 * Dates are "YYYY-MM-DD" strings (CLAUDE.md rule 6). Strings in this format
 * sort in date order, so "2026-12-12" < "2026-12-15" is a correct date
 * comparison without creating Date objects.
 */
import { MAX_ADVANCE_BOOKING_MONTHS, MAX_STAY_NIGHTS } from "@/lib/constants";
import { addDays, addMonths, isValidDateString, todayInHelsinki } from "@/lib/dates";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Number of nights between check-in and check-out.
 * Both dates are read as midnight UTC, so daylight-saving changes in Finland
 * can never make a night 23 or 25 hours long and break the count.
 * Example: nightsBetween("2026-12-12", "2026-12-15") === 3
 * @param {string} checkIn YYYY-MM-DD
 * @param {string} checkOut YYYY-MM-DD
 * @returns {number} nights (0 or negative if check-out is not after check-in)
 */
export function nightsBetween(checkIn, checkOut) {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  return Math.round((end - start) / MS_PER_DAY);
}

/**
 * Check the stay dates (FR-SEARCH-01, BR-03):
 *  - both are real dates in YYYY-MM-DD format
 *  - check-in is not in the past (today in Europe/Helsinki is allowed)
 *  - check-in is at most 12 months ahead
 *  - check-out is after check-in, and the stay is at most 30 nights
 * @param {unknown} checkIn
 * @param {unknown} checkOut
 * @param {string} [today] YYYY-MM-DD in Helsinki; injectable for tests
 * @returns {{checkIn?: string, checkOut?: string}} field -> message; empty when valid
 */
export function validateStay(checkIn, checkOut, today = todayInHelsinki()) {
  const errors = {};

  if (!isValidDateString(checkIn)) errors.checkIn = "Choose a check-in date.";
  else if (checkIn < today) errors.checkIn = "Check-in cannot be in the past.";
  else if (checkIn > addMonths(today, MAX_ADVANCE_BOOKING_MONTHS)) {
    errors.checkIn = `You can book at most ${MAX_ADVANCE_BOOKING_MONTHS} months ahead.`;
  }

  // Only compare with check-in when check-in itself is valid.
  if (!isValidDateString(checkOut)) errors.checkOut = "Choose a check-out date.";
  else if (!errors.checkIn && checkOut <= checkIn) errors.checkOut = "Check-out must be after check-in.";
  else if (!errors.checkIn && nightsBetween(checkIn, checkOut) > MAX_STAY_NIGHTS) {
    errors.checkOut = `The maximum stay is ${MAX_STAY_NIGHTS} nights.`;
  }

  return errors;
}

/**
 * BR-01: two stays overlap if each one starts before the other one ends:
 *   aStart < bEnd  AND  aEnd > bStart
 *
 * BR-02 follows from the strict "<" and ">": a stay that ends on 15 Dec and a
 * stay that starts on 15 Dec do NOT overlap (one guest leaves in the morning,
 * the next arrives in the afternoon).
 *
 *   existing  |12----15|
 *   new                |15----18|   15 < 15 is false -> no overlap (BR-02)
 *   new             |14----17|      14 < 15 and 17 > 12 -> overlap
 *
 * The availability query in lib/availability.js is this same rule written
 * as a MongoDB filter.
 * @param {string} aStart check-in of stay A (YYYY-MM-DD)
 * @param {string} aEnd check-out of stay A
 * @param {string} bStart check-in of stay B
 * @param {string} bEnd check-out of stay B
 * @returns {boolean} true if the two stays share at least one night
 */
export function isOverlapping(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

/**
 * BR-04: total price = price per night x nights, rounded to whole cents so
 * that e.g. 89.9 x 3 is 269.7 and not 269.70000000000005.
 * @param {number} pricePerNight EUR
 * @param {number} nights
 * @returns {number} EUR
 */
export function calculateTotalPrice(pricePerNight, nights) {
  return Math.round(pricePerNight * nights * 100) / 100;
}

/**
 * The nights of a stay: every date from check-in up to (not including)
 * check-out. A room is "used" on these nights; the booking API locks exactly
 * these dates (NFR-REL-01, see lib/bookings.js).
 *
 * BR-02 again: a 12-15 Dec stay uses the nights 12, 13, 14 and a 15-18 Dec
 * stay uses 15, 16, 17. They share no night, so both can be booked.
 * Example: stayNights("2026-12-12", "2026-12-15") -> ["2026-12-12", "2026-12-13", "2026-12-14"]
 * @param {string} checkIn YYYY-MM-DD, already validated
 * @param {string} checkOut YYYY-MM-DD, after checkIn
 * @returns {string[]} one YYYY-MM-DD per night
 */
export function stayNights(checkIn, checkOut) {
  return Array.from({ length: nightsBetween(checkIn, checkOut) }, (_, index) => addDays(checkIn, index));
}

/**
 * The last day a guest may cancel (FR-BOOK-07): the day before check-in.
 * @param {string} checkIn YYYY-MM-DD
 * @returns {string} YYYY-MM-DD
 */
export function lastCancellationDate(checkIn) {
  return addDays(checkIn, -1);
}

/**
 * FR-BOOK-07: a guest can cancel a confirmed booking until the day before
 * check-in. On the check-in day itself (and later) it is too late.
 *   check-in 15 Dec: cancel on 14 Dec -> yes, on 15 Dec -> no
 * @param {{status: string, checkIn: string}} booking
 * @param {string} [today] YYYY-MM-DD in Helsinki; injectable for tests
 * @returns {boolean}
 */
export function canCancelBooking({ status, checkIn }, today = todayInHelsinki()) {
  return status === "confirmed" && today <= lastCancellationDate(checkIn);
}
