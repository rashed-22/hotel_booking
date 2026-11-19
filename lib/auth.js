import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { errorResponse } from "@/lib/api";
import { AUTH_COOKIE, BCRYPT_COST, SESSION_SECONDS } from "@/lib/constants";
import { signToken, verifyToken } from "@/lib/token";
import { safeNextPath, withNextParam } from "@/lib/urls";

export { signToken, verifyToken };

/**
 * Hash a password with bcrypt (NFR-SEC-01).
 * @param {string} password plain text
 * @returns {Promise<string>} the hash to store
 */
export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

/**
 * @param {string} password plain text typed by the user
 * @param {string} passwordHash the stored hash
 * @returns {Promise<boolean>} true if they match
 */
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
 * @returns {object} options for cookies().set()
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

/**
 * Only the fields that are safe to send to the browser.
 * @param {object} user a User document or lean object
 * @returns {{id: string, name: string, email: string, role: string, preferences: object, createdAt: Date}}
 */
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
 * Log a user in: set the signed, HttpOnly session cookie.
 * @param {object} user a User document
 * @returns {Promise<void>}
 */
export async function startSession(user) {
  const token = await signToken(user);
  (await cookies()).set(AUTH_COOKIE, token, authCookieOptions());
}

/**
 * Log the current user out by clearing the cookie (FR-AUTH-04).
 * @returns {Promise<void>}
 */
export async function endSession() {
  (await cookies()).delete(AUTH_COOKIE);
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
 * @param {Request} [request]
 * @returns {Promise<object|null>} the public user, or null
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
 *
 *   const user = await getCurrentUser(request);
 *   const denied = requireRole(user, "admin");
 *   if (denied) return denied;
 *
 * @param {object|null} user from getCurrentUser
 * @param {"user"|"admin"} [role] "user" means any logged-in account (admins too)
 * @returns {Response|null} an error Response to send back, or null when allowed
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

// Route handler that clears a stale cookie and redirects on (see below).
const STALE_SESSION_PATH = "/api/auth/stale-session";

/**
 * Send a visitor who is not logged in to `destination`. If the browser still
 * holds a login cookie, that cookie is stale (bad signature, expired, or the
 * user was deleted), so go through the route handler that clears it first.
 * A page cannot change cookies while it renders, a route handler can.
 * @param {string} destination local path to end up on
 * @returns {Promise<never>} always redirects
 */
async function redirectGuest(destination) {
  if ((await cookies()).has(AUTH_COOKIE)) {
    redirect(withNextParam(STALE_SESSION_PATH, destination));
  }
  redirect(destination);
}

/**
 * For /login and /register. A user who is already logged in does not need
 * the form, so they go straight to the page they were heading for (`?next`,
 * FR-BOOK-01), or the home page. Guests (including visitors with a stale
 * cookie, which is cleared) see the page. proxy.js cannot ask the database,
 * so this is where "logged in" is decided.
 * @param {"/login"|"/register"} authPath the page being shown
 * @param {unknown} next the ?next= value from the URL (checked here)
 * @returns {Promise<void>}
 */
export async function redirectIfLoggedIn(authPath, next) {
  const nextPath = safeNextPath(next);
  if (await getCurrentUser()) redirect(nextPath);
  // Come back to the same form, still with its ?next, after clearing the cookie.
  if ((await cookies()).has(AUTH_COOKIE)) await redirectGuest(withNextParam(authPath, nextPath));
}

/**
 * For pages that need a logged-in user (booking, my bookings). proxy.js
 * already sends visitors without a valid token to /login; this also catches
 * a valid token whose user no longer exists. The login page brings the user
 * back to `returnPath` afterwards, query string included (FR-BOOK-01).
 * @param {string} returnPath local path (with ?query) to come back to after login
 * @returns {Promise<object>} the user (otherwise redirects and never returns)
 */
export async function requireUserPage(returnPath) {
  const user = await getCurrentUser();
  if (!user) await redirectGuest(withNextParam("/login", returnPath));
  return user;
}

/**
 * Same check for admin PAGES (server components), using the same rule as
 * everywhere else: the user must still exist in the database and be an admin
 * right now (not just when the token was issued).
 * - guest or stale cookie -> /login (stale cookie cleared)
 * - logged-in non-admin   -> home page (the API answers 403, FR-ADMIN-01)
 * @returns {Promise<object>} the admin user (otherwise redirects and never returns)
 */
export async function requireAdminPage() {
  const user = await requireUserPage("/admin");
  if (user.role !== "admin") redirect("/");
  return user;
}

/**
 * Create a new account (FR-AUTH-01, FR-AUTH-06).
 * @param {{name: string, email: string, password: string}} input validated values
 * @returns {Promise<{user: object}|{emailTaken: true}>} the new User document,
 *   or { emailTaken: true } if the email is already registered
 */
export async function registerUser({ name, email, password }) {
  await connectDB();
  try {
    const user = await User.create({
      name,
      email,
      passwordHash: await hashPassword(password),
      // FR-AUTH-06: always "user". A role is never read from the request, so
      // nobody can register themselves as admin.
      role: "user",
    });
    return { user };
  } catch (error) {
    // 11000 = duplicate key: the unique index on email is the final guard
    // against two registrations with the same email at the same moment.
    if (error?.code === 11000) return { emailTaken: true };
    throw error;
  }
}

// A real bcrypt hash of a random string, created once. When the email does
// not exist we still compare against it, so the response takes the same time
// as for a real account (otherwise the speed would reveal which emails exist).
let dummyHashPromise;
function getDummyHash() {
  dummyHashPromise ??= hashPassword(crypto.randomUUID());
  return dummyHashPromise;
}

/**
 * Check an email and password (FR-AUTH-03).
 * @param {string} email normalised email
 * @param {string} password plain text
 * @returns {Promise<object|null>} the User document, or null for a wrong
 *   email or password (the caller must not say which one was wrong)
 */
export async function authenticateUser(email, password) {
  await connectDB();
  // passwordHash is hidden by default (select: false), so ask for it here.
  const user = await User.findOne({ email }).select("+passwordHash");
  const passwordMatches = await verifyPassword(password, user ? user.passwordHash : await getDummyHash());
  return user && passwordMatches ? user : null;
}
