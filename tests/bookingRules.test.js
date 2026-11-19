import { describe, expect, it } from "vitest";
import {
  calculateTotalPrice,
  canCancelBooking,
  isOverlapping,
  lastCancellationDate,
  nightsBetween,
  stayNights,
  validateStay,
} from "@/lib/bookingRules";
import { MAX_STAY_NIGHTS } from "@/lib/constants";
import { addDays } from "@/lib/dates";
import { validateBookingInput } from "@/lib/validators";

// A fixed "today" (in Helsinki) so the tests give the same result on any day.
const TODAY = "2026-11-18";

describe("isOverlapping (BR-01)", () => {
  // Existing stay: 12-15 Dec (nights 12, 13, 14)
  const existing = ["2026-12-12", "2026-12-15"];

  it("detects a stay that starts during the existing one", () => {
    expect(isOverlapping("2026-12-14", "2026-12-17", ...existing)).toBe(true);
  });

  it("detects a stay that ends during the existing one", () => {
    expect(isOverlapping("2026-12-10", "2026-12-13", ...existing)).toBe(true);
  });

  it("detects a stay inside, around, or equal to the existing one", () => {
    expect(isOverlapping("2026-12-13", "2026-12-14", ...existing)).toBe(true);
    expect(isOverlapping("2026-12-01", "2026-12-31", ...existing)).toBe(true);
    expect(isOverlapping("2026-12-12", "2026-12-15", ...existing)).toBe(true);
  });

  it("finds no overlap for stays clearly before or after", () => {
    expect(isOverlapping("2026-12-01", "2026-12-05", ...existing)).toBe(false);
    expect(isOverlapping("2026-12-20", "2026-12-22", ...existing)).toBe(false);
  });
});

describe("same-day check-out / check-in (BR-02)", () => {
  it("allows check-in on the day the previous guest checks out", () => {
    expect(isOverlapping("2026-12-15", "2026-12-18", "2026-12-12", "2026-12-15")).toBe(false);
  });

  it("allows check-out on the day the next guest checks in", () => {
    expect(isOverlapping("2026-12-09", "2026-12-12", "2026-12-12", "2026-12-15")).toBe(false);
  });

  it("gives back-to-back stays no shared night, so their night locks never collide", () => {
    const first = stayNights("2026-12-12", "2026-12-15");
    const second = stayNights("2026-12-15", "2026-12-18");
    expect(first.filter((night) => second.includes(night))).toEqual([]);
  });
});

