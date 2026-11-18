import { Suspense } from "react";
import AdminGate from "@/components/AdminGate";
import AdminNav from "@/components/AdminNav";
import { AdminPageSkeleton } from "@/components/Skeleton";

export const metadata = { title: "Admin – BookNSnooze" };

// Sidebar layout for every /admin page. Access is enforced by proxy.js (no
// valid token -> /login), by AdminGate here (token + database + role), by
// requireAdminPage() next to each page's data, and by adminRoute() in every
// admin API route (FR-ADMIN-01).
export default function AdminLayout({ children }) {
  return (
    <div className="page-container flex flex-1 flex-col gap-6 py-6 lg:flex-row lg:gap-8 lg:py-10">
      {/* usePathname() inside AdminNav needs a Suspense boundary (Cache Components) */}
      <Suspense fallback={<div className="h-16 rounded-2xl bg-white ring-1 ring-line lg:w-56 lg:shrink-0" />}>
        <AdminNav />
      </Suspense>
      {/* min-w-0: a wide table scrolls inside its card instead of widening the page. */}
      <div className="min-w-0 flex-1">
        <Suspense fallback={<AdminPageSkeleton />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </div>
    </div>
  );
}
