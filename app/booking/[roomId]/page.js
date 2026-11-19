import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import BookingSummary from "@/components/BookingSummary";
import { BookingSteps } from "@/components/BookingDisplay";
import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import NoRoomsIllustration from "@/components/NoRoomsIllustration";
import { BookingSummarySkeleton } from "@/components/Skeleton";
import { requireUserPage } from "@/lib/auth";
import { getBookingQuote } from "@/lib/bookings";
import { bookingUrl, firstValues, hotelUrl, searchUrl } from "@/lib/urls";
import { hasErrors, isObjectId, validateBookingInput } from "@/lib/validators";

export const metadata = { title: "Confirm your booking – BookNSnooze" };

const PROBLEM_TITLES = {
  ROOM_NOT_FOUND: "This room is no longer offered",
  TOO_MANY_GUESTS: "This room is too small",
  ROOM_UNAVAILABLE: "This room is already booked",
};

/**
 * Friendly explanation when the room cannot be booked for this stay, with a
 * way back: the hotel's city search when the hotel is known, else the home page.
 */
function BookingProblem({ title, message, hotel = null, stay = null }) {
  return (
    <EmptyState illustration={<NoRoomsIllustration />} title={title} message={message}>
      <div className="flex flex-wrap justify-center gap-3">
        {hotel && stay ? (
          <>
            <Button href={searchUrl({ city: hotel.city, ...stay })}>Search rooms in {hotel.city}</Button>
            <Button href={hotelUrl(hotel.id, stay)} variant="secondary">
              Other rooms at {hotel.name}
            </Button>
          </>
        ) : (
          <Button href="/">Start a new search</Button>
        )}
      </div>
    </EmptyState>
  );
}

// FR-BOOK-01..03: logged-in users only; the summary is checked and priced on the server.
async function BookingContent({ params, searchParams }) {
  await connection(); // availability changes all the time, so never cache
  const [{ roomId }, query] = await Promise.all([params, searchParams]);
  if (!isObjectId(roomId)) notFound();

  const values = firstValues(query);
  // Guests (or users whose account is gone) log in and come back to this exact
  // URL, dates and guests included (FR-BOOK-01).
  await requireUserPage(bookingUrl(roomId, values));

  const { errors, data: stay } = validateBookingInput({ ...values, roomId });
  if (hasErrors(errors)) {
    return <BookingProblem title="Please check your dates" message={Object.values(errors).join(" ")} />;
  }

  const { quote, problem } = await getBookingQuote(stay);
  if (problem) {
    return (
      <BookingProblem
        title={PROBLEM_TITLES[problem.code]}
        message={problem.message}
        hotel={problem.hotel}
        stay={stay}
      />
    );
  }
  return <BookingSummary quote={quote} />;
}

export default function BookingPage({ params, searchParams }) {
  return (
    <main className="page-container flex-1 py-8 sm:py-10">
      <BookingSteps current={2} />
      <h1 className="mt-4 mb-6 animate-slide-up text-3xl font-extrabold tracking-tight sm:text-4xl">
        Confirm your booking
      </h1>
      <Suspense fallback={<BookingSummarySkeleton />}>
        <BookingContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
