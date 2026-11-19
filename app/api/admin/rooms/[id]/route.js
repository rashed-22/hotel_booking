import { errorResponse, problemResponse, readValidatedBody } from "@/lib/api";
import { adminRoute } from "@/lib/routes";
import { deleteRoom, setRoomActive, updateRoom } from "@/lib/catalogAdmin";
import { isObjectId, validateActiveInput, validateRoomInput } from "@/lib/validators";

const roomNotFound = () => errorResponse(404, "ROOM_NOT_FOUND", "Room not found.");

// PUT /api/admin/rooms/:id – edit a room (FR-ADMIN-03). Admin only.
export const PUT = adminRoute(async (request, { params }) => {
  const { id } = await params;
  if (!isObjectId(id)) return roomNotFound();

  const { data, response } = await readValidatedBody(request, validateRoomInput);
  if (response) return response;

  const room = await updateRoom(id, data);
  return room ? Response.json({ room }) : roomNotFound();
});

// PATCH /api/admin/rooms/:id – activate or deactivate: { "isActive": false }.
export const PATCH = adminRoute(async (request, { params }) => {
  const { id } = await params;
  if (!isObjectId(id)) return roomNotFound();

  const { data, response } = await readValidatedBody(request, validateActiveInput);
  if (response) return response;

  const room = await setRoomActive(id, data.isActive);
  return room ? Response.json({ room }) : roomNotFound();
});

// DELETE /api/admin/rooms/:id – 409 if the room ever had a booking: deactivate
// instead (BR-05).
export const DELETE = adminRoute(async (request, { params }) => {
  const { id } = await params;
  if (!isObjectId(id)) return roomNotFound();

  const { problem } = await deleteRoom(id);
  return problem ? problemResponse(problem) : Response.json({ deleted: true });
});
