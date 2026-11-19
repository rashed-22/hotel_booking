import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import GuestAuthLinks from "@/components/GuestAuthLinks";
import Icon from "@/components/Icon";
import StickyHeader from "@/components/StickyHeader";
import UserMenu from "@/components/UserMenu";
import { getCurrentUser } from "@/lib/auth";

// Shared shell so the loading placeholder and the real header look the same.
function NavShell({ children }) {
  return (
    <StickyHeader>
      <nav aria-label="Main" className="page-container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-4 sm:gap-8">
          <Link href="/" className="group flex min-h-11 items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white transition group-hover:rotate-6">
              <Icon name="bed" className="h-5 w-5" />
            </span>
            <span>
              Book<span className="text-accent">N</span>Snooze
            </span>
          </Link>
          {/* On a phone this link lives in the menu (GuestAuthLinks / UserMenu). */}
          <Link
            href="/hotels"
            className="hidden min-h-11 items-center text-sm font-semibold text-muted transition hover:text-primary sm:flex"
          >
            Hotels
          </Link>
        </div>
        <div className="flex items-center gap-2">{children}</div>
      </nav>
    </StickyHeader>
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
  } catch (error) {
    // Let Next.js's own internal signals (e.g. "this part is dynamic") pass through.
    unstable_rethrow(error);
    // If the database is down, still show the header (as a guest).
    console.error("Navbar could not load user:", error.message);
  }

  if (!user) {
    return (
      <NavShell>
        <GuestAuthLinks />
      </NavShell>
    );
  }

  return (
    <NavShell>
      <UserMenu name={user.name} isAdmin={user.role === "admin"} />
    </NavShell>
  );
}
