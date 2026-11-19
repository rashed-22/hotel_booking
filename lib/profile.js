import connectDB from "@/lib/db";
import User from "@/models/User";
import { toPublicUser } from "@/lib/auth";

/*
 * Profile and saved preferences (FR-AUTH-07).
 */

// Keep only the preferences that have a value. Saving the whole object this
// way REMOVES a cleared field from the database instead of storing null.
function filledPreferences(preferences) {
  return Object.fromEntries(Object.entries(preferences).filter(([, value]) => value !== null));
}

/**
 * Save a user's name and preferences. Only `name` and `preferences` are
 * written, so the role, email and password can never change here.
 * @param {string} userId from the session, never from the request
 * @param {{name: string, preferences: {minBudget: number|null, maxBudget: number|null, city: string|null}}} profile
 *   validated values (see validateProfileInput)
 * @returns {Promise<object|null>} the updated public user, or null if the account no longer exists
 */
export async function updateProfile(userId, { name, preferences }) {
  await connectDB();
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { name, preferences: filledPreferences(preferences) } },
    { returnDocument: "after", runValidators: true },
  ).lean();
  return user ? toPublicUser(user) : null;
}
