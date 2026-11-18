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
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col md:flex-row">
      {/* usePathname() inside AdminNav needs a Suspense boundary (Cache Components) */}
      <Suspense fallback={<div className="md:w-60" />}>
        <AdminNav />
      </Suspense>
      <div className="min-w-0 flex-1 p-4 md:p-8">
        <Suspense fallback={<AdminPageSkeleton />}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </div>
    </div>
  );
}
