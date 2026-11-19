"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Icon from "@/components/Icon";
import NoRoomsIllustration from "@/components/NoRoomsIllustration";
import Pagination from "@/components/Pagination";
import ResultFilters from "@/components/ResultFilters";
import SearchResultCard from "@/components/SearchResultCard";
import SortSelect from "@/components/SortSelect";
import { DEFAULT_SEARCH_SORT } from "@/lib/constants";
import { formatShortDate, pluralize } from "@/lib/format";
import { pageRange } from "@/lib/pagination";
import { buildResultPage, priceBounds } from "@/lib/searchResults";
import { validateResultOptions } from "@/lib/validators";

const FILTER_KEYS = ["minPrice", "maxPrice", "type"];
// How the list is shown when the URL says nothing. Values equal to these are
// left out of the URL, so a plain search keeps a short, clean link.
const DEFAULT_VIEW = { minPrice: null, maxPrice: null, type: null, sort: DEFAULT_SEARCH_SORT, page: 1 };
// Wait until the user stops dragging a slider before updating the URL
// (browsers limit how often the URL may change).
const URL_UPDATE_DELAY_MS = 300;

/**
 * Put the filters, order and page into the address bar WITHOUT loading the
 * page again: history.replaceState changes the URL only. Next.js keeps its
 * router in sync, and a refresh then shows the same list (FR-SEARCH-05..07).
 */
function writeViewToUrl(view) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, defaultValue] of Object.entries(DEFAULT_VIEW)) {
    if (view[key] === defaultValue) params.delete(key);
    else params.set(key, String(view[key]));
  }
  window.history.replaceState(null, "", `?${params}`);
}

function countByType(results) {
  const counts = {};
  for (const result of results) counts[result.type] = (counts[result.type] ?? 0) + 1;
  return counts;
}

// Bring the top of the list back into view after a page change. Smooth
// scrolling is skipped for users who asked their system for less motion.
function scrollToTop(element) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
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
 * The result list of /search with its filter sidebar, sort menu and page
 * controls. The server sends ALL available rooms for the search once; the
 * browser then filters, sorts and pages them with the same buildResultPage()
 * as the API, so every change is instant and needs no new search
 * (FR-SEARCH-05..07).
 */
export default function SearchResults({ results, search }) {
  const searchParams = useSearchParams();
  // The URL is read once: from then on this state leads and the URL follows.
  const [view, setView] = useState(() => validateResultOptions(Object.fromEntries(searchParams)).data);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const urlTimer = useRef(null);
  const listTopRef = useRef(null);

  // Do not touch the URL any more once the user has left this page.
  useEffect(() => {
    const timer = urlTimer;
    return () => clearTimeout(timer.current);
  }, []);

  if (results.length === 0) return <NoRoomsAvailable />;

  function changeView(changes) {
    const next = { ...view, ...changes };
    setView(next);
    clearTimeout(urlTimer.current);
    urlTimer.current = setTimeout(() => writeViewToUrl(next), URL_UPDATE_DELAY_MS);
  }

  // A new filter or order starts again at page 1: the old page number would
  // point somewhere random in the new list.
  const changeFilters = (changes) => changeView({ ...changes, page: 1 });
  const changeSort = (sort) => changeView({ sort, page: 1 });
  const clearFilters = () => changeFilters({ minPrice: null, maxPrice: null, type: null });
  function changePage(page) {
    changeView({ page });
    scrollToTop(listTopRef.current);
  }

  const resultPage = buildResultPage(results, view);
  const { first, last } = pageRange(resultPage);
  const activeFilterCount = FILTER_KEYS.filter((key) => view[key] !== null).length;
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
          <ResultFilters filters={view} bounds={bounds} typeCounts={countByType(results)} onChange={changeFilters} />
        </div>
      </aside>

      {/* scroll-mt: room for the sticky navbar when a page change scrolls up to here. */}
      <section ref={listTopRef} aria-labelledby="results-heading" className="scroll-mt-24">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="results-heading" className="text-2xl font-extrabold tracking-tight">
              {resultPage.total === results.length
                ? `${pluralize(results.length, "room")} available`
                : `Showing ${resultPage.total} of ${pluralize(results.length, "room")}`}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {formatShortDate(search.checkIn)} – {formatShortDate(search.checkOut)} ·{" "}
              {pluralize(results[0].nights, "night")} · {pluralize(search.guests, "guest")} · all hotels
            </p>
          </div>
          <SortSelect value={view.sort} onChange={changeSort} />
        </div>

        {resultPage.total === 0 ? (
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
          <>
            {/* The key restarts the card animation when the order or the page changes. */}
            <ul key={`${view.sort}-${resultPage.page}`} className="space-y-5">
              {resultPage.items.map((result, index) => (
                <li key={result.roomId}>
                  <SearchResultCard
                    result={result}
                    stay={stay}
                    index={index}
                    isCheapest={result.pricePerNight === resultPage.lowestPrice}
                  />
                </li>
              ))}
            </ul>
            {resultPage.total > resultPage.pageSize && (
              <div className="mt-8 space-y-3">
                <p className="text-center text-sm text-muted">
                  Showing rooms {first}–{last} of {resultPage.total}
                </p>
                <Pagination
                  page={resultPage.page}
                  pageSize={resultPage.pageSize}
                  total={resultPage.total}
                  onPageChange={changePage}
                />
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
