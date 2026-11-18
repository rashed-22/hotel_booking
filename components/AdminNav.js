"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/Icon";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/admin/hotels", label: "Hotels & rooms", icon: "hotel" },
  { href: "/admin/bookings", label: "Bookings", icon: "clipboard" },
];

// Sidebar on wide screens, a horizontal bar on phones.
export default function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin"
      className="flex gap-1 overflow-x-auto border-b border-line bg-white p-2 md:w-60 md:shrink-0 md:flex-col md:border-r md:border-b-0 md:p-4"
    >
      <p className="hidden px-3 pb-2 text-xs font-bold tracking-widest text-muted uppercase md:block">Admin panel</p>
      {LINKS.map(({ href, label, icon, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold whitespace-nowrap transition ${
              active ? "bg-primary text-white shadow-md" : "text-ink hover:bg-primary-soft hover:text-primary"
            }`}
          >
            <Icon name={icon} className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
