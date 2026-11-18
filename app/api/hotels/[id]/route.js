import { errorResponse } from "@/lib/api";
import { apiRoute } from "@/lib/routes";
import { getHotelWithRooms } from "@/lib/catalog";

// GET /api/hotels/:id – one active hotel with its active rooms (FR-HOTEL-02/03). Public.
export const GET = apiRoute(async (request, { params }) => {
  const { id } = await params;
  const hotel = await getHotelWithRooms(id); // also returns null for a malformed id
  if (!hotel) return errorResponse(404, "HOTEL_NOT_FOUND", "Hotel not found.");
  return Response.json({ hotel });
});
