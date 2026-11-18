/*
 * Turn lean Mongoose documents into plain JSON-safe objects for the browser:
 * ids become strings and only the fields the UI needs are kept.
 */

/**
 * @param {object} room a lean Room document
 * @returns {object} room as sent to the browser
 */
export function serializeRoom(room) {
  return {
    id: String(room._id),
    hotelId: String(room.hotelId),
    type: room.type,
    capacity: room.capacity,
    pricePerNight: room.pricePerNight,
    amenities: room.amenities ?? [],
    images: room.images ?? [],
    isActive: room.isActive,
  };
}

/**
 * @param {object} hotel a lean Hotel document
 * @param {object} [extra] more fields to add, e.g. room counts
 * @returns {object} hotel with all fields, as sent to the browser
 */
export function serializeHotel(hotel, extra = {}) {
  return {
    id: String(hotel._id),
    name: hotel.name,
    city: hotel.city,
    address: hotel.address,
    description: hotel.description,
    amenities: hotel.amenities ?? [],
    images: hotel.images ?? [],
    isActive: hotel.isActive,
    averageRating: hotel.averageRating ?? 0,
    reviewCount: hotel.reviewCount ?? 0,
    ...extra,
  };
}

/**
 * The few fields a hotel list card needs (FR-HOTEL-01).
 * @param {object} hotel a lean Hotel document with name, city, images, rating fields
 * @param {number|null} lowestPrice cheapest active room per night, or null
 * @returns {object}
 */
export function serializeHotelSummary(hotel, lowestPrice) {
  return {
    id: String(hotel._id),
    name: hotel.name,
    city: hotel.city,
    images: hotel.images ?? [],
    averageRating: hotel.averageRating ?? 0,
    reviewCount: hotel.reviewCount ?? 0,
    lowestPrice,
  };
}

/**
 * One booking row for the admin table. Expects a lean booking whose userId,
 * hotelId and roomId were populated (a populated ref is null if the document
 * was removed, so every access is guarded).
 * @param {object} booking
 * @returns {object}
 */
export function serializeAdminBooking(booking) {
  return {
    id: String(booking._id),
    reference: booking.reference,
    status: booking.status,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guests: booking.guests,
    nights: booking.nights,
    totalPrice: booking.totalPrice,
    createdAt: booking.createdAt ? new Date(booking.createdAt).toISOString() : null,
    cancelledAt: booking.cancelledAt ? new Date(booking.cancelledAt).toISOString() : null,
    guestName: booking.userId?.name ?? "(deleted user)",
    guestEmail: booking.userId?.email ?? "",
    hotelName: booking.hotelId?.name ?? "(unknown hotel)",
    roomType: booking.roomId?.type ?? "",
  };
}
