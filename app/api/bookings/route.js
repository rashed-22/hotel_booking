import { problemResponse, readValidatedBody } from "@/lib/api";
import { createBooking } from "@/lib/bookings";
import { userRoute } from "@/lib/routes";
import { validateBookingInput } from "@/lib/validators";

// POST /api/bookings { roomId, checkIn, checkOut, guests } – book a room
// (FR-BOOK-03..05). Logged-in users only. The user comes from the session and
// the price from the database; any price or user id in the body is ignored.
// 201 { booking } | 400 invalid input | 401 | 404 room gone | 409 ROOM_UNAVAILABLE
export const POST = userRoute(async (request, context, user) => {
  const { data, response } = await readValidatedBody(request, validateBookingInput);
  if (response) return response;

  const { booking, problem } = await createBooking({ userId: user.id, ...data });
  if (problem) return problemResponse(problem);
  return Response.json({ booking }, { status: 201 });
});
