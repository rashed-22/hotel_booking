import { errorResponse, readValidatedBody } from "@/lib/api";
import { adminRoute } from "@/lib/routes";
import { createRoom } from "@/lib/catalogAdmin";
import { validateRoomInput } from "@/lib/validators";

// POST /api/admin/rooms – create a room for a hotel (FR-ADMIN-03). Admin only.
export const POST = adminRoute(async (request) => {
  const { data, response } = await readValidatedBody(request, (body) =>
    validateRoomInput(body, { requireHotelId: true }),
  );
  if (response) return response;

  const room = await createRoom(data);
  if (!room) return errorResponse(404, "HOTEL_NOT_FOUND", "Hotel not found.");
  return Response.json({ room }, { status: 201 });
});
