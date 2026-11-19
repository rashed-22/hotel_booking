import connectDB from "@/lib/db";
import Hotel from "@/models/Hotel";
import Room from "@/models/Room";
import { calculateTotalPrice, findAvailableRoomIds, nightsBetween } from "@/lib/availability";
import { MAX_PUBLIC_HOTELS, MAX_ROOMS_PER_HOTEL, MAX_SEARCH_RESULTS } from "@/lib/constants";

/*
 * Search and price comparison (FR-SEARCH-01..04). Used by the API route
 * GET /api/rooms/search and directly by the /search page.
 */

/**
 * One search result: the room, its hotel, and the price for the whole stay.
 * The total is calculated here on the server (BR-04), never in the browser.
 */
function toSearchResult(room, hotel, nights) {
  return {
    roomId: String(room._id),
    hotelId: String(hotel._id),
    hotelName: hotel.name,
    hotelImage: hotel.images?.[0] ?? null,
    city: hotel.city,
    type: room.type,
    capacity: room.capacity,
    amenities: room.amenities ?? [],
    pricePerNight: room.pricePerNight,
    nights,
    totalPrice: calculateTotalPrice(room.pricePerNight, nights),
  };
}

/**
 * For the hotel page: can each room be booked for this stay?
 * Uses the same availability check as the search, in one query for all rooms.
 * @param {{id: string, capacity: number}[]} rooms the hotel's active rooms
 * @param {{checkIn: string, checkOut: string, guests: number}} stay validated stay
 * @returns {Promise<Map<string, "available"|"too-small"|"booked">>} room id -> status
 */
export async function getRoomAvailability(rooms, { checkIn, checkOut, guests }) {
  const bigEnough = rooms.filter((room) => room.capacity >= guests).map((room) => room.id);
  const free = new Set(await findAvailableRoomIds(bigEnough, checkIn, checkOut));
  return new Map(
    rooms.map((room) => {
      if (room.capacity < guests) return [room.id, "too-small"];
      return [room.id, free.has(room.id) ? "available" : "booked"];
    }),
  );
}

/**
 * Find the rooms that can be booked for a stay, from ALL hotels in the city,
 * in one list sorted by price per night, cheapest first (FR-SEARCH-03).
 *
 * Three queries in total, however many hotels or rooms there are:
 *   1. active hotels in the city               (index: Hotel.city)
 *   2. their active rooms that fit the guests  (index: Room.hotelId)
 *   3. which of those rooms are booked         (lib/availability.js)
 *
 * @param {{city: string, checkIn: string, checkOut: string, guests: number}} search validated input
 * @returns {Promise<object[]>} search results (at most MAX_SEARCH_RESULTS)
 */
export async function searchAvailableRooms({ city, checkIn, checkOut, guests }) {
  await connectDB();

  // 1. Deactivated hotels never appear in search (FR-ADMIN-02).
  const hotels = await Hotel.find({ city, isActive: true }).select("name city images").limit(MAX_PUBLIC_HOTELS).lean();
  if (hotels.length === 0) return [];
  const hotelsById = new Map(hotels.map((hotel) => [String(hotel._id), hotel]));

  // 2. Active rooms that are big enough, already sorted by price. _id breaks
  //    ties so rooms with the same price always come in the same order.
  const rooms = await Room.find({
    hotelId: { $in: hotels.map((hotel) => hotel._id) },
    isActive: true,
    capacity: { $gte: guests },
  })
    .select("hotelId type capacity pricePerNight amenities")
    .sort({ pricePerNight: 1, _id: 1 })
    .limit(hotels.length * MAX_ROOMS_PER_HOTEL)
    .lean();

  // 3. Drop every room with a confirmed booking that overlaps the stay (FR-SEARCH-02).
  const freeRoomIds = new Set(
    (
      await findAvailableRoomIds(
        rooms.map((room) => room._id),
        checkIn,
        checkOut,
      )
    ).map(String),
  );

  const nights = nightsBetween(checkIn, checkOut);
  return rooms
    .filter((room) => freeRoomIds.has(String(room._id)))
    .slice(0, MAX_SEARCH_RESULTS)
    .map((room) => toSearchResult(room, hotelsById.get(String(room.hotelId)), nights));
}
