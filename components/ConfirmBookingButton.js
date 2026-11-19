"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@/components/Alert";
import Button from "@/components/Button";
import useHydrated from "@/components/useHydrated";
import { fetchJson } from "@/lib/fetchJson";
import { bookingUrl, withNextParam } from "@/lib/urls";

/*
 * "Confirm booking" (FR-BOOK-03..05). Sends only the room, dates and guests;
 * the server works out the price itself and checks availability again.
 * On success it opens the confirmation page; if the room was taken in the
 * meantime it explains that and offers a link back to the search.
 */
export default function ConfirmBookingButton({ roomId, checkIn, checkOut, guests, searchHref }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  async function confirmBooking() {
    setSubmitting(true);
    setError(null);
    const result = await fetchJson("/api/bookings", { method: "POST", body: { roomId, checkIn, checkOut, guests } });

    if (result.ok) {
      // `submitting` stays true while the confirmation page loads, so the
      // button cannot be clicked a second time.
      router.push(`/booking/success/${result.data.booking.reference}`);
      return;
    }
    if (result.error.code === "UNAUTHORIZED") {
      // The session ran out while the page was open: log in and come back here.
      router.push(withNextParam("/login", bookingUrl(roomId, { checkIn, checkOut, guests })));
      return;
    }
    setSubmitting(false);
    setError(result.error);
  }

  const roomTaken = error?.code === "ROOM_UNAVAILABLE";

  return (
    <div className="space-y-3">
      <Alert message={error?.message} />
      {roomTaken ? (
        <Button href={searchHref} className="w-full">
          Find another room
        </Button>
      ) : (
        <Button
          variant="accent"
          onClick={confirmBooking}
          loading={submitting}
          disabled={!hydrated}
          className="w-full py-3 text-lg"
        >
          {submitting ? "Confirming…" : "Confirm booking"}
        </Button>
      )}
    </div>
  );
}
