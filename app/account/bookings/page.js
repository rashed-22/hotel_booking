import { Suspense } from "react";
import { connection } from "next/server";
import MyBookings from "@/components/MyBookings";
import { BookingListSkeleton } from "@/components/Skeleton";
import { requireUserPage } from "@/lib/auth";
import { listUserBookings } from "@/lib/bookings";

export const metadata = { title: "My bookings – BookNSnooze" };

// FR-BOOK-06: only the logged-in user's own bookings, read on the server.
async function BookingsContent() {
  await connection(); // bookings change, so never cache
  const user = await requireUserPage("/account/bookings");
  const { upcoming, past } = await listUserBookings(user.id);
  return <MyBookings upcoming={upcoming} past={past} />;
}

export default function MyBookingsPage() {
  return (
    <main className="page-container flex-1 py-8 sm:py-10">
      <h1 className="animate-slide-up text-3xl font-extrabold tracking-tight sm:text-4xl">My bookings</h1>
      <p className="mt-1 mb-6 text-muted">Your trips in one place. You can cancel until the day before check-in.</p>
      <Suspense fallback={<BookingListSkeleton />}>
        <BookingsContent />
      </Suspense>
    </main>
  );
}
