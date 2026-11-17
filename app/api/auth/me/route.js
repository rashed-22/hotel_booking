import { unstable_rethrow } from "next/navigation";
import { errorResponse } from "@/lib/api";
import { getCurrentUser, requireRole } from "@/lib/auth";

// GET /api/auth/me – the logged-in user, without passwordHash.
// Returns 401 if there is no cookie or the token is invalid or expired (FR-AUTH-05).
export async function GET(request) {
  try {
    const user = await getCurrentUser(request);
    const denied = requireRole(user, "user");
    if (denied) return denied;
    return Response.json({ user });
  } catch (err) {
    // Let Next.js's own internal signals (e.g. "this route is dynamic") pass through.
    unstable_rethrow(err);
    console.error("Get current user failed:", err.message);
    return errorResponse(500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
  }
}
