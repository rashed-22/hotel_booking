import { describe, expect, it } from "vitest";
import { buildResultPage, lowestPricePerNight, sortResults } from "@/lib/searchResults";

// Minimal search results: only the fields the list functions read.
function room(roomId, pricePerNight, type = "double") {
  return { roomId, pricePerNight, type };
}

// The server sends results cheapest first, with ties in a fixed order.
const RESULTS = [room("a", 50, "single"), room("b", 80), room("c", 80, "family"), room("d", 120, "suite")];
const ids = (results) => results.map((result) => result.roomId);

describe("sortResults (FR-SEARCH-06)", () => {
  it("sorts cheapest first for price-asc", () => {
    expect(ids(sortResults([RESULTS[3], RESULTS[0], RESULTS[2], RESULTS[1]], "price-asc"))).toEqual([
      "a",
      "c",
      "b",
      "d",
    ]);
  });

  it("sorts most expensive first for price-desc", () => {
    expect(ids(sortResults(RESULTS, "price-desc"))).toEqual(["d", "b", "c", "a"]);
  });

  it("keeps the original order of rooms with the same price (stable sort)", () => {
    const sorted = sortResults(RESULTS, "price-desc");
    expect(ids(sorted).indexOf("b")).toBeLessThan(ids(sorted).indexOf("c"));
  });

  it("uses cheapest first for a missing or unknown sort", () => {
    expect(ids(sortResults(RESULTS))).toEqual(["a", "b", "c", "d"]);
    expect(ids(sortResults(RESULTS, "rating"))).toEqual(["a", "b", "c", "d"]);
  });

  it("does not change the list it was given", () => {
    const original = [...RESULTS];
    sortResults(RESULTS, "price-desc");
    expect(RESULTS).toEqual(original);
  });
});

describe("lowestPricePerNight", () => {
  it("returns the cheapest price, or null for an empty list", () => {
    expect(lowestPricePerNight(RESULTS)).toBe(50);
    expect(lowestPricePerNight([])).toBeNull();
  });
});

describe("buildResultPage: filter, then sort, then paginate (FR-SEARCH-05..07)", () => {
  // 25 rooms costing 1..25 EUR; even prices are doubles, odd prices singles.
  const MANY = Array.from({ length: 25 }, (_, index) =>
    room(`r${index + 1}`, index + 1, (index + 1) % 2 === 0 ? "double" : "single"),
  );

  it("gives 10 results per page with the total of all results", () => {
    const page = buildResultPage(MANY, { page: 1 });
    expect(page.items).toHaveLength(10);
    expect(page).toMatchObject({ page: 1, pageSize: 10, total: 25 });
    expect(buildResultPage(MANY, { page: 3 }).items).toHaveLength(5);
  });

  it("filters before paging: page 2 holds the 11th-20th MATCHING room", () => {
    const page = buildResultPage(MANY, { type: "double", page: 2 });
    expect(page.total).toBe(12); // 2, 4, ..., 24
    expect(page.items.map((result) => result.pricePerNight)).toEqual([22, 24]);
  });

  it("sorts before paging: page 1 of price-desc starts with the most expensive room", () => {
    const page = buildResultPage(MANY, { sort: "price-desc", page: 1 });
    expect(page.items[0].pricePerNight).toBe(25);
    expect(page.items[9].pricePerNight).toBe(16);
  });

  it("combines price filters, sorting and paging", () => {
    const page = buildResultPage(MANY, { minPrice: 5, maxPrice: 20, sort: "price-desc", page: 2 });
    expect(page.total).toBe(16);
    expect(page.items.map((result) => result.pricePerNight)).toEqual([10, 9, 8, 7, 6, 5]);
  });

  it("reports the cheapest matching room even when it is on another page", () => {
    const page = buildResultPage(MANY, { minPrice: 3, sort: "price-desc", page: 1 });
    expect(page.lowestPrice).toBe(3);
    expect(page.items.some((result) => result.pricePerNight === 3)).toBe(false);
  });

  it("shows the last page for a page number past the end", () => {
    const page = buildResultPage(MANY, { page: 9 });
    expect(page.page).toBe(3);
    expect(page.items).toHaveLength(5);
  });

  it("returns an empty first page when nothing matches", () => {
    expect(buildResultPage(MANY, { minPrice: 100, page: 2 })).toMatchObject({
      items: [],
      page: 1,
      total: 0,
      lowestPrice: null,
    });
  });
});
