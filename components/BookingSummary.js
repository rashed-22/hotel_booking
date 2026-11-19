import ConfirmBookingButton from "@/components/ConfirmBookingButton";
import Icon from "@/components/Icon";
import { CancellationNote, HotelBanner, StayFacts } from "@/components/BookingDisplay";
import { canCancelBooking } from "@/lib/bookingRules";
import { formatPrice, pluralize } from "@/lib/format";
import { searchUrl } from "@/lib/urls";

/*
 * The booking summary (FR-BOOK-02): hotel, room, dates, nights, guests and
 * the total, all worked out on the server by getBookingQuote() (lib/bookings.js).
 * On wide screens the price card sticks to the side while the page scrolls.
 */
export default function BookingSummary({ quote }) {
  const { hotel, room, checkIn, checkOut, nights, guests, totalPrice } = quote;
  const stay = { checkIn, checkOut, guests };

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="animate-slide-up space-y-6" aria-labelledby="stay-heading">
        <HotelBanner hotel={hotel} roomType={room.type} priority />
        <div className="space-y-4 rounded-2xl bg-white p-5 shadow-md ring-1 ring-line sm:p-6">
          <h2 id="stay-heading" className="text-xl font-bold">
            Your stay
          </h2>
          <StayFacts checkIn={checkIn} checkOut={checkOut} nights={nights} guests={guests} />
          <p className="flex items-center gap-1.5 text-sm text-muted">
            <Icon name="users" className="h-4 w-4 shrink-0" />
            This room sleeps up to {pluralize(room.capacity, "guest")}.
          </p>
          <CancellationNote checkIn={checkIn} canCancel={canCancelBooking({ status: "confirmed", checkIn })} />
        </div>
      </section>

      <aside
        aria-labelledby="price-heading"
        style={{ animationDelay: "120ms" }}
        className="animate-slide-up rounded-2xl bg-white p-5 shadow-xl ring-1 ring-line sm:p-6 lg:sticky lg:top-24"
      >
        <h2 id="price-heading" className="text-xl font-bold">
          Price details
        </h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">
              EUR {formatPrice(room.pricePerNight)} × {pluralize(nights, "night")}
            </dt>
            <dd className="font-medium">EUR {formatPrice(totalPrice)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
            <dt className="text-base font-bold">Total</dt>
            <dd className="text-3xl font-extrabold tracking-tight">EUR {formatPrice(totalPrice)}</dd>
          </div>
        </dl>
        <p className="mt-1 text-right text-xs text-muted">Price in EUR, fixed when you confirm.</p>

        <div className="mt-6">
          <ConfirmBookingButton
            roomId={room.id}
            {...stay}
            searchHref={searchUrl({ city: hotel.city, ...stay })}
          />
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm text-primary-dark">
          <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Payment is simulated in this demo.</strong> No card is needed and you will not be charged.
          </span>
        </p>
      </aside>
    </div>
  );
}
