import connectDB from "@/lib/db";
import { errorResponse } from "@/lib/api";
import { apiRoute } from "@/lib/routes";

// GET /api/health – checks that the app can reach MongoDB Atlas.
export const GET = apiRoute(async () => {
  try {
    await connectDB();
    return Response.json({ status: "ok", db: "connected" });
  } catch (error) {
    // Log the details on the server only; never send them to the browser (NFR-REL-02).
    console.error("Health check failed:", error.message);
    return errorResponse(500, "DB_UNAVAILABLE", "Could not connect to the database.");
  }
});
