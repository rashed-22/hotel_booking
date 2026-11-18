import { Suspense } from "react";
import { connection } from "next/server";
import Button from "@/components/Button";
import HotelCard from "@/components/HotelCard";
import Icon from "@/components/Icon";
import Img from "@/components/Img";
import Reveal from "@/components/Reveal";
import SearchForm from "@/components/SearchForm";
import Skeleton, { HotelGridSkeleton } from "@/components/Skeleton";
import { getActiveCities, getActiveHotels } from "@/lib/catalog";
import { FEATURED_HOTELS_COUNT, HERO_IMAGE_URL } from "@/lib/constants";

const BENEFITS = [
  {
    icon: "tag",
    title: "Compare prices",
    text: "See rooms from many hotels in one list, cheapest first, for the same city and dates.",
  },
  {
    icon: "zap",
    title: "Book in minutes",
    text: "Pick a room, check the summary and confirm. No payment details needed for the demo.",
  },
  {
    icon: "shield",
    title: "Cancel with ease",
    text: "Plans change. Cancel any upcoming booking until the day before check-in.",
  },
];

// Suggestions in the search bar come from the hotels in the database.
async function SearchBar() {
  await connection(); // the form uses today's date, so it must render per request
  return <SearchForm cities={await getActiveCities()} />;
}

async function FeaturedHotels() {
  await connection();
  const hotels = (await getActiveHotels()).slice(0, FEATURED_HOTELS_COUNT);
  if (hotels.length === 0) return null;

  return (
    <section className="page-container py-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Popular stays</h2>
          <p className="mt-1 text-muted">Hand-picked hotels in Finland&apos;s most loved cities.</p>
        </div>
        <Button href="/hotels" variant="secondary" size="sm">
          View all hotels
          <Icon name="chevron-right" className="h-4 w-4" />
        </Button>
      </div>
      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {hotels.map((hotel, index) => (
          <li key={hotel.id}>
            <Reveal delayMs={index * 120}>
              <HotelCard hotel={hotel} />
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Home() {
  return (
    <main className="flex-1">
      {/* z-10: the date picker popover must open above the sections below. */}
      <section className="relative isolate z-10">
        <div className="absolute inset-0 -z-10 overflow-hidden bg-ink">
          <Img src={HERO_IMAGE_URL} alt="" sizes="100vw" priority />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/75 via-ink/55 to-ink/85" />
        </div>
        <div className="page-container flex min-h-[32rem] flex-col justify-center gap-8 py-16 md:min-h-[38rem]">
          <div className="max-w-3xl animate-slide-up text-white">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-6xl">
              Find your perfect <span className="text-accent">stay</span> in Finland
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">
              Compare room prices from many hotels in one place, then book the best deal.
            </p>
          </div>
          <div className="animate-slide-up [animation-delay:150ms]">
            <Suspense fallback={<Skeleton className="h-40 w-full bg-white/80 lg:h-28" />}>
              <SearchBar />
            </Suspense>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="page-container py-14">
            <HotelGridSkeleton />
          </div>
        }
      >
        <FeaturedHotels />
      </Suspense>

      <section className="bg-white py-14">
        <div className="page-container grid gap-8 md:grid-cols-3">
          {BENEFITS.map((benefit, index) => (
            <Reveal key={benefit.title} delayMs={index * 120}>
              <div className="rounded-2xl p-2">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Icon name={benefit.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-xl font-bold">{benefit.title}</h3>
                <p className="mt-1 text-muted">{benefit.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </main>
  );
}
