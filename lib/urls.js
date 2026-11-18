/*
 * Builds the links that carry a search or a stay through the site, so the
 * dates and guests chosen on the home page reach the hotel page and, in
 * Phase 5, the booking page (FR-BOOK-01: search parameters are kept).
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
 * Link of the Book button. The booking page itself is built in Phase 5.
 * @param {string} roomId
 * @param {{checkIn: string, checkOut: string, guests: number}} stay
 * @returns {string} e.g. /booking/abc?checkIn=...&checkOut=...&guests=2
 */
export function bookingUrl(roomId, { checkIn, checkOut, guests }) {
  return withQuery(`/booking/${roomId}`, { checkIn, checkOut, guests });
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
