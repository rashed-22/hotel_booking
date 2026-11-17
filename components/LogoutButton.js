"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// The cookie is HttpOnly, so JavaScript cannot delete it. We ask the server
// to clear it, then go to the home page and refresh the header.
export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/");
      router.refresh(); // re-render Server Components (the Navbar) without the cookie
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="rounded-md border border-zinc-300 px-3 py-2 font-medium hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-800"
    >
      {loading ? "Logging out…" : "Logout"}
    </button>
  );
}
