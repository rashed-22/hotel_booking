import Icon from "@/components/Icon";
import ImageGallery from "@/components/ImageGallery";
import { formatPrice, roomTypeLabel } from "@/lib/format";

// One room on the hotel page (FR-HOTEL-03): type, capacity, price, images, amenities.
// The "Book" button is added in Phase 5 (FR-BOOK-01).
export default function RoomCard({ room, hotelName }) {
  const label = roomTypeLabel(room.type);

  return (
    <article className="grid grid-cols-1 gap-5 rounded-2xl bg-white p-4 shadow-md ring-1 ring-line transition duration-300 hover:shadow-xl sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:p-5">
      <ImageGallery images={room.images} alt={`${label} at ${hotelName}`} compact />

      <div className="flex flex-col">
        <h3 className="text-xl font-bold">{label}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <Icon name="users" className="h-4 w-4" />
          Sleeps up to {room.capacity} {room.capacity === 1 ? "guest" : "guests"}
        </p>

        {room.amenities.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Room amenities">
            {room.amenities.map((amenity) => (
              <li key={amenity} className="rounded-full bg-primary-soft px-3 py-1 text-xs font-medium text-primary-dark">
                {amenity}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-auto pt-5">
          <span className="text-3xl font-extrabold">EUR {formatPrice(room.pricePerNight)}</span>
          <span className="text-sm text-muted"> / night</span>
        </p>
      </div>
    </article>
  );
}
