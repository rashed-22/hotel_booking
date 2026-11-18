import { errorResponse } from "@/lib/api";
import { adminRoute } from "@/lib/routes";
import { cancelBookingAsAdmin } from "@/lib/adminBookings";
import { isObjectId } from "@/lib/validators";

const bookingNotFound = () => errorResponse(404, "BOOKING_NOT_FOUND", "Booking not found.");

// PATCH /api/admin/bookings/:id/cancel – cancel any booking (FR-ADMIN-05). Admin only.
export const PATCH = adminRoute(async (request, { params }) => {
  const { id } = await params;
  if (!isObjectId(id)) return bookingNotFound();

  const result = await cancelBookingAsAdmin(id);
  if (result.outcome === "cancelled") return Response.json({ booking: result.booking });
  if (result.outcome === "already_cancelled") {
    return errorResponse(409, "ALREADY_CANCELLED", "This booking is already cancelled.");
  }
  return bookingNotFound();
});
