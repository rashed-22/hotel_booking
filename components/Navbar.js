import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import StickyHeader from "@/components/StickyHeader";
import UserMenu from "@/components/UserMenu";
import { getCurrentUser } from "@/lib/auth";

// Shared shell so the loading placeholder and the real header look the same.
function NavShell({ children }) {
  return (
    <StickyHeader>
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-4 sm:gap-8">
          <Link href="/" className="group flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white transition group-hover:rotate-6">
              <Icon name="bed" className="h-5 w-5" />
            </span>
            <span className="hidden min-[400px]:inline">
              Book<span className="text-accent">N</span>Snooze
            </span>
          </Link>
          <Link href="/hotels" className="text-sm font-semibold text-muted transition hover:text-primary">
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
        <Button href="/login" variant="ghost" size="sm">
          Log in
        </Button>
        <Button href="/register" size="sm">
          Register
        </Button>
      </NavShell>
    );
  }

  return (
    <NavShell>
      <UserMenu name={user.name} isAdmin={user.role === "admin"} />
    </NavShell>
  );
}
