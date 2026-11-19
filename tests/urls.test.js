import { describe, expect, it } from "vitest";
import { bookingUrl, safeNextPath, withNextParam } from "@/lib/urls";

// FR-BOOK-01: after login the guest returns to the booking page, dates and guests included.
const BOOKING_PATH = bookingUrl("64b7f0c2a1b2c3d4e5f60718", {
  checkIn: "2026-12-12",
  checkOut: "2026-12-15",
  guests: 2,
});

// Values an attacker could put in ?next= to send users to another site after login.
const OPEN_REDIRECTS = [
  "https://evil.com",
  "http://evil.com/booking",
  "//evil.com",
  "///evil.com",
  "/\\evil.com",
  "\\\\evil.com",
  "/\t/evil.com", // browsers remove tabs: becomes //evil.com
  "/\n/evil.com", // ... and newlines
  "javascript:alert(1)",
  "evil.com",
];

describe("safeNextPath (open-redirect protection)", () => {
  it("keeps a local path with its query string", () => {
    expect(safeNextPath(BOOKING_PATH)).toBe(BOOKING_PATH);
    expect(safeNextPath("/account/bookings")).toBe("/account/bookings");
  });

  it.each(OPEN_REDIRECTS)("refuses %j", (value) => {
    expect(safeNextPath(value)).toBe("/");
  });

  it("refuses missing values and non-strings", () => {
    for (const value of [undefined, null, "", 42, { $ne: null }, ["/account/bookings"]]) {
      expect(safeNextPath(value)).toBe("/");
    }
  });
});

describe("withNextParam (the one builder of ?next=)", () => {
  it("encodes the whole path, query string included, as ONE parameter", () => {
    const loginUrl = withNextParam("/login", BOOKING_PATH);
    expect(loginUrl).toBe(
      "/login?next=%2Fbooking%2F64b7f0c2a1b2c3d4e5f60718%3FcheckIn%3D2026-12-12%26checkOut%3D2026-12-15%26guests%3D2",
    );
    // Reading it back gives exactly the booking page: checkOut and guests are not lost.
    const params = new URL(loginUrl, "http://localhost").searchParams;
    expect([...params.keys()]).toEqual(["next"]);
    expect(params.get("next")).toBe(BOOKING_PATH);
  });

  it("works for the register page too", () => {
    expect(new URL(withNextParam("/register", BOOKING_PATH), "http://localhost").searchParams.get("next")).toBe(
      BOOKING_PATH,
    );
  });

  it("leaves out ?next when there is nowhere special to return to", () => {
    expect(withNextParam("/login", "/")).toBe("/login");
    expect(withNextParam("/login", undefined)).toBe("/login");
    expect(withNextParam("/login", null)).toBe("/login");
  });

  it.each(OPEN_REDIRECTS)("never puts an unsafe next %j into the link", (value) => {
    expect(withNextParam("/login", value)).toBe("/login");
  });
});
