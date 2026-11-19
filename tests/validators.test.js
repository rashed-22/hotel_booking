import { describe, expect, it } from "vitest";
import {
  parseOptionalNumber,
  validateProfileInput,
  validateResultOptions,
  validateRoomSearchQuery,
} from "@/lib/validators";

const CITIES = ["Helsinki", "Oulu"];
const TODAY = "2026-11-19";

function profile(preferences, name = "Aino Virtanen") {
  return { name, preferences };
}

describe("validateResultOptions (FR-SEARCH-05..07)", () => {
  it("uses cheapest first, page 1 and no filters by default", () => {
    expect(validateResultOptions({})).toEqual({
      errors: {},
      data: { minPrice: null, maxPrice: null, type: null, sort: "price-asc", page: 1 },
    });
  });

  it("accepts a known sort and a page number", () => {
    expect(validateResultOptions({ sort: "price-desc", page: "3" }).data).toMatchObject({
      sort: "price-desc",
      page: 3,
    });
  });

  it.each(["rating", "price", "PRICE-DESC"])("refuses the unknown sort %j and falls back to the default", (sort) => {
    const { errors, data } = validateResultOptions({ sort });
    expect(errors.sort).toBeDefined();
    expect(data.sort).toBe("price-asc");
  });

  it.each(["0", "-1", "1.5", "abc", "1e3"])("refuses the page %j and falls back to page 1", (page) => {
    const { errors, data } = validateResultOptions({ page });
    expect(errors.page).toBeDefined();
    expect(data.page).toBe(1);
  });

  it("is part of the search API validation", () => {
    const query = { city: "Oulu", checkIn: "2026-12-12", checkOut: "2026-12-15", guests: "2" };
    expect(validateRoomSearchQuery({ ...query, sort: "price-desc", page: "2" }, TODAY)).toMatchObject({
      errors: {},
      data: { city: "Oulu", sort: "price-desc", page: 2 },
    });
    expect(validateRoomSearchQuery({ ...query, sort: "cheap" }, TODAY).errors.sort).toBeDefined();
  });
});

describe("parseOptionalNumber", () => {
  it("turns form text into a number, null or NaN", () => {
    expect(parseOptionalNumber("80")).toBe(80);
    expect(parseOptionalNumber(" 79.5 ")).toBe(79.5);
    expect(parseOptionalNumber("")).toBeNull();
    expect(parseOptionalNumber("   ")).toBeNull();
    expect(parseOptionalNumber(undefined)).toBeNull();
    expect(parseOptionalNumber("abc")).toBeNaN();
  });
});

describe("validateProfileInput (FR-AUTH-07)", () => {
  it("accepts a name with full preferences and trims the name", () => {
    expect(
      validateProfileInput(profile({ minBudget: 50, maxBudget: 120.5, city: "Oulu" }, "  Aino  "), CITIES),
    ).toEqual({
      errors: {},
      data: { name: "Aino", preferences: { minBudget: 50, maxBudget: 120.5, city: "Oulu" } },
    });
  });

  it("treats every preference as optional (null clears it)", () => {
    for (const preferences of [undefined, null, {}, { minBudget: null, maxBudget: "", city: "" }]) {
      expect(validateProfileInput(profile(preferences), CITIES)).toEqual({
        errors: {},
        data: { name: "Aino Virtanen", preferences: { minBudget: null, maxBudget: null, city: null } },
      });
    }
  });

  it("accepts a budget of 0", () => {
    expect(validateProfileInput(profile({ minBudget: 0 }), CITIES).errors).toEqual({});
  });

  it("requires a name", () => {
    expect(validateProfileInput(profile({}, "   "), CITIES).errors.name).toBeDefined();
    expect(validateProfileInput({ preferences: {} }, CITIES).errors.name).toBeDefined();
  });

  it.each([-1, Number.NaN, Infinity, 10001, 12.345, "80", { $gt: 0 }])("refuses the budget %j", (budget) => {
    const { errors } = validateProfileInput(profile({ minBudget: budget, maxBudget: budget }), CITIES);
    expect(errors.minBudget).toBeDefined();
    expect(errors.maxBudget).toBeDefined();
  });

  it("refuses a maximum below the minimum", () => {
    const { errors } = validateProfileInput(profile({ minBudget: 100, maxBudget: 60 }), CITIES);
    expect(errors).toEqual({ maxBudget: "Maximum budget must not be below the minimum budget." });
  });

  it.each(["Tampere", "oulu", { $ne: "" }, ["Oulu"]])("refuses the city %j (not in the list)", (city) => {
    expect(validateProfileInput(profile({ city }), CITIES).errors.city).toBe("Choose a city from the list.");
  });

  it("refuses preferences that are not an object", () => {
    expect(validateProfileInput(profile("cheap"), CITIES).errors.preferences).toBeDefined();
    expect(validateProfileInput(profile([50, 100]), CITIES).errors.preferences).toBeDefined();
  });

  it("never returns role, email or passwordHash, even when they are sent", () => {
    const body = { ...profile({ city: "Oulu" }), role: "admin", email: "x@example.com", passwordHash: "hash" };
    const { errors, data } = validateProfileInput(body, CITIES);
    expect(errors).toEqual({});
    expect(Object.keys(data)).toEqual(["name", "preferences"]);
    expect(Object.keys(data.preferences)).toEqual(["minBudget", "maxBudget", "city"]);
  });
});
