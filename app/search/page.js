import { Suspense } from "react";
import { connection } from "next/server";
import EmptyState from "@/components/EmptyState";
import SearchForm from "@/components/SearchForm";
import SearchResults from "@/components/SearchResults";
import Skeleton, { SearchResultsSkeleton } from "@/components/Skeleton";
import { getActiveCities } from "@/lib/catalog";
import { searchAvailableRooms } from "@/lib/search";
import { firstValues, searchUrl } from "@/lib/urls";
import { hasErrors, validateSearchInput } from "@/lib/validators";

export const metadata = { title: "Search rooms – BookNSnooze" };

// The search part of the URL (filters are left out: they never trigger a new search).
async function readSearch(searchParams) {
  return validateSearchInput(firstValues(await searchParams));
}

// Search bar prefilled with the current search, so the user can change it.
async function SearchBar({ searchParams }) {
  await connection();
  const [{ data }, cities] = await Promise.all([readSearch(searchParams), getActiveCities()]);
  const title = data.city ? `Stays in ${data.city}` : "Find a room";
  return (
    <>
      <h1 className="mb-5 animate-slide-up text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h1>
      {/* key: a new search in the URL starts the form fresh with those values */}
      <SearchForm key={searchUrl(data)} cities={cities} initialValues={data} />
    </>
  );
}

// FR-SEARCH-01..05: one list of available rooms from every hotel, cheapest first.
async function Results({ searchParams }) {
  await connection(); // availability changes all the time, so never cache
  const { errors, data } = await readSearch(searchParams);

  if (hasErrors(errors)) {
    const nothingEntered = !data.city && !data.checkIn && !data.checkOut;
    return (
      <EmptyState
        icon="search"
        title={nothingEntered ? "Where would you like to stay?" : "Please check your search"}
        message={
          nothingEntered
            ? "Choose a city, your dates and the number of guests above to compare rooms from every hotel."
            : Object.values(errors).join(" ")
        }
      />
    );
  }

  const results = await searchAvailableRooms(data);
  // key: a new search replaces the list (and its filter state) completely.
  return <SearchResults key={searchUrl(data)} results={results} search={data} />;
}

export default function SearchPage({ searchParams }) {
  return (
    <main className="flex-1">
      {/* id="search": the "Change dates" button scrolls back up to here. */}
      <section id="search" className="relative z-20 scroll-mt-16 bg-gradient-to-br from-ink via-ink to-primary-dark">
        <div className="page-container py-8 sm:py-10">
          <Suspense
            fallback={
              <>
                <Skeleton className="mb-5 h-10 w-64 bg-white/20" />
                <Skeleton className="h-40 w-full bg-white/80 lg:h-24" />
              </>
            }
          >
            <SearchBar searchParams={searchParams} />
          </Suspense>
        </div>
      </section>

      <div className="page-container py-8">
        <Suspense fallback={<SearchResultsSkeleton />}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
