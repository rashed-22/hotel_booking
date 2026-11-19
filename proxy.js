import { NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/lib/constants";
import { verifyToken } from "@/lib/token";
import { withNextParam } from "@/lib/urls";

/*
 * proxy.js (called middleware.js before Next.js 16) runs BEFORE a page is
 * rendered. It only does one thing: a visitor without a valid token (missing,
 * bad signature or expired) who opens /account/*, /booking/* or /admin/* goes
 * to /login, and the bad cookie is removed.
 *
 * It does not call the database, so it cannot know whether the user still
 * exists or is an admin. It therefore never decides "logged in" for the user:
 *   - /login, /register -> pass through; the page redirects real users away
 *     (components/GuestOnly.js)
 *   - role checks       -> requireAdminPage() and requireRole() use the
 *     database (NFR-SEC-03)
 */
export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  const session = await verifyToken(token);

  const isGuestOnly = pathname === "/login" || pathname === "/register";
  if (isGuestOnly) return NextResponse.next();

  if (!session) {
    // Send the user to the login page and remember where they wanted to go,
    // query string included (FR-BOOK-01: dates and guests are kept).
    const response = NextResponse.redirect(new URL(withNextParam("/login", pathname + search), request.url));
    // If there was a cookie, it is expired or invalid, so remove it.
    if (token) response.cookies.delete(AUTH_COOKIE);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  // Only run on these paths, not on static files, images or API routes
  // (API routes check auth themselves and must return JSON, not redirects).
  matcher: [
    "/account/:path*",
    "/booking/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
