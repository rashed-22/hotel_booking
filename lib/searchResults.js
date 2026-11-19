/*
 * Plain functions for a list of search results. No database, so the API (on
 * the server) and the /search page (in the browser) filter in exactly the
 * same way (FR-SEARCH-05).
 */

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
 * One page of a list.
 * @param {Array} items the whole list
 * @param {number} page 1-based page number
 * @param {number} pageSize items per page
 * @returns {{items: Array, page: number, pageSize: number, total: number}}
 */
export function paginate(items, page, pageSize) {
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page, pageSize, total: items.length };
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