describe("stayNights (the nights the booking API locks)", () => {
  it("lists every night from check-in up to, not including, check-out", () => {
    expect(stayNights("2026-12-12", "2026-12-15")).toEqual(["2026-12-12", "2026-12-13", "2026-12-14"]);
  });

  it("works across a month and a year end", () => {
    expect(stayNights("2026-12-30", "2027-01-02")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
  });

  it("gives overlapping stays at least one shared night", () => {
    const first = stayNights("2026-12-12", "2026-12-15");
    const second = stayNights("2026-12-14", "2026-12-17");
    expect(first.filter((night) => second.includes(night))).toEqual(["2026-12-14"]);
  });
});

describe("nightsBetween", () => {
  it("counts nights between two dates", () => {
    expect(nightsBetween("2026-12-12", "2026-12-15")).toBe(3);
    expect(nightsBetween("2026-12-12", "2026-12-13")).toBe(1);
  });

  it("is not confused by daylight saving time in Finland (29 Mar 2026)", () => {
    expect(nightsBetween("2026-03-28", "2026-03-30")).toBe(2);
  });

  it("handles a year end and a leap day", () => {
    expect(nightsBetween("2026-12-31", "2027-01-01")).toBe(1);
    expect(nightsBetween("2028-02-28", "2028-03-01")).toBe(2);
  });
});

describe("validateStay (BR-03)", () => {
  it("accepts a normal stay", () => {
    expect(validateStay("2026-12-12", "2026-12-15", TODAY)).toEqual({});
  });

  it("accepts check-in today", () => {
    expect(validateStay(TODAY, "2026-11-19", TODAY)).toEqual({});
  });

  it("rejects a check-in date in the past", () => {
    expect(validateStay("2026-11-17", "2026-11-20", TODAY).checkIn).toMatch(/past/);
  });

  it(`allows exactly ${MAX_STAY_NIGHTS} nights and rejects ${MAX_STAY_NIGHTS + 1}`, () => {
    const checkIn = "2026-12-01";
    expect(validateStay(checkIn, addDays(checkIn, MAX_STAY_NIGHTS), TODAY)).toEqual({});
    expect(validateStay(checkIn, addDays(checkIn, MAX_STAY_NIGHTS + 1), TODAY).checkOut).toMatch(/30 nights/);
  });

  it("rejects check-out on or before check-in", () => {
    expect(validateStay("2026-12-12", "2026-12-12", TODAY).checkOut).toMatch(/after check-in/);
    expect(validateStay("2026-12-12", "2026-12-10", TODAY).checkOut).toMatch(/after check-in/);
  });

  it("allows booking up to 12 months ahead, not more", () => {
    expect(validateStay("2027-11-18", "2027-11-20", TODAY)).toEqual({});
    expect(validateStay("2027-11-19", "2027-11-20", TODAY).checkIn).toMatch(/12 months/);
  });

  it("rejects dates that do not exist or are not strings (NoSQL injection)", () => {
    expect(validateStay("2026-02-30", "2026-03-02", TODAY).checkIn).toBeDefined();
    expect(validateStay({ $gt: "" }, "2026-12-15", TODAY).checkIn).toBeDefined();
  });
});

describe("calculateTotalPrice (BR-04)", () => {
  it("multiplies the price per night by the nights", () => {
    expect(calculateTotalPrice(89, 3)).toBe(267);
  });

  it("rounds to whole cents without floating-point noise", () => {
    expect(calculateTotalPrice(89.9, 3)).toBe(269.7);
    expect(calculateTotalPrice(0.1, 3)).toBe(0.3);
  });
});

describe("validateBookingInput (FR-BOOK-05)", () => {
  const body = { roomId: "64b7f0c2a1b2c3d4e5f60718", checkIn: "2026-12-12", checkOut: "2026-12-15", guests: 2 };

  it("keeps only room, dates and guests; a price sent by the browser is dropped", () => {
    const { errors, data } = validateBookingInput({ ...body, totalPrice: 1, userId: "someone-else" }, TODAY);
    expect(errors).toEqual({});
    expect(data).toEqual(body);
  });

  it("rejects a room id that is not an ObjectId, e.g. a query operator", () => {
    expect(validateBookingInput({ ...body, roomId: { $ne: null } }, TODAY).errors.roomId).toBeDefined();
  });

  it("rejects 0 guests and non-integer guests", () => {
    expect(validateBookingInput({ ...body, guests: 0 }, TODAY).errors.guests).toBeDefined();
    expect(validateBookingInput({ ...body, guests: 1.5 }, TODAY).errors.guests).toBeDefined();
  });
});

describe("canCancelBooking (FR-BOOK-07: until the day before check-in)", () => {
  const booking = { status: "confirmed", checkIn: "2026-12-15" };

  it("allows cancelling well before check-in", () => {
    expect(canCancelBooking(booking, "2026-12-01")).toBe(true);
  });

  it("allows cancelling on the day before check-in", () => {
    expect(canCancelBooking(booking, "2026-12-14")).toBe(true);
  });

  it("refuses on the check-in day and after it", () => {
    expect(canCancelBooking(booking, "2026-12-15")).toBe(false);
    expect(canCancelBooking(booking, "2026-12-16")).toBe(false);
  });

  it("refuses a booking that is already cancelled", () => {
    expect(canCancelBooking({ ...booking, status: "cancelled" }, "2026-12-01")).toBe(false);
  });

  it("gives the day before check-in as the last cancellation date", () => {
    expect(lastCancellationDate("2026-12-15")).toBe("2026-12-14");
    expect(lastCancellationDate("2027-01-01")).toBe("2026-12-31");
  });
});
