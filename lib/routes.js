import { connection } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { internalErrorResponse } from "@/lib/api";
import { getCurrentUser, requireRole } from "@/lib/auth";

/**
 * Wrap an API route handler with the error handling every route needs.
 * Unexpected errors are logged on the server and become a generic 500, so no
 * stack trace reaches the browser (NFR-REL-02).
 * @param {(request: Request, context: object) => Promise<Response>} handler
 * @returns {(request: Request, context: object) => Promise<Response>}
 */
export function apiRoute(handler) {
  return async (request, context) => {
    try {
      // Cache Components: GET handlers are prerendered unless told otherwise,
      // but our data changes, so run on every request.
      if (request.method === "GET") await connection();
      return await handler(request, context);
    } catch (error) {
      unstable_rethrow(error); // let Next.js internal signals through
      console.error(`${request.method} ${new URL(request.url).pathname} failed:`, error.message);
      return internalErrorResponse();
    }
  };
}

/**
 * Like apiRoute, but only admins get through (FR-ADMIN-01, NFR-SEC-03):
 * no login -> 401, normal user -> 403. The handler is called as
 * handler(request, context, adminUser).
 * @param {(request: Request, context: object, admin: object) => Promise<Response>} handler
 * @returns {(request: Request, context: object) => Promise<Response>}
 */
export function adminRoute(handler) {
  return apiRoute(async (request, context) => {
    const user = await getCurrentUser(request);
    const denied = requireRole(user, "admin");
    if (denied) return denied;
    return handler(request, context, user);
  });
}
