/*
 * Rules for permanently deleting hotels and rooms (BR-05). Plain functions
 * with no database or Next.js, so they are easy to unit test.
 * Bookings of every status count, cancelled ones too: they are history that
 * must stay linked to its hotel and room.
 */

/**
 * @param {string} message what the admin should do instead
 * @returns {{status: number, code: string, message: string}} a 409 problem
 */
function hasBookingsProblem(message) {
  return { status: 409, code: "HAS_BOOKINGS", message };
}

/**
 * A room may be deleted only if it never had a booking (any status).
 * @param {number} bookingCount all bookings ever made for the room
 * @returns {{allowed: true}|{allowed: false, problem: {status: number, code: string, message: string}}}
 */
export function canDeleteRoom(bookingCount) {
  if (bookingCount > 0) {
    return {
      allowed: false,
      problem: hasBookingsProblem("This room has bookings and cannot be deleted. Deactivate it instead."),
    };
  }
  return { allowed: true };
}

/**
 * A hotel may be deleted only if none of its rooms ever had a booking.
 * @param {number} bookingCount all bookings ever made for the hotel's rooms
 * @returns {{allowed: true}|{allowed: false, problem: {status: number, code: string, message: string}}}
 */
export function canDeleteHotel(bookingCount) {
  if (bookingCount > 0) {
    return {
      allowed: false,
      problem: hasBookingsProblem("This hotel has rooms with bookings and cannot be deleted. Deactivate it instead."),
    };
  }
  return { allowed: true };
}
