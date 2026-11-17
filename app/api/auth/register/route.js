import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { errorResponse, readJson } from "@/lib/api";
import { validateRegisterInput } from "@/lib/validators";
import {
  AUTH_COOKIE,
  authCookieOptions,
  hashPassword,
  signToken,
  toPublicUser,
} from "@/lib/auth";

// POST /api/auth/register – create an account (FR-AUTH-01, FR-AUTH-02, FR-AUTH-06)
export async function POST(request) {
  const body = await readJson(request);
  if (!body) {
    return errorResponse(400, "INVALID_JSON", "Request body must be a JSON object.");
  }

  // Validate on the server even though the form already checked (SRS 5.3).
  const { errors, data } = validateRegisterInput(body);
  if (Object.keys(errors).length > 0) {
    return errorResponse(400, "VALIDATION_ERROR", "Please fix the highlighted fields.", errors);
  }

  try {
    await connectDB();

    const existing = await User.exists({ email: data.email });
    if (existing) {
      return errorResponse(409, "EMAIL_TAKEN", "An account with this email already exists.", {
        email: "An account with this email already exists.",
      });
    }

    const user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash: await hashPassword(data.password),
      // FR-AUTH-06: always "user". We never read a role from the request body,
      // so nobody can register themselves as admin.
      role: "user",
    });

    // Log the new user in straight away so they can continue booking.
    const token = await signToken(user);
    (await cookies()).set(AUTH_COOKIE, token, authCookieOptions());

    return Response.json({ user: toPublicUser(user) }, { status: 201 });
  } catch (err) {
    // 11000 = MongoDB duplicate key. Happens if two requests with the same
    // email arrive at the same moment and both pass the `exists` check above;
    // the unique index on email is the final guard.
    if (err?.code === 11000) {
      return errorResponse(409, "EMAIL_TAKEN", "An account with this email already exists.", {
        email: "An account with this email already exists.",
      });
    }
    console.error("Register failed:", err.message);
    return errorResponse(500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
  }
}
