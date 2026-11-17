import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { errorResponse } from "@/lib/api";
import {
  AUTH_COOKIE,
  SESSION_SECONDS,
  signToken,
  verifyToken,
} from "@/lib/token";

export { AUTH_COOKIE, SESSION_SECONDS, signToken, verifyToken };

// NFR-SEC-01: bcrypt cost factor 10 or more. Each +1 doubles the work an
// attacker needs to guess a password; 12 still hashes in well under a second.
const BCRYPT_COST = 12;

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

export function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

/**
 * Cookie options for the login cookie (NFR-SEC-02).
 * - httpOnly: JavaScript in the browser cannot read it, so an XSS bug
 *   cannot steal the session.
 * - secure: only sent over HTTPS. Turned off in development because
 *   localhost runs on plain http.
 * - sameSite "lax": the browser does not send the cookie with form posts
 *   from other sites, which protects against CSRF.
 */
export function authCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  };
}

/** Only the fields that are safe to send to the browser. */
export function toPublicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    preferences: user.preferences ?? {},
    createdAt: user.createdAt,
  };
}

/**
 * Return the logged-in user, or null for a guest.
 *
 * - In a Route Handler pass the `request`, and the cookie is read from it.
 * - In a Server Component call it without arguments, and the cookie is
 *   read with Next.js `cookies()`.
 *
 * The token only proves who the user is. We still load the user from the
 * database, so a deleted account or a changed role takes effect at once
 * instead of after the token expires.
 */
export async function getCurrentUser(request) {
  const token = request
    ? request.cookies?.get(AUTH_COOKIE)?.value
    : (await cookies()).get(AUTH_COOKIE)?.value;

  const payload = await verifyToken(token);
  if (!payload || !mongoose.isValidObjectId(payload.sub)) return null;

  await connectDB();
  // passwordHash has `select: false` in the model, so it is never loaded here.
  const user = await User.findById(payload.sub).lean();
  return user ? toPublicUser(user) : null;
}

/**
 * Server-side permission check for API routes (NFR-SEC-03).
 * Returns an error Response to send back, or null when access is allowed:
 *
 *   const user = await getCurrentUser(request);
 *   const denied = requireRole(user, "admin");
 *   if (denied) return denied;
 *
 * Use role "user" for "any logged-in account" (admins are allowed too).
 */
export function requireRole(user, role = "user") {
  if (!user) {
    return errorResponse(401, "UNAUTHORIZED", "Please log in to continue.");
  }
  if (role === "admin" && user.role !== "admin") {
    return errorResponse(403, "FORBIDDEN", "You do not have permission to do this.");
  }
  return null;
}
