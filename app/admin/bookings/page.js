import { Suspense } from "react";
import { connection } from "next/server";
import BookingsManager from "@/components/BookingsManager";
import { AdminPageSkeleton } from "@/components/Skeleton";
import { requireAdminPage } from "@/lib/auth";
import { getAllHotelsForAdmin } from "@/lib/catalog";

export const metadata = { title: "Bookings – Admin – BookNSnooze" };

// The server only provides the hotel names for the filter dropdown; the
// bookings themselves are loaded by the client from /api/admin/bookings.
async function BookingsData() {
  await connection();
  await requireAdminPage();
  const hotels = (await getAllHotelsForAdmin()).map(({ id, name }) => ({ id, name }));
  return <BookingsManager hotels={hotels} />;
}

export default function AdminBookingsPage() {
  return (
    <main>
      <Suspense fallback={<AdminPageSkeleton />}>
        <BookingsData />
      </Suspense>
    </main>
  );
}
