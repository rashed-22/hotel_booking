import { describe, expect, it } from "vitest";
import { bookingCountFilters } from "@/lib/adminStats";
import { startOfDayInHelsinki } from "@/lib/dates";
import { describeBudget } from "@/lib/format";

describe("startOfDayInHelsinki", () => {
  it("is 22:00 UTC the day before in winter (UTC+2)", () => {
    expect(startOfDayInHelsinki("2026-11-01").toISOString()).toBe("2026-10-31T22:00:00.000Z");
    expect(startOfDayInHelsinki("2027-01-01").toISOString()).toBe("2026-12-31T22:00:00.000Z");
  });

  it("is 21:00 UTC the day before in summer (UTC+3)", () => {
    expect(startOfDayInHelsinki("2026-07-01").toISOString()).toBe("2026-06-30T21:00:00.000Z");
  });

  it("is correct on the days the clocks change", () => {
    // 2026-03-29: summer time starts at 03:00, so midnight is still UTC+2.
    expect(startOfDayInHelsinki("2026-03-29").toISOString()).toBe("2026-03-28T22:00:00.000Z");
    // 2026-10-25: summer time ends at 04:00, so midnight is still UTC+3.
    expect(startOfDayInHelsinki("2026-10-25").toISOString()).toBe("2026-10-24T21:00:00.000Z");
  });
});

describe("bookingCountFilters (FR-ADMIN-06)", () => {
  const filters = bookingCountFilters("2026-11-19");

  it("counts confirmed bookings with check-in today or later as upcoming", () => {
    expect(filters.upcomingBookings).toEqual({ status: "confirmed", checkIn: { $gte: "2026-11-19" } });
  });

  it("counts bookings made since the 1st of the month, Finnish time", () => {
    expect(filters.bookingsThisMonth.createdAt.$gte.toISOString()).toBe("2026-10-31T22:00:00.000Z");
  });
});

describe("describeBudget (FR-AUTH-07)", () => {
  it("describes every combination of saved budgets", () => {
    expect(describeBudget(50, 120)).toBe("EUR 50 – 120 per night");
    expect(describeBudget(49.5, null)).toBe("From EUR 49.50 per night");
    expect(describeBudget(undefined, 120)).toBe("Up to EUR 120 per night");
    expect(describeBudget(0, undefined)).toBe("From EUR 0 per night");
    expect(describeBudget(null, null)).toBe("Any budget");
  });
});
