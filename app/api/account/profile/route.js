import { errorResponse, readValidatedBody } from "@/lib/api";
import { getActiveCities } from "@/lib/catalog";
import { updateProfile } from "@/lib/profile";
import { userRoute } from "@/lib/routes";
import { validateProfileInput } from "@/lib/validators";

// GET /api/account/profile – the logged-in user's name, email and
// preferences (FR-AUTH-07). Never includes passwordHash.
export const GET = userRoute(async (request, context, user) => {
  return Response.json({ user });
});

// PATCH /api/account/profile – { name, preferences: { minBudget, maxBudget, city } }.
// The user is taken from the session, and only name and preferences are
// saved: role, email or passwordHash in the body are ignored (NFR-SEC-03).
export const PATCH = userRoute(async (request, context, user) => {
  // The preferred city must be a city that has an active hotel.
  const cities = await getActiveCities();
  const { data, response } = await readValidatedBody(request, (body) => validateProfileInput(body, cities));
  if (response) return response;

  const updated = await updateProfile(user.id, data);
  if (!updated) return errorResponse(404, "USER_NOT_FOUND", "Your account could not be found. Please log in again.");
  return Response.json({ user: updated });
});
