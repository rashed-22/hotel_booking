import { Suspense } from "react";
import { connection } from "next/server";
import HotelsManager from "@/components/HotelsManager";
import { AdminPageSkeleton } from "@/components/Skeleton";
import { requireAdminPage } from "@/lib/auth";
import { getAllHotelsForAdmin } from "@/lib/catalog";

export const metadata = { title: "Hotels – Admin – BookNSnooze" };

async function HotelsData() {
  await connection();
  await requireAdminPage();
  return <HotelsManager hotels={await getAllHotelsForAdmin()} />;
}

export default function AdminHotelsPage() {
  return (
    <main>
      <Suspense fallback={<AdminPageSkeleton />}>
        <HotelsData />
      </Suspense>
    </main>
  );
}
