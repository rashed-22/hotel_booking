import { readValidatedBody } from "@/lib/api";
import { adminRoute } from "@/lib/routes";
import { createHotel } from "@/lib/catalogAdmin";
import { validateHotelInput } from "@/lib/validators";

// POST /api/admin/hotels – create a hotel (FR-ADMIN-02). Admin only.
export const POST = adminRoute(async (request) => {
  const { data, response } = await readValidatedBody(request, validateHotelInput);
  if (response) return response;

  return Response.json({ hotel: await createHotel(data) }, { status: 201 });
});
