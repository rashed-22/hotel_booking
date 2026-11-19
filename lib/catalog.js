import connectDB from "@/lib/db";
import Hotel from "@/models/Hotel";
import Room from "@/models/Room";
import Booking from "@/models/Booking";
import { MAX_ADMIN_HOTELS, MAX_PUBLIC_HOTELS, MAX_ROOMS_PER_HOTEL } from "@/lib/constants";
import { serializeHotel, serializeHotelSummary, serializeRoom } from "@/lib/serializers";
import { isObjectId } from "@/lib/validators";

/*
 * Read queries for hotels and rooms, shared by the public API routes and the
 * server-rendered pages (so a page never calls its own API). All queries are
 * read-only, so they use .lean() and fetch only the fields they need.
 */

/**
 * Cheapest ACTIVE room price per hotel, in one aggregation (no query per hotel).
 * @param {Array} hotelIds ObjectIds of the hotels
 * @returns {Promise<Map<string, number>>} hotel id -> lowest price per night
 */
async function getLowestPrices(hotelIds) {
  const rows = await Room.aggregate([
    { $match: { isActive: true, hotelId: { $in: hotelIds } } },
    { $group: { _id: "$hotelId", lowestPrice: { $min: "$pricePerNight" } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.lowestPrice]));
}

/**
 * Which of the given hotels or rooms ever had a booking, in one query.
 * @param {"hotelId"|"roomId"} field the Booking field that points at them
 * @param {object[]} documents lean hotels or rooms
 * @returns {Promise<Set<string>>} ids with at least one booking (any status)
 */
async function getIdsWithBookings(field, documents) {
  const bookedIds = await Booking.distinct(field, { [field]: { $in: documents.map((document) => document._id) } });
  return new Set(bookedIds.map(String));
}

/**
 * Active hotels for the public list (FR-HOTEL-01), at most MAX_PUBLIC_HOTELS.
 * @returns {Promise<object[]>} hotel summaries with `lowestPrice` (null if no active room)
 */
export async function getActiveHotels() {
  await connectDB();
  const hotels = await Hotel.find({ isActive: true })
    .select("name city images averageRating reviewCount")
    .sort({ city: 1, name: 1 })
    .limit(MAX_PUBLIC_HOTELS)
    .lean();

  const lowestPrices = await getLowestPrices(hotels.map((hotel) => hotel._id));
  return hotels.map((hotel) => serializeHotelSummary(hotel, lowestPrices.get(String(hotel._id)) ?? null));
}

/**
 * Cities that have at least one active hotel (for the search form suggestions).
 * @returns {Promise<string[]>} sorted city names
 */
export async function getActiveCities() {
  await connectDB();
  const cities = await Hotel.distinct("city", { isActive: true });
  return cities.sort((first, second) => first.localeCompare(second));
}

/**
 * One ACTIVE hotel with its ACTIVE rooms, cheapest first (FR-HOTEL-02/03).
 * @param {string} id hotel id from the URL (any string is safe)
 * @returns {Promise<object|null>} the hotel with a `rooms` array, or null
 *   for a malformed, unknown or deactivated hotel
 */
export async function getHotelWithRooms(id) {
  if (!isObjectId(id)) return null;
  await connectDB();
  const hotel = await Hotel.findOne({ _id: id, isActive: true }).lean();
  if (!hotel) return null;

  const rooms = await Room.find({ hotelId: hotel._id, isActive: true })
    .sort({ pricePerNight: 1 })
    .limit(MAX_ROOMS_PER_HOTEL)
    .lean();
  return { ...serializeHotel(hotel), rooms: rooms.map(serializeRoom) };
}

/**
 * Admin: hotels of every status, with room counts (one aggregation for all).
 * @returns {Promise<object[]>} hotels with `roomCount`, `activeRoomCount` and
 *   `hasBookings` (any booking ever, which blocks deleting, BR-05)
 */
export async function getAllHotelsForAdmin() {
  await connectDB();
  const hotels = await Hotel.find().sort({ city: 1, name: 1 }).limit(MAX_ADMIN_HOTELS).lean();

  const counts = await Room.aggregate([
    { $match: { hotelId: { $in: hotels.map((hotel) => hotel._id) } } },
    {
      $group: {
        _id: "$hotelId",
        roomCount: { $sum: 1 },
        activeRoomCount: { $sum: { $cond: ["$isActive", 1, 0] } },
      },
    },
  ]);
  const countsByHotel = new Map(counts.map((row) => [String(row._id), row]));
  const bookedHotelIds = await getIdsWithBookings("hotelId", hotels);

  return hotels.map((hotel) => {
    const hotelCounts = countsByHotel.get(String(hotel._id));
    return serializeHotel(hotel, {
      roomCount: hotelCounts?.roomCount ?? 0,
      activeRoomCount: hotelCounts?.activeRoomCount ?? 0,
      hasBookings: bookedHotelIds.has(String(hotel._id)),
    });
  });
}

/**
 * Admin: one hotel of any status with ALL its rooms.
 * @param {string} id hotel id from the URL
 * @returns {Promise<object|null>} the hotel with a `rooms` array (each room has
 *   `hasBookings`), or null
 */
export async function getHotelWithAllRooms(id) {
  if (!isObjectId(id)) return null;
  await connectDB();
  const hotel = await Hotel.findById(id).lean();
  if (!hotel) return null;

  const rooms = await Room.find({ hotelId: hotel._id }).sort({ pricePerNight: 1 }).limit(MAX_ROOMS_PER_HOTEL).lean();
  const bookedRoomIds = await getIdsWithBookings("roomId", rooms);
  return {
    ...serializeHotel(hotel),
    rooms: rooms.map((room) => ({ ...serializeRoom(room), hasBookings: bookedRoomIds.has(String(room._id)) })),
  };
}
