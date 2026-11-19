import connectDB from "@/lib/db";
import Booking from "@/models/Booking";
import Hotel from "@/models/Hotel";
import Room from "@/models/Room";
import { startOfDayInHelsinki, startOfMonth, todayInHelsinki } from "@/lib/dates";

/*
 * Counts for the admin dashboard (FR-ADMIN-06).
 */

/**
 * MongoDB filters for the two booking counts. Only plain values from the
 * server go in, never input from the request.
 *   upcoming:   confirmed stays whose check-in is today or later. Cancelled
 *               bookings are left out: that stay is not going to happen.
 *   this month: every booking MADE since the 1st of this month, Finnish time
 *               (A-04), including ones that were cancelled later.
 * @param {string} today YYYY-MM-DD in Helsinki
 * @returns {{upcomingBookings: object, bookingsThisMonth: object}}
 */
export function bookingCountFilters(today) {
  return {
    upcomingBookings: { status: "confirmed", checkIn: { $gte: today } },
    bookingsThisMonth: { createdAt: { $gte: startOfDayInHelsinki(startOfMonth(today)) } },
  };
}

/**
 * All dashboard counts. countDocuments counts inside the database, so no
 * documents are loaded, and the six counts run at the same time.
 * @param {string} [today] YYYY-MM-DD in Helsinki (injectable for tests)
 * @returns {Promise<{hotels: number, activeHotels: number, rooms: number, activeRooms: number,
 *   upcomingBookings: number, bookingsThisMonth: number, monthStart: string}>}
 *   monthStart is the YYYY-MM-01 the monthly count starts from
 */
export async function getDashboardStats(today = todayInHelsinki()) {
  await connectDB();
  const filters = bookingCountFilters(today);
  const [hotels, activeHotels, rooms, activeRooms, upcomingBookings, bookingsThisMonth] = await Promise.all([
    Hotel.countDocuments(),
    Hotel.countDocuments({ isActive: true }),
    Room.countDocuments(),
    Room.countDocuments({ isActive: true }),
    Booking.countDocuments(filters.upcomingBookings),
    Booking.countDocuments(filters.bookingsThisMonth),
  ]);
  return {
    hotels,
    activeHotels,
    rooms,
    activeRooms,
    upcomingBookings,
    bookingsThisMonth,
    monthStart: startOfMonth(today),
  };
}
