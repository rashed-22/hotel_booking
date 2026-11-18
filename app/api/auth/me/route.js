import { apiRoute } from "@/lib/routes";
import { endSession, getCurrentUser, requireRole } from "@/lib/auth";

// GET /api/auth/me – the logged-in user, without passwordHash.
// Returns 401 if there is no cookie, the token is invalid or expired, or the
// user no longer exists (FR-AUTH-05). A cookie that gave 401 is cleared.
export const GET = apiRoute(async (request) => {
  const user = await getCurrentUser(request);
  const denied = requireRole(user, "user");
  if (denied) await endSession();
  return denied ?? Response.json({ user });
});
