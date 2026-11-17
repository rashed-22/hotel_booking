import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { errorResponse, readJson } from "@/lib/api";
import { validateLoginInput } from "@/lib/validators";
import {
  AUTH_COOKIE,
  authCookieOptions,
  hashPassword,
  signToken,
  toPublicUser,
  verifyPassword,
} from "@/lib/auth";
import { checkLoginLimit, getClientIp, recordLoginFailure } from "@/lib/rateLimit";

// One generic message for "no such email" and "wrong password" (FR-AUTH-03),
// so an attacker cannot use the login form to find out which emails exist.
const INVALID_LOGIN_MESSAGE = "Incorrect email or password.";

// A real bcrypt hash of a random string, created once. When the email does not
// exist we still compare against it, so the response takes the same time as
// for a real account (otherwise the speed would reveal which emails exist).
let dummyHashPromise;
function getDummyHash() {
  dummyHashPromise ??= hashPassword(crypto.randomUUID());
  return dummyHashPromise;
}

function tooManyAttempts(retryAfterSeconds) {
  const response = errorResponse(
    429,
    "TOO_MANY_ATTEMPTS",
    "Too many failed login attempts. Please try again in 15 minutes."
  );
  response.headers.set("Retry-After", String(retryAfterSeconds));
  return response;
}

// POST /api/auth/login – check email + password, set the session cookie (FR-AUTH-03)
export async function POST(request) {
  // NFR-SEC-05: refuse early if this IP has failed 5 times in 15 minutes.
  const ip = getClientIp(request);
  const limit = checkLoginLimit(ip);
  if (limit.limited) return tooManyAttempts(limit.retryAfterSeconds);

  const body = await readJson(request);
  if (!body) {
    return errorResponse(400, "INVALID_JSON", "Request body must be a JSON object.");
  }

  const { errors, data } = validateLoginInput(body);
  if (Object.keys(errors).length > 0) {
    return errorResponse(400, "VALIDATION_ERROR", "Please fix the highlighted fields.", errors);
  }

  try {
    await connectDB();
    // passwordHash is hidden by default (select: false), so ask for it here.
    const user = await User.findOne({ email: data.email }).select("+passwordHash");

    const passwordOk = await verifyPassword(
      data.password,
      user ? user.passwordHash : await getDummyHash()
    );

    if (!user || !passwordOk) {
      recordLoginFailure(ip);
      return errorResponse(401, "INVALID_CREDENTIALS", INVALID_LOGIN_MESSAGE);
    }

    const token = await signToken(user);
    (await cookies()).set(AUTH_COOKIE, token, authCookieOptions());

    return Response.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error("Login failed:", err.message);
    return errorResponse(500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
  }
}
