import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { BookingSteps, CancellationNote, HotelBanner, StayFacts } from "@/components/BookingDisplay";
import Button from "@/components/Button";
import CopyButton from "@/components/CopyButton";
import Icon from "@/components/Icon";
import Skeleton from "@/components/Skeleton";
import StatusBadge from "@/components/StatusBadge";
import SuccessCheck from "@/components/SuccessCheck";
import { requireUserPage } from "@/lib/auth";
import { getUserBookingByReference } from "@/lib/bookings";
import { formatPrice } from "@/lib/format";

export const metadata = { title: "Booking confirmed – BookNSnooze" };

function ReferenceTicket({ reference }) {
  return (
    <div className="mx-auto mt-8 flex max-w-sm animate-slide-up items-center justify-between gap-4 rounded-2xl border-2 border-dashed border-primary/40 bg-primary-soft px-5 py-4 [animation-delay:200ms]">
      <div className="text-left">
        <p className="text-xs font-bold tracking-widest text-primary-dark uppercase">Booking reference</p>
        <p className="font-mono text-2xl font-bold tracking-wider sm:text-3xl">{reference}</p>
      </div>
      <CopyButton text={reference} label={`Copy booking reference ${reference}`} />
    </div>
  );
}

// FR-BOOK-04: the saved booking with its reference. Only its owner can open
// it; anyone else (or an unknown reference) gets the 404 page (FR-BOOK-08).
async function Confirmation({ params }) {
  await connection();
  const { ref } = await params;
  const user = await requireUserPage(`/booking/success/${encodeURIComponent(ref)}`);
  const booking = await getUserBookingByReference(ref, user.id);
  if (!booking) notFound();

  const cancelled = booking.status === "cancelled";
  const firstName = user.name.split(" ")[0];

  return (
    <>
      <div className="text-center">
        {cancelled ? (
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Icon name="x" className="h-10 w-10" />
          </span>
        ) : (
          <SuccessCheck />
        )}
        <h1 className="mt-6 animate-slide-up text-3xl font-extrabold tracking-tight sm:text-4xl">
          {cancelled ? "This booking was cancelled" : "Your booking is confirmed!"}
        </h1>
        <p className="mx-auto mt-2 max-w-md animate-fade-in text-muted">
          {cancelled
            ? "The room is available to other guests again."
            : `Thank you, ${firstName}. Your room at ${booking.hotel.name} is reserved. Show your booking reference at check-in.`}
        </p>
        <ReferenceTicket reference={booking.reference} />
      </div>

      <section
        aria-labelledby="details-heading"
        className="mt-10 animate-slide-up space-y-5 rounded-3xl bg-white p-4 shadow-xl ring-1 ring-line [animation-delay:300ms] sm:p-6"
      >
        <HotelBanner hotel={booking.hotel} roomType={booking.roomType} />
        <div className="flex items-center justify-between gap-3">
          <h2 id="details-heading" className="text-xl font-bold">
            Booking details
          </h2>
          <StatusBadge status={booking.status} />
        </div>
        <StayFacts
          checkIn={booking.checkIn}
          checkOut={booking.checkOut}
          nights={booking.nights}
          guests={booking.guests}
        />
        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4">
          <div>
            <p className="text-sm text-muted">Total (payment simulated)</p>
            <p className="text-3xl font-extrabold tracking-tight">EUR {formatPrice(booking.totalPrice)}</p>
          </div>
          {!cancelled && <CancellationNote checkIn={booking.checkIn} canCancel={booking.canCancel} />}
        </div>
      </section>

      <div className="mt-8 flex flex-col justify-center gap-3 min-[400px]:flex-row">
        <Button href="/account/bookings">
          <Icon name="ticket" className="h-5 w-5" />
          View my bookings
        </Button>
        <Button href="/" variant="secondary">
          Back to home
        </Button>
      </div>
    </>
  );
}

function ConfirmationSkeleton() {
  return (
    <div aria-label="Loading booking" className="space-y-6">
      <Skeleton className="mx-auto h-24 w-24 rounded-full" />
      <Skeleton className="mx-auto h-10 w-2/3" />
      <Skeleton className="mx-auto h-20 w-full max-w-sm" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}

export default function BookingSuccessPage({ params }) {
  return (
    <main className="flex-1 bg-gradient-to-b from-green-50 via-canvas to-canvas">
      <div className="page-container py-8 sm:py-12">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8 flex justify-center">
            <BookingSteps current={3} />
          </div>
          <Suspense fallback={<ConfirmationSkeleton />}>
            <Confirmation params={params} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
