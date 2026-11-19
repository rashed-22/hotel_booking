"use client";

import { useCallback, useEffect, useState } from "react";
import AdminTable from "@/components/AdminTable";
import BookingFilters, { EMPTY_BOOKING_FILTERS } from "@/components/BookingFilters";
import Button from "@/components/Button";
import ConfirmDialog from "@/components/ConfirmDialog";
import Pagination from "@/components/Pagination";
import { AdminPageSkeleton } from "@/components/Skeleton";
import StatusBadge from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { fetchJson } from "@/lib/fetchJson";
import { formatPrice, roomTypeLabel } from "@/lib/format";

/*
 * /admin/bookings: all bookings with filters (FR-ADMIN-04), pagination and a
 * Cancel button (FR-ADMIN-05). The list is loaded from /api/admin/bookings, so
 * the server does the filtering and paging. Date filters apply to the check-in date.
 */

function fetchBookings({ page, ...filters }) {
  const query = new URLSearchParams({ page: String(page) });
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value);
  return fetchJson(`/api/admin/bookings?${query}`);
}

const FIRST_PAGE_UNFILTERED = { ...EMPTY_BOOKING_FILTERS, page: 1 };

export default function BookingsManager({ hotels }) {
  const toast = useToast();
  const [query, setQuery] = useState(FIRST_PAGE_UNFILTERED); // filters + page that are applied
  const [filtersKey, setFiltersKey] = useState(0); // changing it clears the filter form
  const [reloadCount, setReloadCount] = useState(0); // changing it reloads the same query
  const [result, setResult] = useState(null); // null = loading
  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  // Load whenever the query changes (or after a cancel). State is set in the
  // promise callback, after the fetch; `ignore` drops answers that arrive late.
  useEffect(() => {
    let ignore = false;
    fetchBookings(query).then((response) => {
      if (ignore) return;
      if (response.ok) setResult(response.data);
      else {
        setResult({ bookings: [], page: 1, pageSize: 1, total: 0 });
        toast.error(response.error.message);
      }
    });
    return () => {
      ignore = true;
    };
  }, [query, reloadCount, toast]);

  const changeQuery = useCallback((nextQuery) => {
    setResult(null);
    setQuery(nextQuery);
  }, []);

  async function confirmCancel() {
    setCancelling(true);
    const response = await fetchJson(`/api/admin/bookings/${bookingToCancel.id}/cancel`, { method: "PATCH" });
    setCancelling(false);
    setBookingToCancel(null);

    if (response.ok) toast.success(`Booking ${bookingToCancel.reference} cancelled.`);
    else toast.error(response.error.message);
    // Reload either way: the booking may have changed in the meantime.
    setResult(null);
    setReloadCount((count) => count + 1);
  }

  const columns = [
    {
      key: "reference",
      header: "Reference",
      cardSlot: "title",
      render: (booking) => <span className="font-mono font-semibold whitespace-nowrap">{booking.reference}</span>,
    },
    {
      key: "guest",
      header: "Guest",
      render: (booking) => (
        <>
          <div>{booking.guestName}</div>
          {/* wrap-anywhere: a long email may break, so it cannot widen the table. */}
          <div className="text-xs wrap-anywhere text-muted">{booking.guestEmail}</div>
        </>
      ),
    },
    {
      key: "hotel",
      header: "Hotel / room",
      render: (booking) => (
        <>
          <div>{booking.hotelName}</div>
          <div className="text-xs text-muted">{roomTypeLabel(booking.roomType)}</div>
        </>
      ),
    },
    {
      key: "stay",
      header: "Stay",
      render: (booking) => (
        <>
          {/* Each date stays whole; on a narrow card the line may break after the arrow. */}
          <div>
            <span className="whitespace-nowrap">{booking.checkIn} →</span>{" "}
            <span className="whitespace-nowrap">{booking.checkOut}</span>
          </div>
          <div className="text-xs text-muted">
            {booking.nights} {booking.nights === 1 ? "night" : "nights"}, {booking.guests}{" "}
            {booking.guests === 1 ? "guest" : "guests"}
          </div>
        </>
      ),
    },
    {
      key: "totalPrice",
      header: "Total",
      className: "whitespace-nowrap",
      render: (booking) => `EUR ${formatPrice(booking.totalPrice)}`,
    },
    {
      key: "status",
      header: "Status",
      cardSlot: "status",
      render: (booking) => <StatusBadge status={booking.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      cardSlot: "actions",
      render: (booking) =>
        booking.status === "confirmed" ? (
          <Button size="sm" variant="danger" onClick={() => setBookingToCancel(booking)}>
            Cancel
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Bookings</h1>

      <BookingFilters
        key={filtersKey}
        hotels={hotels}
        onApply={(filters) => changeQuery({ ...filters, page: 1 })}
        onReset={() => {
          setFiltersKey((key) => key + 1);
          changeQuery(FIRST_PAGE_UNFILTERED);
        }}
      />

      {result === null ? (
        <AdminPageSkeleton />
      ) : (
        <>
          <AdminTable
            caption="Bookings"
            columns={columns}
            rows={result.bookings}
            emptyIcon="clipboard"
            emptyTitle="No bookings found"
            emptyMessage="No bookings match these filters. New bookings appear here as soon as guests book."
          />
          <Pagination
            page={result.page}
            pageSize={result.pageSize}
            total={result.total}
            onPageChange={(page) => changeQuery({ ...query, page })}
          />
        </>
      )}

      <ConfirmDialog
        open={bookingToCancel !== null}
        danger
        loading={cancelling}
        title="Cancel this booking?"
        message={
          bookingToCancel &&
          `Booking ${bookingToCancel.reference} for ${bookingToCancel.guestName} will be cancelled and the room becomes available again.`
        }
        confirmLabel="Cancel booking"
        onConfirm={confirmCancel}
        onCancel={() => setBookingToCancel(null)}
      />
    </div>
  );
}
