import Icon from "@/components/Icon";
import Link from "next/link";

const SHORTCUTS = [
  {
    href: "/admin/hotels",
    icon: "hotel",
    title: "Hotels & rooms",
    text: "Add, edit and deactivate hotels and their rooms.",
  },
  {
    href: "/admin/bookings",
    icon: "clipboard",
    title: "Bookings",
    text: "See every booking, filter by hotel, status and date, and cancel.",
  },
];

// Placeholder dashboard. The counts (FR-ADMIN-06, Should) are added in Phase 7.
export default function AdminDashboardPage() {
  return (
    <main>
      <h1 className="text-3xl font-extrabold tracking-tight">Admin dashboard</h1>
      <p className="mt-1 text-muted">Counts for hotels, rooms and bookings will appear here later.</p>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2">
        {SHORTCUTS.map((shortcut) => (
          <li key={shortcut.href}>
            <Link
              href={shortcut.href}
              className="group block h-full rounded-2xl bg-white p-6 shadow-md ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary transition group-hover:bg-primary group-hover:text-white">
                <Icon name={shortcut.icon} className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-xl font-bold">{shortcut.title}</h2>
              <p className="mt-1 text-muted">{shortcut.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
