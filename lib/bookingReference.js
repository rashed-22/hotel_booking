import { randomInt } from "node:crypto";
import {
  BOOKING_REFERENCE_ALPHABET,
  BOOKING_REFERENCE_LENGTH,
  BOOKING_REFERENCE_PREFIX,
} from "@/lib/constants";

/*
 * Human-readable booking references (FR-BOOK-04), e.g. "BNS-7K4Q2M".
 * 31 characters ^ 6 positions = about 887 million possible references, so
 * collisions are very rare; the unique index on Booking.reference is the
 * final guard, and lib/bookings.js simply draws a new one if it ever happens.
 * Server only (uses node:crypto).
 */

const REFERENCE_PATTERN = new RegExp(
  `^${BOOKING_REFERENCE_PREFIX}[${BOOKING_REFERENCE_ALPHABET}]{${BOOKING_REFERENCE_LENGTH}}$`
);

/**
 * Create a new random reference.
 * crypto.randomInt is unbiased and unpredictable, so references cannot be
 * guessed from earlier ones.
 * @param {(max: number) => number} [randomIndex] returns 0..max-1; injectable for tests
 * @returns {string} e.g. "BNS-7K4Q2M"
 */
export function generateBookingReference(randomIndex = randomInt) {
  let code = "";
  for (let position = 0; position < BOOKING_REFERENCE_LENGTH; position++) {
    code += BOOKING_REFERENCE_ALPHABET[randomIndex(BOOKING_REFERENCE_ALPHABET.length)];
  }
  return BOOKING_REFERENCE_PREFIX + code;
}

/**
 * Check a reference from a URL before it reaches a database query.
 * @param {unknown} value
 * @returns {boolean} true only for strings like "BNS-7K4Q2M"
 */
export function isBookingReference(value) {
  return typeof value === "string" && REFERENCE_PATTERN.test(value);
}
