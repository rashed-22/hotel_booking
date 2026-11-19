import mongoose from "mongoose";
import { MAX_REVIEW_COMMENT_LENGTH } from "../lib/constants.js";

// SRS 4.1 Review (only used if FR-REVIEW, a Could item, is built).
const ReviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
    },
    // One review per booking (BR-06), enforced by a unique index.
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
    },
    // Whole-star rating 1–5 (FR-REVIEW-02).
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "Rating must be a whole number",
      },
    },
    // Optional comment, up to 1000 characters (FR-REVIEW-02).
    comment: { type: String, trim: true, maxlength: MAX_REVIEW_COMMENT_LENGTH, default: "" },
  },
  { timestamps: true },
);

// Listing reviews of a hotel (GET /api/hotels/:id/reviews).
ReviewSchema.index({ hotelId: 1 });

export default mongoose.models.Review || mongoose.model("Review", ReviewSchema);
