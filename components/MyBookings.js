"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import BookingCard from "@/components/BookingCard";
import Button from "@/components/Button";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import { useToast } from "@/components/Toast";
import { fetchJson } from "@/lib/fetchJson";
import { formatShortDate } from "@/lib/format";

/*
 * /account/bookings (FR-BOOK-06, FR-BOOK-07): Upcoming / Past tabs and a
 * Cancel button that asks for confirmation in the animated dialog.
 * The lists come from the server; after a cancel the changed booking is
 * updated in place, so the card turns "Cancelled" without a reload.
 */

const TABS = [
  {
    id: "upcoming",
    label: "Upcoming",
    empty: {
      icon: "calendar",
      title: "No upcoming trips",
      message: "When you book a room it shows up here. Ready to plan your next stay?",
    },
  },
  {
    id: "past",
    label: "Past",
    empty: { icon: "clock", title: "No past stays yet", message: "Bookings move here after the check-out date." },
  },
];

// Accessible tabs (WAI-ARIA tabs pattern): arrow keys move between tabs and
// the highlighted pill slides under the selected one.
function Tabs({ activeIndex, counts, onSelect }) {
  const tabRefs = useRef([]);

  function handleKeyDown(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const nextIndex = (activeIndex + step + TABS.length) % TABS.length;
    onSelect(nextIndex);
    tabRefs.current[nextIndex].focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Bookings"
      onKeyDown={handleKeyDown}
      className="relative grid w-full max-w-xs grid-cols-2 rounded-2xl bg-white p-1 shadow-sm ring-1 ring-line"
    >
      <span
        aria-hidden="true"
        style={{ transform: `translateX(${activeIndex * 100}%)` }}
        className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-xl bg-primary shadow-md transition-transform duration-300 ease-out"
      />
      {TABS.map((tab, index) => {
        const selected = index === activeIndex;
        return (
          <button
            key={tab.id}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            onClick={() => onSelect(index)}
            className={`relative z-10 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
              selected ? "text-white" : "text-muted hover:text-ink"
            }`}
          >
            {tab.label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${selected ? "bg-white/20 text-white" : "bg-canvas text-muted"}`}
            >
              {counts[tab.id]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function MyBookings({ upcoming, past }) {
  const router = useRouter();
  const toast = useToast();
  const [activeIndex, setActiveIndex] = useState(0);
  const [cancelledUpdates, setCancelledUpdates] = useState({}); // booking id -> fields from the cancel API
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const lists = {
    upcoming: upcoming.map((booking) => ({ ...booking, ...cancelledUpdates[booking.id] })),
    past,
  };
  const activeTab = TABS[activeIndex];
  const bookings = lists[activeTab.id];

  async function confirmCancel() {
    const { id, reference } = bookingToCancel;
    setCancelling(true);
    const result = await fetchJson(`/api/bookings/${id}/cancel`, { method: "PATCH" });
    setCancelling(false);
    setBookingToCancel(null);

    if (result.ok) {
      setCancelledUpdates((updates) => ({ ...updates, [id]: result.data.booking }));
      toast.success(`Booking ${reference} is cancelled. The room is free again for those dates.`);
    } else {
      toast.error(result.error.message);
      router.refresh(); // the booking may have changed elsewhere: show its real state
    }
  }

  return (
    <>
      <Tabs
        activeIndex={activeIndex}
        counts={{ upcoming: upcoming.length, past: past.length }}
        onSelect={setActiveIndex}
      />

      {/* key: switching tabs replays the fade-in. */}
      <div
        key={activeTab.id}
        role="tabpanel"
        id={`panel-${activeTab.id}`}
        aria-labelledby={`tab-${activeTab.id}`}
        className="mt-6"
      >
        {bookings.length === 0 ? (
          <EmptyState icon={activeTab.empty.icon} title={activeTab.empty.title} message={activeTab.empty.message}>
            <Button href="/">Find a room</Button>
          </EmptyState>
        ) : (
          <ul className="space-y-5">
            {bookings.map((booking, index) => (
              <li key={booking.id}>
                <BookingCard
                  booking={booking}
                  isUpcoming={activeTab.id === "upcoming"}
                  index={index}
                  onCancel={setBookingToCancel}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={bookingToCancel !== null}
        danger
        loading={cancelling}
        title="Cancel this booking?"
        message={
          bookingToCancel &&
          `Your stay at ${bookingToCancel.hotel.name} from ${formatShortDate(bookingToCancel.checkIn)} to ${formatShortDate(
            bookingToCancel.checkOut,
          )} (${bookingToCancel.reference}) will be cancelled. This cannot be undone.`
        }
        confirmLabel="Yes, cancel booking"
        onConfirm={confirmCancel}
        onCancel={() => setBookingToCancel(null)}
      />
    </>
  );
}
