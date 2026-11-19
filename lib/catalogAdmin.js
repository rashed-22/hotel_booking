import connectDB from "@/lib/db";
import Hotel from "@/models/Hotel";
import Room from "@/models/Room";
import Booking from "@/models/Booking";
import { canDeleteHotel, canDeleteRoom } from "@/lib/deleteRules";
import { serializeHotel, serializeRoom } from "@/lib/serializers";

/*
 * Admin write operations for hotels and rooms (FR-ADMIN-02, FR-ADMIN-03).
 * Input must already be validated by lib/validators.js. Deleting is allowed
 * only when nothing was ever booked (BR-05, lib/deleteRules.js); otherwise
 * the item is deactivated.
 */

const UPDATE_OPTIONS = { returnDocument: "after", runValidators: true };

/**
 * @param {object} hotelData validated hotel fields (validateHotelInput data).
 *   Only these fields are saved, so a client cannot set isActive or averageRating.
 * @returns {Promise<object>} the new hotel
 */
export async function createHotel(hotelData) {
  await connectDB();
  const hotel = await Hotel.create(hotelData);
  return serializeHotel(hotel.toObject());
}

/**
 * @param {string} hotelId
 * @param {object} hotelData validated hotel fields
 * @returns {Promise<object|null>} the updated hotel, or null if not found
 */
export async function updateHotel(hotelId, hotelData) {
  await connectDB();
  const hotel = await Hotel.findByIdAndUpdate(hotelId, { $set: hotelData }, UPDATE_OPTIONS).lean();
  return hotel ? serializeHotel(hotel) : null;
}

/**
 * Activate or deactivate a hotel. A deactivated hotel disappears from the
 * public list and from search but keeps its bookings (FR-ADMIN-02).
 * @param {string} hotelId
 * @param {boolean} isActive
 * @returns {Promise<object|null>} the updated hotel, or null if not found
 */
export function setHotelActive(hotelId, isActive) {
  return updateHotel(hotelId, { isActive });
}

/**
 * @param {object} roomData validated room fields including hotelId
 * @returns {Promise<object|null>} the new room, or null if the hotel does not
 *   exist (it may be inactive: admins can prepare rooms first)
 */
export async function createRoom(roomData) {
  await connectDB();
  if (!(await Hotel.exists({ _id: roomData.hotelId }))) return null;
  const room = await Room.create(roomData);
  return serializeRoom(room.toObject());
}

/**
 * Edit a room. hotelId is never changed: a room stays in its hotel. Price
 * changes do not affect existing bookings, which store their own total (BR-04).
 * @param {string} roomId
 * @param {object} roomData validated room fields (hotelId is ignored)
 * @returns {Promise<object|null>} the updated room, or null if not found
 */
export async function updateRoom(roomId, roomData) {
  await connectDB();
  const { type, capacity, pricePerNight, amenities, images } = roomData;
  const room = await Room.findByIdAndUpdate(
    roomId,
    { $set: { type, capacity, pricePerNight, amenities, images } },
    UPDATE_OPTIONS,
  ).lean();
  return room ? serializeRoom(room) : null;
}

/**
 * @param {string} roomId
 * @param {boolean} isActive
 * @returns {Promise<object|null>} the updated room, or null if not found
 */
export async function setRoomActive(roomId, isActive) {
  await connectDB();
  const room = await Room.findByIdAndUpdate(roomId, { $set: { isActive } }, UPDATE_OPTIONS).lean();
  return room ? serializeRoom(room) : null;
}

/**
 * Permanently delete a room if it never had a booking (BR-05).
 * @param {string} roomId
 * @returns {Promise<{deleted: true}|{problem: object}>} a problem with status
 *   404 (unknown room) or 409 (the room has bookings)
 */
export async function deleteRoom(roomId) {
  await connectDB();
  if (!(await Room.exists({ _id: roomId }))) {
    return { problem: { status: 404, code: "ROOM_NOT_FOUND", message: "Room not found." } };
  }

  const { allowed, problem } = canDeleteRoom(await Booking.countDocuments({ roomId }));
  if (!allowed) return { problem };

  await Room.deleteOne({ _id: roomId });
  return { deleted: true };
}

/**
 * Permanently delete a hotel and all its rooms if none of them ever had a
 * booking (BR-05). Rooms go first, so a failure half-way leaves a hotel that
 * can simply be deleted again.
 * @param {string} hotelId
 * @returns {Promise<{deleted: true, roomsDeleted: number}|{problem: object}>}
 *   a problem with status 404 (unknown hotel) or 409 (a room has bookings)
 */
export async function deleteHotel(hotelId) {
  await connectDB();
  if (!(await Hotel.exists({ _id: hotelId }))) {
    return { problem: { status: 404, code: "HOTEL_NOT_FOUND", message: "Hotel not found." } };
  }

  // Bookings store the hotel id too, so one count covers all its rooms.
  const { allowed, problem } = canDeleteHotel(await Booking.countDocuments({ hotelId }));
  if (!allowed) return { problem };

  const { deletedCount } = await Room.deleteMany({ hotelId });
  await Hotel.deleteOne({ _id: hotelId });
  return { deleted: true, roomsDeleted: deletedCount };
}
