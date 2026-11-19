import Icon from "@/components/Icon";
import Img from "@/components/Img";
import { lastCancellationDate } from "@/lib/bookingRules";
import { formatShortDate, pluralize, roomTypeLabel } from "@/lib/format";

/*
 * Small display pieces shared by the booking summary, the confirmation page
 * and the "My bookings" cards, so a stay always looks the same everywhere.
 */

/**
 * Hotel photo with the hotel name, city and room type on a dark gradient.
 * @param {{hotel: {name: string, city: string, image: string|null}, roomType: string, priority?: boolean}} props
 */
export function HotelBanner({ hotel, roomType, priority = false }) {
  return (
    <div className="group relative aspect-[16/9] overflow-hidden rounded-2xl bg-line shadow-lg sm:aspect-[21/9]">
      <Img
        src={hotel.image}
        alt={`${hotel.name} in ${hotel.city}`}
        sizes="(min-width: 1024px) 640px, 100vw"
        priority={priority}
        className="transition-transform duration-700 group-hover:scale-105"
      />
      {/* The gradient keeps the white text readable on any photo. */}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
          <Icon name="bed" className="h-3.5 w-3.5" />
          {roomTypeLabel(roomType)}
        </span>
        <p className="mt-2 text-2xl leading-tight font-extrabold sm:text-3xl">{hotel.name}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-white/85">
          <Icon name="map-pin" className="h-4 w-4" />
          {hotel.address ? `${hotel.address}, ${hotel.city}` : hotel.city}
        </p>
      </div>
    </div>
  );
}

function Fact({ icon, label, value }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-canvas p-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
        <Icon name={icon} className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="font-semibold">{value}</p>
      </div>
    </li>
  );
}

/**
 * Check-in, check-out, nights and guests as four tiles (FR-BOOK-02).
 * @param {{checkIn: string, checkOut: string, nights: number, guests: number}} props
 */
export function StayFacts({ checkIn, checkOut, nights, guests }) {
  return (
    <ul className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2">
      <Fact icon="calendar" label="Check-in" value={formatShortDate(checkIn)} />
      <Fact icon="calendar" label="Check-out" value={formatShortDate(checkOut)} />
      <Fact icon="moon" label="Length of stay" value={pluralize(nights, "night")} />
      <Fact icon="users" label="Guests" value={pluralize(guests, "guest")} />
    </ul>
  );
}

/**
 * The cancellation rule for a confirmed, upcoming stay (FR-BOOK-07).
 * @param {{checkIn: string, canCancel: boolean}} props
 */
export function CancellationNote({ checkIn, canCancel }) {
  if (canCancel) {
    return (
      <p className="flex items-center gap-1.5 text-sm font-medium text-green-700">
        <Icon name="check" className="h-4 w-4 shrink-0" />
        Free cancellation until {formatShortDate(lastCancellationDate(checkIn))}
      </p>
    );
  }
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted">
      <Icon name="clock" className="h-4 w-4 shrink-0" />
      Cancellation is only possible until the day before check-in.
    </p>
  );
}

const STEPS = ["Choose a room", "Confirm", "Done"];

/**
 * "1 Choose a room - 2 Confirm - 3 Done" progress line.
 * @param {{current: 2|3}} props the step the user is on (1-based)
 */
export function BookingSteps({ current }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold" aria-label="Booking progress">
      {STEPS.map((label, index) => {
        const step = index + 1;
        // Reaching the last step ("Done") means it is complete, not in progress.
        const done = step < current || (step === current && step === STEPS.length);
        const inProgress = step === current && !done;
        const circleStyle = done
          ? "bg-primary text-white"
          : inProgress
            ? "bg-accent text-ink ring-4 ring-accent/25"
            : "bg-line text-muted";
        return (
          <li key={label} className="flex items-center gap-2" aria-current={step === current ? "step" : undefined}>
            {index > 0 && (
              <span aria-hidden="true" className={`h-px w-6 sm:w-10 ${step <= current ? "bg-primary" : "bg-line"}`} />
            )}
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${circleStyle}`}>
              {done ? <Icon name="check" className="h-3.5 w-3.5" /> : step}
            </span>
            <span className={step <= current ? "text-ink" : "text-muted"}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
