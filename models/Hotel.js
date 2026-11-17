import mongoose from "mongoose";

// SRS 4.1 Hotel. Hotels are deactivated, never hard-deleted (BR-05).
const HotelSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] }, // image URLs (A-05)
    isActive: { type: Boolean, default: true },
    // Kept up to date when reviews are added/deleted (FR-HOTEL-04, Could).
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

// SRS 4.3: search filters hotels by city.
HotelSchema.index({ city: 1 });

export default mongoose.models.Hotel || mongoose.model("Hotel", HotelSchema);
