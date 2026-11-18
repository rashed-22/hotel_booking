import connectDB from "@/lib/db";
import Booking from "@/models/Booking";
import { ADMIN_BOOKINGS_PAGE_SIZE } from "@/lib/constants";
import { serializeAdminBooking } from "@/lib/serializers";

/*
 * Admin booking queries (FR-ADMIN-04, FR-ADMIN-05).
 */

/**
 * Build the MongoDB filter from validated query values. Only plain strings
 * reach the query, so a client cannot inject operators such as $ne.
 * @param {{hotelId?: string, status?: string, from?: string, to?: string}} filters
 * @returns {object} a MongoDB filter. from/to apply to the check-in date (inclusive).
 */
export function buildBookingFilter({ hotelId, status, from, to }) {
  const filter = {};
  if (hotelId) filter.hotelId = hotelId;
  if (status) filter.status = status;
  if (from || to) {
    filter.checkIn = {};
    if (from) filter.checkIn.$gte = from;
    if (to) filter.checkIn.$lte = to;
  }
  return filter;
}

/**
 * One page of bookings, newest check-in first.
 * @param {{hotelId?: string, status?: string, from?: string, to?: string, page: number}} filters validated filters
 * @returns {Promise<{bookings: object[], page: number, pageSize: number, total: number}>}
 */
export async function listAdminBookings({ page, ...filters }) {
  await connectDB();
  const filter = buildBookingFilter(filters);

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .sort({ checkIn: -1, createdAt: -1 })
      .skip((page - 1) * ADMIN_BOOKINGS_PAGE_SIZE)
      .limit(ADMIN_BOOKINGS_PAGE_SIZE)
      // populate batches its lookups ($in), so this is not an N+1 query
      .populate("userId", "name email")
      .populate("hotelId", "name")
      .populate("roomId", "type")
      .lean(),
    Booking.countDocuments(filter),
  ]);

  return {
    bookings: bookings.map(serializeAdminBooking),
    page,
    pageSize: ADMIN_BOOKINGS_PAGE_SIZE,
    total,
  };
}

/**
 * Cancel any booking (FR-ADMIN-05). Unlike a user, an admin has no
 * cancellation deadline. A cancelled booking no longer blocks the room (BR-01).
 * @param {string} bookingId
 * @returns {Promise<{outcome: "cancelled", booking: object}|{outcome: "not_found"}|{outcome: "already_cancelled"}>}
 */
export async function cancelBookingAsAdmin(bookingId) {
  await connectDB();
  // One atomic update that only matches a still-confirmed booking, so two
  // clicks at the same time cannot both "succeed".
  const cancelled = await Booking.findOneAndUpdate(
    { _id: bookingId, status: "confirmed" },
    { $set: { status: "cancelled", cancelledAt: new Date() } },
    { returnDocument: "after" }
  ).lean();

  if (cancelled) {
    return {
      outcome: "cancelled",
      booking: {
        id: String(cancelled._id),
        status: cancelled.status,
        cancelledAt: cancelled.cancelledAt.toISOString(),
      },
    };
  }
  // Not updated: it either does not exist or was already cancelled.
  return { outcome: (await Booking.exists({ _id: bookingId })) ? "already_cancelled" : "not_found" };
}
