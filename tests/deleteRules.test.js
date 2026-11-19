import { describe, expect, it } from "vitest";
import { canDeleteHotel, canDeleteRoom } from "@/lib/deleteRules";

describe("canDeleteRoom (BR-05)", () => {
  it("allows deleting a room that never had a booking", () => {
    expect(canDeleteRoom(0)).toEqual({ allowed: true });
  });

  it("refuses a room with bookings with a 409 and points to Deactivate", () => {
    const { allowed, problem } = canDeleteRoom(1);
    expect(allowed).toBe(false);
    expect(problem.status).toBe(409);
    expect(problem.code).toBe("HAS_BOOKINGS");
    expect(problem.message).toMatch(/deactivate/i);
  });

  it("refuses when there are many bookings", () => {
    expect(canDeleteRoom(25).allowed).toBe(false);
  });
});

describe("canDeleteHotel (BR-05)", () => {
  it("allows deleting a hotel whose rooms never had a booking", () => {
    expect(canDeleteHotel(0)).toEqual({ allowed: true });
  });

  it("refuses a hotel when any of its rooms had a booking", () => {
    const { allowed, problem } = canDeleteHotel(2);
    expect(allowed).toBe(false);
    expect(problem.status).toBe(409);
    expect(problem.code).toBe("HAS_BOOKINGS");
    expect(problem.message).toMatch(/deactivate/i);
  });
});
