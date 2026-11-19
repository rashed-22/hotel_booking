"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import NoRoomsIllustration from "@/components/NoRoomsIllustration";
import ResultFilters from "@/components/ResultFilters";
import SearchResultCard from "@/components/SearchResultCard";
import { formatShortDate, pluralize } from "@/lib/format";
import { applyResultFilters, priceBounds } from "@/lib/searchResults";
import { validateResultFilters } from "@/lib/validators";

const FILTER_KEYS = ["minPrice", "maxPrice", "type"];
// Wait until the user stops dragging a slider before updating the URL
// (browsers limit how often the URL may change).
const URL_UPDATE_DELAY_MS = 300;

/**
 * Put the filters into the address bar WITHOUT loading the page again:
 * history.replaceState changes the URL only. Next.js keeps its router in sync,
 * and a refresh then starts with the same filters (FR-SEARCH-05).
 */
function writeFiltersToUrl(filters) {
  const params = new URLSearchParams(window.location.search);
  for (const key of FILTER_KEYS) {
    if (filters[key] === null) params.delete(key);
    else params.set(key, String(filters[key]));
  }
  window.history.replaceState(null, "", `?${params}`);
}

function countByType(results) {
  const counts = {};
  for (const result of results) counts[result.type] = (counts[result.type] ?? 0) + 1;
  return counts;
}

function NoRoomsAvailable() {
  return (
    <EmptyState
      illustration={<NoRoomsIllustration />}
      title="No rooms available for these dates"
      message="Every room in this city is booked or too small for your group. Try other dates or fewer guests."
    >
      <Button href="#search" variant="accent">
        <Icon name="calendar" className="h-5 w-5" />
        Change dates
      </Button>
    </EmptyState>
  );
}

/*
 * The result list of /search with its filter sidebar. The server sends ALL
 * available rooms for the search once; filtering happens here in the browser,
 * so changing a filter is instant and needs no new search (FR-SEARCH-05).
 */
export default function SearchResults({ results, search }) {
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState(() => validateResultFilters(Object.fromEntries(searchParams)).data);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const urlTimer = useRef(null);

  // Do not touch the URL any more once the user has left this page.
  useEffect(() => {
    const timer = urlTimer;
    return () => clearTimeout(timer.current);
  }, []);

  if (results.length === 0) return <NoRoomsAvailable />;

  function changeFilters(changes) {
    const next = { ...filters, ...changes };
    setFilters(next);
    clearTimeout(urlTimer.current);
    urlTimer.current = setTimeout(() => writeFiltersToUrl(next), URL_UPDATE_DELAY_MS);
  }

  const clearFilters = () => changeFilters({ minPrice: null, maxPrice: null, type: null });
  const visible = applyResultFilters(results, filters);
  const activeFilterCount = FILTER_KEYS.filter((key) => filters[key] !== null).length;
  // Bounds come from the whole list, so the sliders do not jump while filtering.
  const bounds = priceBounds(results);
  const stay = { checkIn: search.checkIn, checkOut: search.checkOut, guests: search.guests };

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start">
      <aside aria-label="Filters" className="lg:sticky lg:top-24">
        {/* Phones and tablets: the panel opens and closes with this button. */}
        <button
          type="button"
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          aria-controls="result-filters"
          className="flex w-full items-center justify-between rounded-xl bg-white px-4 py-3 font-semibold shadow-md ring-1 ring-line transition hover:ring-primary lg:hidden"
        >
          <span className="flex items-center gap-2">
            <Icon name="sliders" className="h-5 w-5 text-primary" />
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-white">{activeFilterCount}</span>
            )}
          </span>
          <Icon
            name="chevron-down"
            className={`h-5 w-5 transition-transform duration-300 ${filtersOpen ? "rotate-180" : ""}`}
          />
        </button>

        <div
          id="result-filters"
          className={`${filtersOpen ? "mt-3 block animate-slide-up" : "hidden"} rounded-2xl bg-white p-5 shadow-md ring-1 ring-line lg:mt-0 lg:block lg:animate-none`}
        >
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Icon name="sliders" className="hidden h-5 w-5 text-primary lg:block" />
              Filters
            </h2>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-semibold text-primary hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          <ResultFilters filters={filters} bounds={bounds} typeCounts={countByType(results)} onChange={changeFilters} />
        </div>
      </aside>

      <section aria-labelledby="results-heading">
        <div className="mb-5">
          <h2 id="results-heading" className="text-2xl font-extrabold tracking-tight">
            {visible.length === results.length
              ? `${pluralize(results.length, "room")} available`
              : `Showing ${visible.length} of ${pluralize(results.length, "room")}`}
          </h2>
          <p className="mt-1 text-sm text-muted">
            {formatShortDate(search.checkIn)} – {formatShortDate(search.checkOut)} ·{" "}
            {pluralize(results[0].nights, "night")} · {pluralize(search.guests, "guest")} · all hotels, cheapest first
          </p>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon="sliders"
            title="No rooms match your filters"
            message="Try a wider price range or another room type."
          >
            <Button onClick={clearFilters} variant="secondary">
              Clear filters
            </Button>
          </EmptyState>
        ) : (
          <ul className="space-y-5">
            {visible.map((result, index) => (
              <li key={result.roomId}>
                <SearchResultCard
                  result={result}
                  stay={stay}
                  index={index}
                  isCheapest={result.pricePerNight === visible[0].pricePerNight}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
