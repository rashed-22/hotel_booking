import { apiRoute } from "@/lib/routes";
import { endSession } from "@/lib/auth";

// POST /api/auth/logout – clear the session cookie (FR-AUTH-04).
// POST (not GET) so that a link or image on another site cannot log the user out.
// Calling it while already logged out is harmless, so it always returns 200.
export const POST = apiRoute(async () => {
  await endSession();
  return Response.json({ ok: true });
});
