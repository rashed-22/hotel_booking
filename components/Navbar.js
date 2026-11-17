import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

// Shared shell so the loading placeholder and the real header look the same.
function NavShell({ children }) {
  return (
    <header className="border-b border-zinc-200 bg-background dark:border-zinc-800">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4"
      >
        <Link href="/" className="text-lg font-bold tracking-tight">
          BookNSnooze
        </Link>
        <div className="flex items-center gap-2 text-sm sm:gap-4">{children}</div>
      </nav>
    </header>
  );
}

// Shown for a moment while the server checks the cookie (see layout.js).
export function NavbarFallback() {
  return <NavShell />;
}

/*
 * Server Component: reads the login cookie on the server, so the right links
 * are in the HTML from the start (no flash of "Login" for a logged-in user).
 */
export default async function Navbar() {
  let user = null;
  try {
    user = await getCurrentUser();
  } catch (err) {
    // Let Next.js's own internal signals (e.g. "this part is dynamic") pass through.
    unstable_rethrow(err);
    // If the database is down, still show the header (as a guest).
    console.error("Navbar could not load user:", err.message);
  }

  if (!user) {
    return (
      <NavShell>
        <Link href="/login" className="rounded-md px-3 py-2 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800">
          Login
        </Link>
        <Link
          href="/register"
          className="rounded-md bg-blue-600 px-3 py-2 font-medium text-white hover:bg-blue-700"
        >
          Register
        </Link>
      </NavShell>
    );
  }

  return (
    <NavShell>
      {user.role === "admin" && (
        <Link href="/admin" className="rounded-md px-3 py-2 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800">
          Admin
        </Link>
      )}
      {/* Long names are cut off with "..." so the header fits on a 360 px phone. */}
      <span className="max-w-[8rem] truncate text-zinc-600 sm:max-w-[16rem] dark:text-zinc-400" title={user.name}>
        {user.name}
      </span>
      <LogoutButton />
    </NavShell>
  );
}
