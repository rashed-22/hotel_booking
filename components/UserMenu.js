"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Icon from "@/components/Icon";
import LogoutButton from "@/components/LogoutButton";

function MenuLink({ href, icon, onSelect, className = "", children }) {
  return (
    <Link
      href={href}
      role="menuitem"
      onClick={onSelect}
      className={`flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-primary-soft hover:text-primary ${className}`}
    >
      <Icon name={icon} className="h-4 w-4" />
      {children}
    </Link>
  );
}

// Dropdown for the logged-in user: name button, My bookings, Profile, Admin link (admins only) and Log out.
export default function UserMenu({ name, isAdmin }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  // Close on a click outside the menu or on Escape.
  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((isOpen) => !isOpen)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium transition hover:border-primary"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
          {name.charAt(0).toUpperCase()}
        </span>
        {/* Long names are cut off with "..." so the header fits on a 360 px phone. */}
        <span className="max-w-[6rem] truncate sm:max-w-[12rem]">{name}</span>
        <Icon name="chevron-down" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-48 origin-top-right animate-scale-in rounded-xl border border-line bg-white p-1 shadow-xl"
        >
          {/* The header has no room for this link on a phone, so it lives here. */}
          <MenuLink href="/hotels" icon="hotel" onSelect={() => setOpen(false)} className="sm:hidden">
            Hotels
          </MenuLink>
          <MenuLink href="/account/bookings" icon="ticket" onSelect={() => setOpen(false)}>
            My bookings
          </MenuLink>
          <MenuLink href="/account/profile" icon="user" onSelect={() => setOpen(false)}>
            Profile
          </MenuLink>
          {isAdmin && (
            <MenuLink href="/admin" icon="dashboard" onSelect={() => setOpen(false)}>
              Admin panel
            </MenuLink>
          )}
          <LogoutButton />
        </div>
      )}
    </div>
  );
}
