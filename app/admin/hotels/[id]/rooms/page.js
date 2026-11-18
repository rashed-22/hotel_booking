import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import RoomsManager from "@/components/RoomsManager";
import { AdminPageSkeleton } from "@/components/Skeleton";
import { requireAdminPage } from "@/lib/auth";
import { getHotelWithAllRooms } from "@/lib/catalog";

export const metadata = { title: "Rooms – Admin – BookNSnooze" };

async function RoomsData({ params }) {
  await connection();
  await requireAdminPage();
  const { id } = await params;
  const hotel = await getHotelWithAllRooms(id);
  if (!hotel) notFound();
  return <RoomsManager hotel={hotel} />;
}

export default function AdminRoomsPage({ params }) {
  return (
    <main>
      <Suspense fallback={<AdminPageSkeleton />}>
        <RoomsData params={params} />
      </Suspense>
    </main>
  );
}
