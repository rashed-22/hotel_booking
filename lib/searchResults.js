/*
 * Plain functions for a list of search results. No database, so the API (on
 * the server) and the /search page (in the browser) filter, sort and page in
 * exactly the same way (FR-SEARCH-05..07).
 */
import { DEFAULT_SEARCH_SORT, SEARCH_PAGE_SIZE } from "@/lib/constants";
import { paginate } from "@/lib/pagination";

// +1 = cheapest first, -1 = most expensive first (one entry per SEARCH_SORTS value).
const PRICE_DIRECTIONS = { "price-asc": 1, "price-desc": -1 };

/**
 * Keep the results that match the price range and room type. A null filter
 * means "no limit". Prices are per night; the order of the list is kept.
 * @param {object[]} results search results with pricePerNight and type
 * @param {{minPrice?: number|null, maxPrice?: number|null, type?: string|null}} filters
 * @returns {object[]} the matching results
 */
export function applyResultFilters(results, { minPrice = null, maxPrice = null, type = null } = {}) {
  return results.filter(
    (result) =>
      (minPrice === null || result.pricePerNight >= minPrice) &&
      (maxPrice === null || result.pricePerNight <= maxPrice) &&
      (type === null || result.type === type),
  );
}

/**
 * Order the results by price per night (FR-SEARCH-06). Returns a new array.
 * Array sort is stable, so rooms with the same price keep the order the
 * server gave them and never swap places between two renders.
 * @param {object[]} results search results with pricePerNight
 * @param {string} [sort] one of SEARCH_SORTS; an unknown value uses the default
 * @returns {object[]} a sorted copy
 */
export function sortResults(results, sort = DEFAULT_SEARCH_SORT) {
  const direction = PRICE_DIRECTIONS[sort] ?? PRICE_DIRECTIONS[DEFAULT_SEARCH_SORT];
  return [...results].sort((first, second) => direction * (first.pricePerNight - second.pricePerNight));
}

/**
 * @param {object[]} results
 * @returns {number|null} the lowest price per night, or null for an empty list
 */
export function lowestPricePerNight(results) {
  return results.length === 0 ? null : Math.min(...results.map((result) => result.pricePerNight));
}

/**
 * The page of results to show, always in this order (FR-SEARCH-05..07):
 *   1. filter by price and room type,
 *   2. sort the matching rooms,
 *   3. cut out one page.
 * Filtering before paging means page 2 holds the 11th–20th MATCHING room,
 * not whatever was left of the 11th–20th room after filtering.
 * @param {object[]} results all available rooms for the search
 * @param {{minPrice?: number|null, maxPrice?: number|null, type?: string|null, sort?: string, page?: number}} options
 *   validated options (see validateResultOptions)
 * @param {number} [pageSize]
 * @returns {{items: object[], page: number, pageSize: number, total: number, lowestPrice: number|null}}
 *   `total` counts the matching rooms; `lowestPrice` is the cheapest of them, on any page
 */
export function buildResultPage(results, { sort, page = 1, ...filters }, pageSize = SEARCH_PAGE_SIZE) {
  const matching = applyResultFilters(results, filters);
  return {
    ...paginate(sortResults(matching, sort), page, pageSize),
    lowestPrice: lowestPricePerNight(matching),
  };
}

/**
 * Price slider bounds: lowest and highest price per night in a list, rounded
 * out to whole euros (a slider moving in 1-euro steps from 49.99 would never
 * reach a top price of 250 exactly).
 * @param {object[]} results
 * @returns {{min: number, max: number}} both 0 for an empty list
 */
export function priceBounds(results) {
  if (results.length === 0) return { min: 0, max: 0 };
  const prices = results.map((result) => result.pricePerNight);
  return { min: Math.floor(Math.min(...prices)), max: Math.ceil(Math.max(...prices)) };
}
