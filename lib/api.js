// Shared helpers for API route handlers.

/**
 * Build a JSON error response in the format from SRS 5.3:
 *   { "error": { "code": "ROOM_UNAVAILABLE", "message": "..." } }
 * `fields` is optional and holds per-field messages for forms,
 * e.g. { email: "Enter a valid email address." }.
 */
export function errorResponse(status, code, message, fields) {
  const error = { code, message };
  if (fields && Object.keys(fields).length > 0) error.fields = fields;
  return Response.json({ error }, { status });
}

/**
 * Read the JSON body of a request. Returns null if the body is missing,
 * not valid JSON, or not a plain object (e.g. an array or a string).
 */
export async function readJson(request) {
  try {
    const body = await request.json();
    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      return null;
    }
    return body;
  } catch {
    return null;
  }
}
