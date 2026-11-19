import Button from "@/components/Button";
import Icon from "@/components/Icon";
import ImageGallery from "@/components/ImageGallery";
import { calculateTotalPrice } from "@/lib/bookingRules";
import { formatPrice, pluralize, roomTypeLabel } from "@/lib/format";
import { bookingUrl } from "@/lib/urls";

const UNAVAILABLE_TEXT = {
  "too-small": (room) => `Sleeps only up to ${pluralize(room.capacity, "guest")}`,
  booked: () => "Booked for your dates",
};

// Price for the chosen stay and the Book button, or why the room cannot be booked.
function StayPrice({ room, stay, availability }) {
  if (availability !== "available") {
    return (
      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-sm font-semibold text-red-700">
        <Icon name="x" className="h-4 w-4" />
        {UNAVAILABLE_TEXT[availability](room)}
      </p>
    );
  }
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-muted">
        {pluralize(stay.nights, "night")}, total{" "}
        <span className="text-lg font-bold text-ink">
          EUR {formatPrice(calculateTotalPrice(room.pricePerNight, stay.nights))}
        </span>
      </p>
      <Button href={bookingUrl(room.id, stay)} prefetch={false} variant="accent">
        Book this room
      </Button>
    </div>
  );
}

/*
 * One room on the hotel page (FR-HOTEL-03): type, capacity, price, images,
 * amenities. When the page was opened with a stay (from the search results),
 * it also shows the total for that stay and the Book button.
 */
export default function RoomCard({ room, hotelName, stay = null, availability = null }) {
  const label = roomTypeLabel(room.type);

  return (
    <article className="grid grid-cols-1 gap-5 rounded-2xl bg-white p-4 shadow-md ring-1 ring-line transition duration-300 hover:shadow-xl sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:p-5">
      <ImageGallery images={room.images} alt={`${label} at ${hotelName}`} compact />

      <div className="flex flex-col">
        <h3 className="text-xl font-bold">{label}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <Icon name="users" className="h-4 w-4" />
          Sleeps up to {pluralize(room.capacity, "guest")}
        </p>

        {room.amenities.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Room amenities">
            {room.amenities.map((amenity) => (
              <li
                key={amenity}
                className="rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary-dark"
              >
                {amenity}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto pt-5">
          <p>
            <span className="text-3xl font-extrabold">EUR {formatPrice(room.pricePerNight)}</span>
            <span className="text-sm text-muted"> / night</span>
          </p>
          {stay && <StayPrice room={room} stay={stay} availability={availability} />}
        </div>
      </div>
    </article>
  );
}
