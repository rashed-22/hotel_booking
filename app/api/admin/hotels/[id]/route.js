import { errorResponse, problemResponse, readValidatedBody } from "@/lib/api";
import { adminRoute } from "@/lib/routes";
import { deleteHotel, setHotelActive, updateHotel } from "@/lib/catalogAdmin";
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
export const PATCH = adminRoute(async (request, { params }) => {
  const { id } = await params;
  if (!isObjectId(id)) return hotelNotFound();

  const { data, response } = await readValidatedBody(request, validateActiveInput);
  if (response) return response;

  const hotel = await setHotelActive(id, data.isActive);
  return hotel ? Response.json({ hotel }) : hotelNotFound();
});

// DELETE /api/admin/hotels/:id – delete the hotel and its rooms. 409 if any
// room ever had a booking: deactivate instead (BR-05).
export const DELETE = adminRoute(async (request, { params }) => {
  const { id } = await params;
  if (!isObjectId(id)) return hotelNotFound();

  const { problem, roomsDeleted } = await deleteHotel(id);
  return problem ? problemResponse(problem) : Response.json({ deleted: true, roomsDeleted });
});
