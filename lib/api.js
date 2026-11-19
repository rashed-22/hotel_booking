// Shared helpers for API route handlers.
import { hasErrors } from "@/lib/validators";

/**
 * Build a JSON error response in the format from SRS 5.3:
 *   { "error": { "code": "ROOM_UNAVAILABLE", "message": "..." } }
 * @param {number} status HTTP status code
 * @param {string} code machine-readable code, e.g. "VALIDATION_ERROR"
 * @param {string} message text that is safe to show to the user
 * @param {Object<string, string>} [fields] per-field messages for forms,
 *   e.g. { email: "Enter a valid email address." }
 * @returns {Response}
 */
export function errorResponse(status, code, message, fields) {
  const error = { code, message };
  if (fields && hasErrors(fields)) error.fields = fields;
  return Response.json({ error }, { status });
}

/**
 * Turn a business-rule problem from lib/ (e.g. lib/bookings.js) into an API
 * error response.
 * @param {{status: number, code: string, message: string}} problem
 * @returns {Response}
 */
export function problemResponse({ status, code, message }) {
  return errorResponse(status, code, message);
}

/**
 * Generic 500 response. Details are logged on the server, never sent to the
 * browser (NFR-REL-02).
 * @returns {Response}
 */
export function internalErrorResponse() {
  return errorResponse(500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
}

/**
 * Read the JSON body of a request.
 * @param {Request} request
 * @returns {Promise<object|null>} the body, or null if it is missing, not
 *   valid JSON, or not a plain object (e.g. an array or a string)
 */
export async function readJson(request) {
  try {
    const body = await request.json();
    if (body === null || typeof body !== "object" || Array.isArray(body)) return null;
    return body;
  } catch {
    return null;
  }
}

/**
 * Parse and validate a request body in one step (SRS 5.3: all input is
 * validated on the server). Route handlers use it like this:
 *
 *   const { data, response } = await readValidatedBody(request, validateHotelInput);
 *   if (response) return response;
 *
 * @param {Request} request
 * @param {(body: object) => {errors: object, data: object}} validate a validate*Input function
 * @returns {Promise<{data: object}|{response: Response}>} the cleaned data, or
 *   the 400 error response to return
 */
export async function readValidatedBody(request, validate) {
  const body = await readJson(request);
  if (!body) {
    return { response: errorResponse(400, "INVALID_JSON", "Request body must be a JSON object.") };
  }
  const { errors, data } = validate(body);
  if (hasErrors(errors)) {
    return {
      response: errorResponse(400, "VALIDATION_ERROR", "Please fix the highlighted fields.", errors),
    };
  }
  return { data };
}
