import Link from "next/link";
import Button from "@/components/Button";
import Icon from "@/components/Icon";
import Img from "@/components/Img";
import { formatPrice, pluralize, roomTypeLabel } from "@/lib/format";
import { bookingUrl, hotelUrl } from "@/lib/urls";

// Cards slide up one after another; after a few the delay stops growing so a
// long list does not keep the user waiting.
const STAGGER_MS = 70;
const MAX_STAGGERED_CARDS = 8;

/*
 * One room in the search results (FR-SEARCH-04): hotel image and name, room
 * type, capacity, price per night, nights and total. Both links keep the
 * dates and guests in the URL for the hotel page and the booking page.
 */
export default function SearchResultCard({ result, stay, index, isCheapest }) {
  const label = roomTypeLabel(result.type);

  return (
    <article
      style={{ animationDelay: `${Math.min(index, MAX_STAGGERED_CARDS) * STAGGER_MS}ms` }}
      className="group grid animate-slide-up overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:grid-cols-[16rem_minmax(0,1fr)]"
    >
      <Link
        href={hotelUrl(result.hotelId, stay)}
        className="relative block aspect-[16/10] overflow-hidden bg-line sm:aspect-auto sm:min-h-52"
        tabIndex={-1}
        aria-hidden="true"
      >
        <Img
          src={result.hotelImage}
          alt=""
          sizes="(min-width: 640px) 16rem, 100vw"
          className="transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
        {isCheapest && (
          <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-bold text-ink shadow-lg">
            <Icon name="tag" className="h-3.5 w-3.5" />
            Cheapest
          </span>
        )}
      </Link>

      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
            <Icon name="hotel" className="h-4 w-4" />
            {result.hotelName}
          </p>
          <h2 className="mt-1 text-xl font-bold">{label}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <Icon name="users" className="h-4 w-4" />
            Sleeps up to {pluralize(result.capacity, "guest")}
          </p>
          {result.amenities.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Room amenities">
              {result.amenities.slice(0, 3).map((amenity) => (
                <li
                  key={amenity}
                  className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-medium text-primary-dark"
                >
                  {amenity}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex shrink-0 flex-col justify-between gap-3 border-t border-line pt-4 sm:items-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5 sm:text-right">
          <div>
            <p>
              <span className="text-2xl font-extrabold">EUR {formatPrice(result.pricePerNight)}</span>
              <span className="text-sm text-muted"> / night</span>
            </p>
            <p className="text-sm text-muted">
              {pluralize(result.nights, "night")}, total{" "}
              <span className="font-bold text-ink">EUR {formatPrice(result.totalPrice)}</span>
            </p>
          </div>
          <div className="flex gap-2">
            <Button href={hotelUrl(result.hotelId, stay)} variant="secondary" size="sm" className="flex-1 sm:flex-none">
              View hotel
            </Button>
            {/* No prefetch: for guests every visible Book link would be fetched and redirected to /login. */}
            <Button
              href={bookingUrl(result.roomId, stay)}
              prefetch={false}
              size="sm"
              className="flex-1 sm:flex-none"
              aria-label={`Book ${label} at ${result.hotelName}`}
            >
              Book
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
