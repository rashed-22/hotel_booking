import Link from "next/link";
import Icon from "@/components/Icon";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/hotels", label: "Hotels" },
  { href: "/account/bookings", label: "My bookings" },
];

// Site footer, shown on every page (rendered once in app/layout.js).
export default function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-white">
      <div className="page-container flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
              <Icon name="bed" className="h-5 w-5" />
            </span>
            <span>
              Book<span className="text-accent">N</span>Snooze
            </span>
          </Link>
          <p className="mt-1 max-w-xs text-sm text-muted">
            Compare hotel room prices in one place and book the best deal.
          </p>
        </div>

        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-muted transition hover:text-primary"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line">
        <p className="page-container py-4 text-xs text-muted">
          © 2026 BookNSnooze · Capstone project, Centria University of Applied Sciences. Demo site: payments are
          simulated.
        </p>
      </div>
    </footer>
  );
}
