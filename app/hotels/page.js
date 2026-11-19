import { Suspense } from "react";
import { connection } from "next/server";
import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import HotelCard from "@/components/HotelCard";
import Reveal from "@/components/Reveal";
import { HotelGridSkeleton } from "@/components/Skeleton";
import { getActiveHotels } from "@/lib/catalog";

export const metadata = { title: "Hotels – BookNSnooze" };

// FR-HOTEL-01: all active hotels with name, city, main image and lowest price.
async function HotelGrid() {
  // The list changes when an admin edits hotels, so build it on every request
  // instead of once at build time (Cache Components).
  await connection();
  const hotels = await getActiveHotels();

  if (hotels.length === 0) {
    return (
      <EmptyState
        icon="hotel"
        title="No hotels yet"
        message="Hotels will appear here as soon as they are added. Please check back soon."
      >
        <Button href="/">Back to home</Button>
      </EmptyState>
    );
  }
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {hotels.map((hotel, index) => (
        <li key={hotel.id}>
          <Reveal delayMs={(index % 3) * 100}>
            <HotelCard hotel={hotel} />
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

export default function HotelsPage() {
  return (
    <main className="page-container flex-1 py-10">
      <h1 className="animate-slide-up text-4xl font-extrabold tracking-tight">Hotels</h1>
      <p className="mt-2 mb-8 animate-slide-up text-muted [animation-delay:100ms]">
        Browse our hotels in Oulu, Helsinki and Tampere.
      </p>
      <Suspense fallback={<HotelGridSkeleton count={6} />}>
        <HotelGrid />
      </Suspense>
    </main>
  );
}
