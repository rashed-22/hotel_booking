import connectDB from "@/lib/db";
import Booking from "@/models/Booking";

/*
 * Room availability (FR-SEARCH-02, BR-01, BR-02; used again by the booking
 * API in Phase 5, FR-BOOK-03).
 *
 * The pure rules live in lib/bookingRules.js because the search form also
 * runs them in the browser, and this file imports a Mongoose model that must
 * never be bundled for the browser. They are re-exported here, so server code
 * gets every availability function from one place.
 */
export { calculateTotalPrice, isOverlapping, nightsBetween, validateStay } from "@/lib/bookingRules";

/**
 * Which of the given rooms are free for the WHOLE stay?
 *
 * One query for all rooms (not one per room): ask MongoDB for the rooms that
 * have at least one CONFIRMED booking overlapping the stay (BR-01, cancelled
 * bookings never block a room), then keep every room that is not on that list.
 *
 * The filter is isOverlapping() from lib/bookingRules.js written for MongoDB:
 *   existing.checkIn < new.checkOut  AND  existing.checkOut > new.checkIn
 * Because "<" and ">" are strict, a booking that checks out on the new
 * check-in day does not block the room (BR-02). The compound index
 * { roomId, checkIn, checkOut } on Booking (SRS 4.3) serves this query.
 *
 * @param {Array} roomIds room ObjectIds (or id strings) to check
 * @param {string} checkIn YYYY-MM-DD, already validated
 * @param {string} checkOut YYYY-MM-DD, already validated
 * @returns {Promise<Array>} the free room ids, in the same order and type as given
 */
export async function findAvailableRoomIds(roomIds, checkIn, checkOut) {
  if (roomIds.length === 0) return [];
  await connectDB();

  const blockedRoomIds = await Booking.distinct("roomId", {
    roomId: { $in: roomIds },
    status: "confirmed",
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
  });

  const blocked = new Set(blockedRoomIds.map(String));
  return roomIds.filter((roomId) => !blocked.has(String(roomId)));
}
