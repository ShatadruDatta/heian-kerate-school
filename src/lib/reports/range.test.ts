import { describe, expect, it } from "vitest";
import { attendanceRange } from "./range";

const today = "2026-12-21";

describe("attendanceRange", () => {
  it("is the last eight weeks when no dates are chosen", () => {
    expect(attendanceRange(undefined, undefined, today)).toEqual({ from: "2026-10-27", to: today, custom: false });
    expect(attendanceRange("", "", today)).toEqual({ from: "2026-10-27", to: today, custom: false });
  });

  it("uses the chosen dates", () => {
    expect(attendanceRange("2026-11-01", "2026-11-30", today)).toEqual({ from: "2026-11-01", to: "2026-11-30", custom: true });
    expect(attendanceRange("2026-12-01", undefined, today)).toEqual({ from: "2026-12-01", to: today, custom: true });
  });

  it("ignores anything that isn't a date", () => {
    expect(attendanceRange("yesterday", ["2026-11-01"], today)).toEqual({ from: "2026-10-27", to: today, custom: false });
  });

  it("stops at today and swaps a From that comes after To", () => {
    expect(attendanceRange("2026-12-01", "2027-03-01", today).to).toBe(today);
    expect(attendanceRange("2026-11-30", "2026-11-01", today)).toMatchObject({ from: "2026-11-01", to: "2026-11-30" });
  });

  it("rolls an impossible date on to the real one", () => {
    expect(attendanceRange("2026-02-30", "2026-03-31", today).from).toBe("2026-03-02");
  });
});
