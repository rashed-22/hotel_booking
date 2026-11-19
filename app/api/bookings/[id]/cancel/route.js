import { errorResponse, problemResponse } from "@/lib/api";
import { cancelOwnBooking } from "@/lib/bookings";
import { userRoute } from "@/lib/routes";
import { isObjectId } from "@/lib/validators";

// PATCH /api/bookings/:id/cancel – cancel your own upcoming booking until the
// day before check-in (FR-BOOK-07). Another user's booking answers 404, the
// same as a missing one (FR-BOOK-08). The room's nights are freed again.
export const PATCH = userRoute(async (request, { params }, user) => {
  const { id } = await params;
  if (!isObjectId(id)) return errorResponse(404, "BOOKING_NOT_FOUND", "Booking not found.");

  const { booking, problem } = await cancelOwnBooking(id, user.id);
  if (problem) return problemResponse(problem);
  return Response.json({ booking });
});
