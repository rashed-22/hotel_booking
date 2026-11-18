import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import ImageGallery from "@/components/ImageGallery";
import Reveal from "@/components/Reveal";
import RoomCard from "@/components/RoomCard";
import Skeleton from "@/components/Skeleton";
import { getHotelWithRooms } from "@/lib/catalog";

export const metadata = { title: "Hotel – BookNSnooze" };

// FR-HOTEL-02 / FR-HOTEL-03: all saved hotel fields and its active rooms.
async function HotelDetails({ params }) {
  await connection(); // fresh data on every request (Cache Components)
  const { id } = await params;
  const hotel = await getHotelWithRooms(id);
  if (!hotel) notFound(); // unknown, malformed or deactivated hotel

  return (
    <>
      <Link href="/hotels" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
        <Icon name="arrow-left" className="h-4 w-4" />
        All hotels
      </Link>

      <h1 className="mt-3 animate-slide-up text-4xl font-extrabold tracking-tight">{hotel.name}</h1>
      <p className="mt-1 flex items-center gap-1.5 text-muted">
        <Icon name="map-pin" className="h-4 w-4 text-primary" />
        {hotel.address}, {hotel.city}
      </p>

      {/* grid-cols-1 (= minmax(0, 1fr)) on phones: without an explicit column the
          grid grows to the width of the gallery's thumbnail strip and the cards
          stick out past the page padding. */}
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ImageGallery images={hotel.images} alt={`${hotel.name} in ${hotel.city}`} />

        <div className="rounded-2xl bg-white p-6 shadow-md ring-1 ring-line">
          <h2 className="text-xl font-bold">About this hotel</h2>
          {/* whitespace-pre-line keeps line breaks the admin typed; break-words wraps a
              long URL. React escapes the text (no XSS). */}
          <p className="mt-2 break-words whitespace-pre-line text-muted">{hotel.description}</p>

          {hotel.amenities.length > 0 && (
            <>
              <h2 className="mt-6 text-xl font-bold">Amenities</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {hotel.amenities.map((amenity) => (
                  <li key={amenity} className="rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-primary-dark">
                    {amenity}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <h2 className="mt-12 mb-5 text-3xl font-extrabold tracking-tight">Rooms</h2>
      {hotel.rooms.length === 0 ? (
        <EmptyState icon="bed" title="No rooms available" message="This hotel has no rooms available right now. Please check back later." />
      ) : (
        <ul className="grid gap-6">
          {hotel.rooms.map((room) => (
            <li key={room.id}>
              <Reveal>
                <RoomCard room={room} hotelName={hotel.name} />
              </Reveal>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function DetailsSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading hotel">
      <Skeleton className="h-10 w-1/2" />
      <Skeleton className="aspect-[16/9] w-full" />
    </div>
  );
}

export default function HotelPage({ params }) {
  return (
    <main className="page-container flex-1 py-10">
      <Suspense fallback={<DetailsSkeleton />}>
        <HotelDetails params={params} />
      </Suspense>
    </main>
  );
}
