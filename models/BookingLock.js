import mongoose from "mongoose";

/*
 * Double-booking guard (NFR-REL-01).
 *
 * Every confirmed booking owns one lock document per night of its stay:
 *   { roomId, night: "2026-12-12", bookingId }
 * The UNIQUE index on (roomId, night) means MongoDB itself refuses a second
 * lock for the same room on the same night. Two overlapping bookings always
 * share at least one night, so when two requests arrive at the same moment
 * only one can write its locks; the other gets a duplicate-key error and its
 * whole transaction (booking included) is rolled back. See lib/bookings.js.
 *
 * Locks are created and deleted in the same transaction as the booking
 * (create / cancel), so a confirmed booking and its locks always match.
 */
const BookingLockSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  night: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // YYYY-MM-DD
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
});

BookingLockSchema.index({ roomId: 1, night: 1 }, { unique: true });
// Cancelling deletes a booking's locks by bookingId.
BookingLockSchema.index({ bookingId: 1 });

export default mongoose.models.BookingLock || mongoose.model("BookingLock", BookingLockSchema);
