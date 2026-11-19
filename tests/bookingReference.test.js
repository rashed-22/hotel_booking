import { describe, expect, it } from "vitest";
import { generateBookingReference, isBookingReference } from "@/lib/bookingReference";

// FR-BOOK-04: references look like "BNS-7K4Q2M".
const REFERENCE_FORMAT = /^BNS-[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;

describe("generateBookingReference (FR-BOOK-04)", () => {
  it("has the format BNS- followed by 6 readable characters", () => {
    for (let index = 0; index < 1000; index++) {
      expect(generateBookingReference()).toMatch(REFERENCE_FORMAT);
    }
  });

  it("never uses the look-alike characters 0, O, 1, I or L", () => {
    const allCodes = Array.from({ length: 1000 }, () => generateBookingReference().slice(4)).join("");
    expect(allCodes).not.toMatch(/[01OIL]/);
  });

  it("builds the code from the random source", () => {
    expect(generateBookingReference(() => 0)).toBe("BNS-222222");
    expect(generateBookingReference((max) => max - 1)).toBe("BNS-ZZZZZZ");
  });

  it("gives different references on different calls", () => {
    const references = new Set(Array.from({ length: 1000 }, () => generateBookingReference()));
    expect(references.size).toBeGreaterThan(995); // 887 million possibilities: repeats are extremely rare
  });
});

describe("isBookingReference", () => {
  it("accepts a generated reference", () => {
    expect(isBookingReference(generateBookingReference())).toBe(true);
    expect(isBookingReference("BNS-7K4Q2M")).toBe(true);
  });

  it("rejects wrong formats and non-strings before they reach the database", () => {
    for (const value of [
      "bns-7k4q2m",
      "BNS-7K4Q2",
      "BNS-7K4Q2MM",
      "XYZ-7K4Q2M",
      "BNS-7K4Q0M",
      "",
      null,
      { $ne: null },
    ]) {
      expect(isBookingReference(value)).toBe(false);
    }
  });
});
