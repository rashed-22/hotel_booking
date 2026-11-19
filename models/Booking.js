import mongoose from "mongoose";
import {
  BOOKING_STATUSES,
  MAX_GUESTS,
  MAX_STAY_NIGHTS,
} from "../lib/constants.js";

/*
 * SRS 4.1 Booking.
 *
 * checkIn / checkOut are stored as "YYYY-MM-DD" strings, the same format the
 * API uses (CLAUDE.md rule 6). Storing plain dates avoids time-zone shifts
 * (all dates are Finnish dates, A-04), and strings in this format compare
 * correctly with < and >, which is exactly what the overlap rule BR-01 needs:
 *   new.checkIn < existing.checkOut && new.checkOut > existing.checkIn
 */
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const BookingSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true, // index from SRS 4.3 (FR-BOOK-04)
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
    },
    checkIn: {
      type: String,
      required: true,
      match: [DATE_REGEX, "checkIn must be YYYY-MM-DD"],
    },
    checkOut: {
      type: String,
      required: true,
      match: [DATE_REGEX, "checkOut must be YYYY-MM-DD"],
    },
    guests: { type: Number, required: true, min: 1, max: MAX_GUESTS },
    // Maximum stay is 30 nights (BR-03).
    nights: { type: Number, required: true, min: 1, max: MAX_STAY_NIGHTS },
    // Calculated on the server and stored at booking time (BR-04, FR-BOOK-05).
    totalPrice: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "confirmed",
    },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

// Safety net: check-out must be after check-in.
BookingSchema.pre("validate", function () {
  if (this.checkIn && this.checkOut && this.checkOut <= this.checkIn) {
    this.invalidate("checkOut", "checkOut must be after checkIn");
  }
});

// SRS 4.3: availability checks look up bookings of one room by date range.
BookingSchema.index({ roomId: 1, checkIn: 1, checkOut: 1 });
// "My bookings" (FR-BOOK-06) lists one user's bookings split by check-out date.
BookingSchema.index({ userId: 1, checkOut: 1 });

export default mongoose.models.Booking ||
  mongoose.model("Booking", BookingSchema);
