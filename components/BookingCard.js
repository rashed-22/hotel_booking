import Link from "next/link";
import { CancellationNote } from "@/components/BookingDisplay";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import Img from "@/components/Img";
import StatusBadge from "@/components/StatusBadge";
import { todayInHelsinki } from "@/lib/dates";
import { formatPrice, formatShortDate, pluralize, roomTypeLabel } from "@/lib/format";
import { hotelUrl } from "@/lib/urls";

// Cards slide up one after another; the delay stops growing after a few.
const STAGGER_MS = 70;
const MAX_STAGGERED_CARDS = 6;

// The bottom-right corner: Cancel button, or why there is none.
function CardStatus({ booking, isUpcoming, onCancel }) {
  if (booking.status === "cancelled") {
    return (
      <p className="text-sm text-muted">
        {/* cancelledAt is a UTC timestamp; show the day it was in Finland. */}
        Cancelled{booking.cancelledAt ? ` on ${formatShortDate(todayInHelsinki(new Date(booking.cancelledAt)))}` : ""}
      </p>
    );
  }
  if (!isUpcoming) {
    return (
      <p className="flex items-center gap-1.5 text-sm text-muted">
        <Icon name="check" className="h-4 w-4" />
        Completed stay
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <CancellationNote checkIn={booking.checkIn} canCancel={booking.canCancel} />
      {booking.canCancel && (
        <Button size="sm" variant="danger" onClick={() => onCancel(booking)}>
          Cancel booking
        </Button>
      )}
    </div>
  );
}

/**
 * One of the user's own bookings (FR-BOOK-06): hotel photo, hotel and room,
 * dates, nights, guests, total, reference and status.
 * @param {{booking: object, isUpcoming: boolean, index: number, onCancel: (booking: object) => void}} props
 */
export default function BookingCard({ booking, isUpcoming, index, onCancel }) {
  const cancelled = booking.status === "cancelled";
  const { hotel } = booking;

  return (
    <article
      style={{ animationDelay: `${Math.min(index, MAX_STAGGERED_CARDS) * STAGGER_MS}ms` }}
      className="group grid animate-slide-up overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:grid-cols-[14rem_minmax(0,1fr)]"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-line sm:aspect-auto sm:min-h-48">
        <Img
          src={hotel.image}
          alt=""
          sizes="(min-width: 640px) 14rem, 100vw"
          className={`transition-transform duration-500 group-hover:scale-110 ${cancelled ? "grayscale" : ""}`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
        <StatusBadge status={booking.status} className="absolute top-3 left-3 shadow-md" />
      </div>

      <div className={`flex flex-col gap-4 p-5 ${cancelled ? "opacity-75" : ""}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-primary">{roomTypeLabel(booking.roomType)}</p>
            <h2 className="text-xl font-bold">
              {hotel.id ? (
                <Link href={hotelUrl(hotel.id)} className="transition hover:text-primary">
                  {hotel.name}
                </Link>
              ) : (
                hotel.name
              )}
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
              <Icon name="map-pin" className="h-4 w-4" />
              {hotel.city}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs text-muted">Total</p>
            <p className={`text-xl font-extrabold ${cancelled ? "line-through" : ""}`}>EUR {formatPrice(booking.totalPrice)}</p>
          </div>
        </div>

        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm" aria-label="Stay">
          <li className="flex items-center gap-1.5">
            <Icon name="calendar" className="h-4 w-4 text-primary" />
            {formatShortDate(booking.checkIn)} → {formatShortDate(booking.checkOut)}
          </li>
          <li className="flex items-center gap-1.5">
            <Icon name="moon" className="h-4 w-4 text-primary" />
            {pluralize(booking.nights, "night")}
          </li>
          <li className="flex items-center gap-1.5">
            <Icon name="users" className="h-4 w-4 text-primary" />
            {pluralize(booking.guests, "guest")}
          </li>
        </ul>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="flex items-center gap-1.5 text-sm">
            <Icon name="ticket" className="h-4 w-4 text-muted" />
            <span className="sr-only">Booking reference</span>
            <span className="font-mono font-semibold tracking-wide">{booking.reference}</span>
          </p>
          <CardStatus booking={booking} isUpcoming={isUpcoming} onCancel={onCancel} />
        </div>
      </div>
    </article>
  );
}
