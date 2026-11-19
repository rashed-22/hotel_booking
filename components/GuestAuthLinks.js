"use client";

import { usePathname, useSearchParams } from "next/navigation";
import Button from "@/components/Button";
import { withNextParam } from "@/lib/urls";

/*
 * "Log in" and "Register" in the Navbar for guests. Both bring the user back
 * to where they were (FR-BOOK-01):
 *  - on /login or /register they keep that page's ?next (e.g. the booking
 *    page the guest was sent from), so switching to Register loses nothing;
 *  - on any other page they return to that page, query string included.
 */
export default function GuestAuthLinks() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onAuthPage = pathname === "/login" || pathname === "/register";
  const query = searchParams.toString();
  const nextPath = onAuthPage ? searchParams.get("next") : `${pathname}${query ? `?${query}` : ""}`;

  return (
    <>
      <Button href={withNextParam("/login", nextPath)} variant="ghost" size="sm">
        Log in
      </Button>
      <Button href={withNextParam("/register", nextPath)} size="sm">
        Register
      </Button>
    </>
  );
}
