import { apiRoute } from "@/lib/routes";
import { getActiveHotels } from "@/lib/catalog";

// GET /api/hotels – active hotels with their lowest room price (FR-HOTEL-01). Public.
export const GET = apiRoute(async () => {
  return Response.json({ hotels: await getActiveHotels() });
});
