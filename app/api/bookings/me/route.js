import { listUserBookings } from "@/lib/bookings";
import { userRoute } from "@/lib/routes";

// GET /api/bookings/me – the current user's own bookings with hotel and room
// info, split into { upcoming, past } (FR-BOOK-06). Logged-in users only.
export const GET = userRoute(async (request, context, user) => {
  return Response.json(await listUserBookings(user.id));
});
