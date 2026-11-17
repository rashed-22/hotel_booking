/*
 * Simple in-memory limiter for failed logins (NFR-SEC-05):
 * at most 5 failed attempts per 15 minutes per IP address.
 *
 * LIMITATION: the counts live in this server process's memory. They reset
 * when the server restarts, and on Vercel every serverless instance has its
 * own copy. That is fine for this project; a production site would store the
 * counts in a shared store such as Redis.
 */

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

// ip -> array of timestamps (ms) of recent failed attempts
const failures = globalThis._loginFailures ?? new Map();
// Keep the Map on globalThis so dev hot reload does not reset it on every edit.
globalThis._loginFailures = failures;

function recentFailures(ip, now) {
  const list = (failures.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length > 0) failures.set(ip, list);
  else failures.delete(ip);
  return list;
}

/** Returns { limited: true, retryAfterSeconds } when this IP must wait. */
export function checkLoginLimit(ip, now = Date.now()) {
  const list = recentFailures(ip, now);
  if (list.length >= MAX_FAILURES) {
    // The block lifts when the oldest failure in the window is 15 min old.
    const retryAfterMs = WINDOW_MS - (now - list[0]);
    return { limited: true, retryAfterSeconds: Math.ceil(retryAfterMs / 1000) };
  }
  return { limited: false, retryAfterSeconds: 0 };
}

export function recordLoginFailure(ip, now = Date.now()) {
  const list = recentFailures(ip, now);
  list.push(now);
  failures.set(ip, list);
}

/**
 * Best-effort client IP. On Vercel the first entry of x-forwarded-for is the
 * real client address. Locally there is no proxy, so all requests share
 * the key "local".
 */
export function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}
