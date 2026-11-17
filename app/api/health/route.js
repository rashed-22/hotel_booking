import { connection } from "next/server";
import connectDB from "@/lib/db";

// GET /api/health – checks that the app can reach MongoDB Atlas.
export async function GET() {
  // Cache Components is enabled, so tell Next.js this handler must run on
  // every request instead of being prerendered once at build time.
  await connection();

  try {
    await connectDB();
    return Response.json({ status: "ok", db: "connected" });
  } catch (err) {
    // Log the details on the server only; never send a stack trace to the
    // browser (NFR-REL-02).
    console.error("Health check failed:", err.message);
    return Response.json(
      {
        error: {
          code: "DB_UNAVAILABLE",
          message: "Could not connect to the database.",
        },
      },
      { status: 500 }
    );
  }
}
