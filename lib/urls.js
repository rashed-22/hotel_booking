/*
 * Builds the links that carry a search or a stay through the site, so the
 * dates and guests chosen on the home page reach the hotel page and
 * the booking page (FR-BOOK-01: search parameters are kept).
 */

function withQuery(path, values) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  }
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

/**
 * @param {{city: string, checkIn: string, checkOut: string, guests: number|string}} search
 * @returns {string} e.g. /search?city=Oulu&checkIn=2026-12-12&checkOut=2026-12-15&guests=2
 */
export function searchUrl({ city, checkIn, checkOut, guests }) {
  return withQuery("/search", { city, checkIn, checkOut, guests });
}

/**
 * @param {string} hotelId
 * @param {{checkIn?: string, checkOut?: string, guests?: number}} [stay] kept in the URL when given
 * @returns {string} e.g. /hotels/abc?checkIn=...&checkOut=...&guests=2
 */
export function hotelUrl(hotelId, { checkIn, checkOut, guests } = {}) {
  return withQuery(`/hotels/${hotelId}`, { checkIn, checkOut, guests });
}

/**
 * Link of the Book button (the booking page, FR-BOOK-01..02).
 * @param {string} roomId
 * @param {{checkIn: string, checkOut: string, guests: number}} stay
 * @returns {string} e.g. /booking/abc?checkIn=...&checkOut=...&guests=2
 */
export function bookingUrl(roomId, { checkIn, checkOut, guests }) {
  return withQuery(`/booking/${roomId}`, { checkIn, checkOut, guests });
}

// ---- Returning after login (FR-BOOK-01) ------------------------------------

// Any origin works here: it is only used to check that `next` stays on ours.
const LOCAL_ORIGIN = "http://local.invalid";

/**
 * Only allow a return path inside our own site (open-redirect protection).
 * "/booking/abc?checkIn=...&guests=2" is fine (a query string is allowed);
 * "https://evil.com", "//evil.com", "/\evil.com" and "/\t/evil.com" are not.
 *
 * The value is parsed exactly like a browser would parse it (backslashes
 * become slashes, tabs and newlines are removed), and must still point at our
 * own origin afterwards. Checking the raw text alone is not enough.
 * @param {unknown} next the ?next= value
 * @returns {string} a safe local path with its query string, or "/" if the value is not safe
 */
export function safeNextPath(next) {
  if (typeof next !== "string" || !next.startsWith("/")) return "/";
  try {
    const url = new URL(next, LOCAL_ORIGIN);
    return url.origin === LOCAL_ORIGIN ? url.pathname + url.search + url.hash : "/";
  } catch {
    return "/";
  }
}

/**
 * Add `?next=<path>` to a page link, so that page can send the user back
 * afterwards. The ONE place that builds a `next` parameter (login, register,
 * stale-session redirect). encodeURIComponent keeps the whole path with its
 * own query string inside the one parameter:
 *   withNextParam("/login", "/booking/abc?checkIn=2026-12-12&guests=2")
 *   -> "/login?next=%2Fbooking%2Fabc%3FcheckIn%3D2026-12-12%26guests%3D2"
 * An unsafe or missing next, or "/", gives the plain path.
 * @param {string} path the page to link to, e.g. "/login"
 * @param {unknown} nextPath where to return to afterwards
 * @returns {string}
 */
export function withNextParam(path, nextPath) {
  const next = safeNextPath(nextPath);
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}

/**
 * Turn Next.js `searchParams` into plain strings. A value given twice
 * (?city=a&city=b) arrives as an array; only the first one is used.
 * @param {Object<string, string|string[]|undefined>} searchParams
 * @returns {Object<string, string>}
 */
export function firstValues(searchParams) {
  const values = {};
  for (const [key, value] of Object.entries(searchParams ?? {})) {
    const first = Array.isArray(value) ? value[0] : value;
    if (typeof first === "string") values[key] = first;
  }
  return values;
}
