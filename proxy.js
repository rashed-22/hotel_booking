import { NextResponse } from "next/server";
import { AUTH_COOKIE, verifyToken } from "@/lib/token";

/*
 * proxy.js (called middleware.js before Next.js 16) runs BEFORE a page is
 * rendered. We use it for fast redirects:
 *   - /account/*, /booking/*  -> must be logged in
 *   - /admin/*                -> must be logged in as admin
 *   - /login, /register       -> logged-in users are sent to the home page
 *
 * It only checks the token (signature, expiry, role inside it); it does not
 * call the database. This is an "optimistic" check for a nicer user
 * experience. The real security check is repeated on the server in every
 * API route with getCurrentUser + requireRole (NFR-SEC-03).
 */
export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  const session = await verifyToken(token);

  const isGuestOnly = pathname === "/login" || pathname === "/register";
  const needsAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  if (isGuestOnly) {
    return session
      ? NextResponse.redirect(new URL("/", request.url))
      : NextResponse.next();
  }

  if (!session) {
    // Send the user to the login page and remember where they wanted to go.
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + search);
    const response = NextResponse.redirect(loginUrl);
    // If there was a cookie, it is expired or invalid, so remove it.
    if (token) response.cookies.delete(AUTH_COOKIE);
    return response;
  }

  if (needsAdmin && session.role !== "admin") {
    // Logged in, but not an admin: logging in again would not help,
    // so go to the home page instead of the login page.
    return NextResponse.redirect(new URL("/", request.url));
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
