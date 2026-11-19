import { errorResponse, readValidatedBody } from "@/lib/api";
import { apiRoute } from "@/lib/routes";
import { authenticateUser, startSession, toPublicUser } from "@/lib/auth";
import { checkLoginLimit, getClientIp, recordLoginFailure } from "@/lib/rateLimit";
import { validateLoginInput } from "@/lib/validators";

// One generic message for "no such email" and "wrong password" (FR-AUTH-03),
// so an attacker cannot use the login form to find out which emails exist.
const INVALID_LOGIN_MESSAGE = "Incorrect email or password.";

// POST /api/auth/login – check email + password, set the session cookie (FR-AUTH-03)
export const POST = apiRoute(async (request) => {
  // NFR-SEC-05: refuse early if this IP has failed too often recently.
  const ip = getClientIp(request);
  const limit = checkLoginLimit(ip);
  if (limit.limited) {
    const response = errorResponse(
      429,
      "TOO_MANY_ATTEMPTS",
      "Too many failed login attempts. Please try again in 15 minutes.",
    );
    response.headers.set("Retry-After", String(limit.retryAfterSeconds));
    return response;
  }

  const { data, response } = await readValidatedBody(request, validateLoginInput);
  if (response) return response;

  const user = await authenticateUser(data.email, data.password);
  if (!user) {
    recordLoginFailure(ip);
    return errorResponse(401, "INVALID_CREDENTIALS", INVALID_LOGIN_MESSAGE);
  }

  await startSession(user);
  return Response.json({ user: toPublicUser(user) });
});
