import { apiRoute } from "@/lib/routes";
import { errorResponse } from "@/lib/api";
import { searchAvailableRooms } from "@/lib/search";
import { buildResultPage } from "@/lib/searchResults";
import { hasErrors, validateRoomSearchQuery } from "@/lib/validators";

// GET /api/rooms/search?city&checkIn&checkOut&guests&minPrice&maxPrice&type&sort&page
// Available rooms from all hotels in a city (FR-SEARCH-01..07): filtered, then
// sorted (sort=price-asc, the default, or price-desc), then 10 per page. The
// /search page uses the same buildResultPage(), so both always agree.
// Response: { results, page, pageSize, total }; `total` counts the matching rooms.
export const GET = apiRoute(async (request) => {
  // URL values are always strings, so no { "$ne": ... } objects can get in.
  const query = Object.fromEntries(new URL(request.url).searchParams);
  const { errors, data } = validateRoomSearchQuery(query);
  if (hasErrors(errors)) {
    // The message lists every problem; `fields` maps each one to its input.
    return errorResponse(400, "VALIDATION_ERROR", Object.values(errors).join(" "), errors);
  }

  const available = await searchAvailableRooms(data);
  const { items, page, pageSize, total } = buildResultPage(available, data);
  return Response.json({ results: items, page, pageSize, total });
});
