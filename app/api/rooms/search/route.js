import { apiRoute } from "@/lib/routes";
import { errorResponse } from "@/lib/api";
import { SEARCH_PAGE_SIZE } from "@/lib/constants";
import { searchAvailableRooms } from "@/lib/search";
import { applyResultFilters, paginate } from "@/lib/searchResults";
import { hasErrors, validateRoomSearchQuery } from "@/lib/validators";

// GET /api/rooms/search?city&checkIn&checkOut&guests&minPrice&maxPrice&type&page
// Available rooms from all hotels in a city, cheapest first (FR-SEARCH-01..05).
// Response: { results, page, pageSize, total }, with SEARCH_PAGE_SIZE results per page.
export const GET = apiRoute(async (request) => {
  // URL values are always strings, so no { "$ne": ... } objects can get in.
  const query = Object.fromEntries(new URL(request.url).searchParams);
  const { errors, data } = validateRoomSearchQuery(query);
  if (hasErrors(errors)) {
    // The message lists every problem; `fields` maps each one to its input.
    return errorResponse(400, "VALIDATION_ERROR", Object.values(errors).join(" "), errors);
  }

  const available = await searchAvailableRooms(data);
  const filtered = applyResultFilters(available, data);
  const { items, page, pageSize, total } = paginate(filtered, data.page, SEARCH_PAGE_SIZE);
  return Response.json({ results: items, page, pageSize, total });
});
