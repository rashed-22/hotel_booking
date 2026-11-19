import { getDashboardStats } from "@/lib/adminStats";
import { adminRoute } from "@/lib/routes";

// GET /api/admin/stats – dashboard counts (FR-ADMIN-06). Admins only:
// no login -> 401, normal user -> 403 (NFR-SEC-03).
// Response: { stats: { hotels, activeHotels, rooms, activeRooms, upcomingBookings, bookingsThisMonth, monthStart } }
export const GET = adminRoute(async () => {
  return Response.json({ stats: await getDashboardStats() });
});
