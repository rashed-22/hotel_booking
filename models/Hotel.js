import mongoose from "mongoose";
import {
  MAX_ADDRESS_LENGTH,
  MAX_CITY_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_HOTEL_NAME_LENGTH,
} from "../lib/constants.js";

// SRS 4.1 Hotel. Hotels are deactivated, never hard-deleted (BR-05).
const HotelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: MAX_HOTEL_NAME_LENGTH },
    city: { type: String, required: true, trim: true, maxlength: MAX_CITY_LENGTH },
    address: { type: String, required: true, trim: true, maxlength: MAX_ADDRESS_LENGTH },
    description: { type: String, required: true, trim: true, maxlength: MAX_DESCRIPTION_LENGTH },
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] }, // image URLs (A-05)
    isActive: { type: Boolean, default: true },
    // Kept up to date when reviews are added/deleted (FR-HOTEL-04, Could).
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

// SRS 4.3: search filters hotels by city.
HotelSchema.index({ city: 1 });

export default mongoose.models.Hotel || mongoose.model("Hotel", HotelSchema);
