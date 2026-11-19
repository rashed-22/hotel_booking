import Link from "next/link";
import DashboardStats from "@/components/DashboardStats";
import Icon from "@/components/Icon";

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

// Admin dashboard: live counts (FR-ADMIN-06) and shortcuts to the admin pages.
export default function AdminDashboardPage() {
  return (
    <main className="space-y-10">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Admin dashboard</h1>
        <p className="mt-1 text-muted">Live counts straight from the database.</p>
      </div>

      <DashboardStats />

      <section aria-labelledby="shortcuts-heading">
        <h2 id="shortcuts-heading" className="mb-4 text-xl font-bold">
          Manage
        </h2>
        <ul className="grid gap-6 sm:grid-cols-2">
          {SHORTCUTS.map((shortcut) => (
            <li key={shortcut.href}>
              <Link
                href={shortcut.href}
                className="group block h-full rounded-2xl bg-white p-6 shadow-md ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary transition group-hover:bg-primary group-hover:text-white">
                  <Icon name={shortcut.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-xl font-bold">{shortcut.title}</h3>
                <p className="mt-1 text-muted">{shortcut.text}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
