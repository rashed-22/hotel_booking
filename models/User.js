import mongoose from "mongoose";

// SRS 4.1 User. Roles: FR-AUTH-06 (new accounts are always "user").
const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true, // index from SRS 4.3
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    // Only the bcrypt hash is stored (NFR-SEC-01). `select: false` keeps it out
    // of normal queries so it is never sent to the browser by accident.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    // Saved preferences for FR-AUTH-07 / FR-REC-01 (Should / Could).
    preferences: {
      minBudget: { type: Number, min: 0 },
      maxBudget: { type: Number, min: 0 },
      city: { type: String, trim: true, maxlength: 100 },
    },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

// Reuse the compiled model if it exists, so hot reload in dev does not throw
// "OverwriteModelError: Cannot overwrite model once compiled".
export default mongoose.models.User || mongoose.model("User", UserSchema);
