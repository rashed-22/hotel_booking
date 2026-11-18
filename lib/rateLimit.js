/*
 * Simple in-memory limiter for failed logins (NFR-SEC-05):
 * at most 5 failed attempts per 15 minutes per IP address.
 *
 * LIMITATION: the counts live in this server process's memory. They reset
 * when the server restarts, and on Vercel every serverless instance has its
 * own copy. That is fine for this project; a production site would store the
 * counts in a shared store such as Redis.
 */
import { LOGIN_MAX_FAILURES, LOGIN_WINDOW_MS } from "@/lib/constants";

// ip -> array of timestamps (ms) of recent failed attempts.
// Kept on globalThis so dev hot reload does not reset it on every edit.
const failuresByIp = globalThis._loginFailures ?? new Map();
globalThis._loginFailures = failuresByIp;

function recentFailures(ip, now) {
  const recent = (failuresByIp.get(ip) ?? []).filter((time) => now - time < LOGIN_WINDOW_MS);
  if (recent.length > 0) failuresByIp.set(ip, recent);
  else failuresByIp.delete(ip);
  return recent;
}

/**
 * @param {string} ip client address
 * @param {number} [now] current time in ms (injectable for tests)
 * @returns {{limited: boolean, retryAfterSeconds: number}} limited is true
 *   when this IP must wait
 */
export function checkLoginLimit(ip, now = Date.now()) {
  const recent = recentFailures(ip, now);
  if (recent.length >= LOGIN_MAX_FAILURES) {
    // The block lifts when the oldest failure in the window is old enough.
    const retryAfterMs = LOGIN_WINDOW_MS - (now - recent[0]);
    return { limited: true, retryAfterSeconds: Math.ceil(retryAfterMs / 1000) };
  }
  return { limited: false, retryAfterSeconds: 0 };
}

/**
 * Remember one failed login for this IP.
 * @param {string} ip client address
 * @param {number} [now] current time in ms (injectable for tests)
 * @returns {void}
 */
export function recordLoginFailure(ip, now = Date.now()) {
  const recent = recentFailures(ip, now);
  recent.push(now);
  failuresByIp.set(ip, recent);
}

/**
 * Best-effort client IP. On Vercel the first entry of x-forwarded-for is the
 * real client address. Locally there is no proxy, so all requests share the
 * key "local".
 * @param {Request} request
 * @returns {string}
 */
export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}
