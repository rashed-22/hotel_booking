import { apiRoute } from "@/lib/routes";
import { endSession } from "@/lib/auth";
import { safeNextPath } from "@/lib/validators";

// GET /api/auth/stale-session?next=/login – clear a login cookie that no
// longer belongs to a valid session, then redirect to a local page. Pages
// send visitors here because only a route handler may change cookies.
// It only ever removes the caller's own cookie, so GET is safe here.
export const GET = apiRoute(async (request) => {
  await endSession();
  const next = safeNextPath(new URL(request.url).searchParams.get("next"));
  return Response.redirect(new URL(next, request.url), 307);
});
