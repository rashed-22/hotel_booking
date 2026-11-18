import { errorResponse, readValidatedBody } from "@/lib/api";
import { adminRoute } from "@/lib/routes";
import { setRoomActive, updateRoom } from "@/lib/catalogAdmin";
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
// No DELETE route: rooms are never hard-deleted (BR-05).
export const PATCH = adminRoute(async (request, { params }) => {
  const { id } = await params;
  if (!isObjectId(id)) return roomNotFound();

  const { data, response } = await readValidatedBody(request, validateActiveInput);
  if (response) return response;

  const room = await setRoomActive(id, data.isActive);
  return room ? Response.json({ room }) : roomNotFound();
});
