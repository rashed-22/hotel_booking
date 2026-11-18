import mongoose from "mongoose";
import {
  MAX_ROOM_CAPACITY,
  MIN_ROOM_CAPACITY,
  ROOM_TYPES,
} from "../lib/constants.js";

// SRS 4.1 Room. Rooms are deactivated, never hard-deleted (BR-05).
const RoomSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
    },
    type: { type: String, enum: ROOM_TYPES, required: true },
    // Capacity limits (FR-ADMIN-07).
    capacity: { type: Number, required: true, min: MIN_ROOM_CAPACITY, max: MAX_ROOM_CAPACITY },
    // Price in EUR per night, must be above 0 (FR-ADMIN-07, A-03).
    pricePerNight: {
      type: Number,
      required: true,
      validate: {
        validator: (price) => price > 0,
        message: "Price per night must be above 0",
      },
    },
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] }, // image URLs (A-05)
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// SRS 4.3: find all rooms of a hotel quickly (hotel page, search).
RoomSchema.index({ hotelId: 1 });

export default mongoose.models.Room || mongoose.model("Room", RoomSchema);
