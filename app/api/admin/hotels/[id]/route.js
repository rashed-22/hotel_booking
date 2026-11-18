import { errorResponse, readValidatedBody } from "@/lib/api";
import { adminRoute } from "@/lib/routes";
import { setHotelActive, updateHotel } from "@/lib/catalogAdmin";
import { isObjectId, validateActiveInput, validateHotelInput } from "@/lib/validators";

const hotelNotFound = () => errorResponse(404, "HOTEL_NOT_FOUND", "Hotel not found.");

// PUT /api/admin/hotels/:id – edit a hotel (FR-ADMIN-02). Admin only.
export const PUT = adminRoute(async (request, { params }) => {
  const { id } = await params;
  if (!isObjectId(id)) return hotelNotFound();

  const { data, response } = await readValidatedBody(request, validateHotelInput);
  if (response) return response;

  const hotel = await updateHotel(id, data);
  return hotel ? Response.json({ hotel }) : hotelNotFound();
});

// PATCH /api/admin/hotels/:id – activate or deactivate: { "isActive": false }.
// There is no DELETE route on purpose: hotels with bookings must never be
// removed (BR-05), so "removing" a hotel means deactivating it.
export const PATCH = adminRoute(async (request, { params }) => {
  const { id } = await params;
  if (!isObjectId(id)) return hotelNotFound();

  const { data, response } = await readValidatedBody(request, validateActiveInput);
  if (response) return response;

  const hotel = await setHotelActive(id, data.isActive);
  return hotel ? Response.json({ hotel }) : hotelNotFound();
});
