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
import { nightsBetween } from "@/lib/bookingRules";
import { getHotelWithRooms } from "@/lib/catalog";
import { formatShortDate, pluralize } from "@/lib/format";
import { getRoomAvailability } from "@/lib/search";
import { firstValues, searchUrl } from "@/lib/urls";
import { hasErrors, validateStayInput } from "@/lib/validators";

export const metadata = { title: "Hotel – BookNSnooze" };

/**
 * The stay from the URL (?checkIn&checkOut&guests, set by the search results),
 * or null when there is none or it is not valid; the page then simply shows
 * the hotel without stay prices.
 */
function readStay(query) {
  const { errors, data } = validateStayInput(query);
  return hasErrors(errors) ? null : { ...data, nights: nightsBetween(data.checkIn, data.checkOut) };
}

function StayBanner({ stay, city }) {
  return (
    <div className="mt-6 flex animate-fade-in flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary-soft px-5 py-4 ring-1 ring-primary/20">
      <p className="flex items-center gap-2 font-semibold text-primary-dark">
        <Icon name="calendar" className="h-5 w-5" />
        {formatShortDate(stay.checkIn)} – {formatShortDate(stay.checkOut)} · {pluralize(stay.nights, "night")} ·{" "}
        {pluralize(stay.guests, "guest")}
      </p>
      <Link
        href={searchUrl({ city, ...stay })}
        className="inline-flex min-h-11 items-center text-sm font-semibold text-primary hover:underline"
      >
        Change search
      </Link>
    </div>
  );
}

// FR-HOTEL-02 / FR-HOTEL-03: all saved hotel fields and its active rooms.
async function HotelDetails({ params, searchParams }) {
  await connection(); // fresh data on every request (Cache Components)
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const hotel = await getHotelWithRooms(id);
  if (!hotel) notFound(); // unknown, malformed or deactivated hotel

  const stay = readStay(firstValues(query));
  const availability = stay ? await getRoomAvailability(hotel.rooms, stay) : null;
  const back = stay
    ? { href: searchUrl({ city: hotel.city, ...stay }), label: "Back to results" }
    : { href: "/hotels", label: "All hotels" };

  return (
    <>
      <Link
        href={back.href}
        className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <Icon name="arrow-left" className="h-4 w-4" />
        {back.label}
      </Link>

      <h1 className="mt-3 animate-slide-up text-4xl font-extrabold tracking-tight">{hotel.name}</h1>
      <p className="mt-1 flex items-center gap-1.5 text-muted">
        <Icon name="map-pin" className="h-4 w-4 text-primary" />
        {hotel.address}, {hotel.city}
      </p>
      {stay && <StayBanner stay={stay} city={hotel.city} />}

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
                  <li
                    key={amenity}
                    className="rounded-full bg-primary-soft px-3 py-1 text-sm font-medium text-primary-dark"
                  >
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
        <EmptyState
          icon="bed"
          title="No rooms available"
          message="This hotel has no rooms available right now. Please check back later."
        />
      ) : (
        <ul className="grid gap-6">
          {hotel.rooms.map((room) => (
            <li key={room.id}>
              <Reveal>
                <RoomCard room={room} hotelName={hotel.name} stay={stay} availability={availability?.get(room.id)} />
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

export default function HotelPage({ params, searchParams }) {
  return (
    <main className="page-container flex-1 py-10">
      <Suspense fallback={<DetailsSkeleton />}>
        <HotelDetails params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
