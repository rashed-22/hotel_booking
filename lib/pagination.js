/*
 * Plain page arithmetic shared by every paged list: the search results
 * (FR-SEARCH-07), the admin booking table and the <Pagination> controls.
 * Pages are numbered from 1.
 */

/**
 * @param {number} total number of items in the whole list
 * @param {number} pageSize items per page
 * @returns {number} number of pages, at least 1 (an empty list still has one, empty, page)
 */
export function pageCount(total, pageSize) {
  return Math.max(1, Math.ceil(total / pageSize));
}

/**
 * One page of a list. A page number past the end (e.g. ?page=9 for 2 pages)
 * gives the last page, and anything below 1 gives the first, so an old link
 * still shows results instead of an empty list.
 * @param {Array} items the whole list
 * @param {number} page 1-based page number
 * @param {number} pageSize items per page
 * @returns {{items: Array, page: number, pageSize: number, total: number}} `page` is the page actually shown
 */
export function paginate(items, page, pageSize) {
  const shownPage = Math.min(Math.max(1, page), pageCount(items.length, pageSize));
  const start = (shownPage - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page: shownPage, pageSize, total: items.length };
}

/**
 * Position of a page in the whole list, for "Showing 11–20 of 35".
 * @param {{page: number, pageSize: number, items: Array}} pageOfItems result of paginate()
 * @returns {{first: number, last: number}} 1-based positions; both 0 for an empty page
 */
export function pageRange({ page, pageSize, items }) {
  if (items.length === 0) return { first: 0, last: 0 };
  const first = (page - 1) * pageSize + 1;
  return { first, last: first + items.length - 1 };
}
