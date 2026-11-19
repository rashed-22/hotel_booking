import { describe, expect, it } from "vitest";
import { pageCount, pageRange, paginate } from "@/lib/pagination";

const LETTERS = ["a", "b", "c", "d", "e", "f", "g"];

describe("pageCount", () => {
  it("rounds up and is at least 1", () => {
    expect(pageCount(0, 10)).toBe(1);
    expect(pageCount(10, 10)).toBe(1);
    expect(pageCount(11, 10)).toBe(2); // FR-SEARCH-07: controls appear above 10 results
    expect(pageCount(25, 10)).toBe(3);
  });
});

describe("paginate", () => {
  it("cuts out one page", () => {
    expect(paginate(LETTERS, 2, 3)).toEqual({ items: ["d", "e", "f"], page: 2, pageSize: 3, total: 7 });
    expect(paginate(LETTERS, 3, 3).items).toEqual(["g"]);
  });

  it("clamps the page number into the valid range", () => {
    expect(paginate(LETTERS, 99, 3)).toMatchObject({ items: ["g"], page: 3 });
    expect(paginate(LETTERS, 0, 3)).toMatchObject({ items: ["a", "b", "c"], page: 1 });
    expect(paginate([], 4, 3)).toEqual({ items: [], page: 1, pageSize: 3, total: 0 });
  });
});

describe("pageRange", () => {
  it("gives the 1-based positions of the first and last item on the page", () => {
    expect(pageRange(paginate(LETTERS, 1, 3))).toEqual({ first: 1, last: 3 });
    expect(pageRange(paginate(LETTERS, 3, 3))).toEqual({ first: 7, last: 7 });
    expect(pageRange(paginate([], 1, 3))).toEqual({ first: 0, last: 0 });
  });
});
