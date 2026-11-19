"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Spinner from "@/components/Spinner";
import { fetchJson } from "@/lib/fetchJson";

// The cookie is HttpOnly, so JavaScript cannot delete it. We ask the server
// to clear it, then go to the home page and refresh the header.
// Styled as a menu item: it lives inside the UserMenu dropdown.
export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    await fetchJson("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh(); // re-render Server Components (the Navbar) without the cookie
    setLoading(false);
  }

  return (
    <button
      type="button"
      role="menuitem"
      onClick={handleLogout}
      disabled={loading}
      className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
    >
      {loading && <Spinner />}
      {loading ? "Logging out…" : "Log out"}
    </button>
  );
}
