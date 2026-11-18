import { requireAdminPage } from "@/lib/auth";

/*
 * Wraps every /admin page (see app/admin/layout.js), so a page can never be
 * shown to a guest or a normal user, even a static one with no data of its
 * own. Uses the database-backed check. Render it inside <Suspense>.
 */
export default async function AdminGate({ children }) {
  await requireAdminPage();
  return children;
}
