import { errorResponse } from "@/lib/api";
import { adminRoute } from "@/lib/routes";
import { listAdminBookings } from "@/lib/adminBookings";
import { hasErrors, validateBookingFilters } from "@/lib/validators";

// GET /api/admin/bookings?hotelId=&status=&from=&to=&page= – bookings, 20 per
// page (FR-ADMIN-04). `from` / `to` (YYYY-MM-DD, inclusive) filter on check-in.
export const GET = adminRoute(async (request) => {
  const { errors, data } = validateBookingFilters(Object.fromEntries(request.nextUrl.searchParams));
  if (hasErrors(errors)) {
    return errorResponse(400, "VALIDATION_ERROR", "Please fix the filters.", errors);
  }
  return Response.json(await listAdminBookings(data));
});
