"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/admin/hotels", label: "Hotels & rooms", icon: "hotel" },
  { href: "/admin/bookings", label: "Bookings", icon: "clipboard" },
];

/*
 * Phones and tablets: a bar with three equal tabs, so every link is always
 * visible (icon above the label on the smallest screens, the label may wrap).
 * From lg: a sticky sidebar next to the page.
 */
export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin"
      className="rounded-2xl bg-white p-1.5 shadow-md ring-1 ring-line lg:sticky lg:top-24 lg:w-56 lg:shrink-0 lg:self-start lg:p-3"
    >
      <p className="hidden px-3 pt-1 pb-2 text-xs font-bold tracking-widest text-muted uppercase lg:block">
        Admin panel
      </p>
      <ul className="grid grid-cols-3 gap-1 lg:grid-cols-1">
        {LINKS.map(({ href, label, icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center text-xs leading-tight font-semibold transition sm:flex-row sm:gap-2 sm:px-3 sm:text-sm lg:justify-start lg:text-left ${
                  active ? "bg-primary text-white shadow-md" : "text-ink hover:bg-primary-soft hover:text-primary"
                }`}
              >
                <Icon name={icon} className="h-4 w-4 shrink-0" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
