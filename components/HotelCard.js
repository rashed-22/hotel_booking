import Link from "next/link";
import Icon from "@/components/Icon";
import Img from "@/components/Img";
import { formatPrice } from "@/lib/format";

// Card for the hotel list (FR-HOTEL-01): main image, name, city, lowest price.
export default function HotelCard({ hotel }) {
  return (
    <Link
      href={`/hotels/${hotel.id}`}
      className="group block overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-line">
        <Img
          src={hotel.images[0]}
          alt={`${hotel.name} in ${hotel.city}`}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="transition-transform duration-500 group-hover:scale-110"
        />
        {/* Gradient keeps the white text readable on any photo. */}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />
        <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-ink backdrop-blur">
          <Icon name="map-pin" className="h-3.5 w-3.5 text-primary" />
          {hotel.city}
        </span>
        <h2 className="absolute inset-x-0 bottom-0 p-4 text-lg leading-snug font-bold text-white">{hotel.name}</h2>
      </div>
      <div className="flex items-center justify-between p-4">
        {hotel.lowestPrice == null ? (
          <span className="text-sm text-muted">No rooms available</span>
        ) : (
          <p className="text-sm text-muted">
            from <span className="text-xl font-extrabold text-ink">EUR {formatPrice(hotel.lowestPrice)}</span> / night
          </p>
        )}
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-primary transition group-hover:bg-primary group-hover:text-white">
          <Icon name="chevron-right" className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
