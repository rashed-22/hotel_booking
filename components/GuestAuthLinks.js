"use client";

import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import { withNextParam } from "@/lib/urls";

const MENU_ID = "guest-menu";

/*
 * Navbar links for guests. Both "Log in" and "Register" bring the user back
 * to where they were (FR-BOOK-01):
 *  - on /login or /register they keep that page's ?next (e.g. the booking
 *    page the guest was sent from), so switching to Register loses nothing;
 *  - on any other page they return to that page, query string included.
 *
 * From the sm breakpoint up the links sit in the header. On a phone there is
 * not enough room, so a menu button opens a panel with the same links.
 */
export default function GuestAuthLinks() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const onAuthPage = pathname === "/login" || pathname === "/register";
  const query = searchParams.toString();
  const nextPath = onAuthPage ? searchParams.get("next") : `${pathname}${query ? `?${query}` : ""}`;
  const loginHref = withNextParam("/login", nextPath);
  const registerHref = withNextParam("/register", nextPath);
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <div className="hidden items-center gap-2 sm:flex">
        <Button href={loginHref} variant="ghost" size="sm">
          Log in
        </Button>
        <Button href={registerHref} size="sm">
          Register
        </Button>
      </div>

      <div className="sm:hidden" onKeyDown={(event) => event.key === "Escape" && closeMenu()}>
        <button
          type="button"
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
          aria-expanded={menuOpen}
          aria-controls={MENU_ID}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white transition hover:border-primary hover:text-primary"
        >
          <Icon name={menuOpen ? "x" : "menu"} className="h-5 w-5" />
        </button>

        {menuOpen && (
          <div
            id={MENU_ID}
            className="absolute inset-x-0 top-full animate-fade-in border-b border-line bg-white px-4 pb-4 shadow-lg"
          >
            <ul className="flex flex-col gap-2 pt-2">
              <li>
                <Button href="/hotels" variant="ghost" className="w-full justify-start" onClick={closeMenu}>
                  <Icon name="hotel" className="h-5 w-5" />
                  Hotels
                </Button>
              </li>
              <li>
                <Button href={loginHref} variant="secondary" className="w-full" onClick={closeMenu}>
                  Log in
                </Button>
              </li>
              <li>
                <Button href={registerHref} className="w-full" onClick={closeMenu}>
                  Register
                </Button>
              </li>
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
