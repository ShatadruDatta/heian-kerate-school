import { describe, expect, it } from "vitest";
import { lookbackRange, lookbackStart } from "@/lib/date-range";

const today = "2026-12-22";

describe("lookbackStart", () => {
  it("counts back from today, today included", () => {
    expect(lookbackStart("1w", today)).toBe("2026-12-16");
    expect(lookbackStart("1m", today)).toBe("2026-11-23");
    expect(lookbackStart("2m", today)).toBe("2026-10-23");
    expect(lookbackStart("3m", today)).toBe("2026-09-23");
  });

  it("copes with short months", () => {
    expect(lookbackStart("1m", "2027-03-31")).toBe("2027-03-01");
  });
});

describe("lookbackRange", () => {
  it("uses the fallback period when nothing is chosen", () => {
    expect(lookbackRange(undefined, today, "1m")).toEqual({ period: "1m", from: "2026-11-23", to: today });
  });

  it("uses a chosen period, ending today", () => {
    expect(lookbackRange("1w", today, "1m")).toEqual({ period: "1w", from: "2026-12-16", to: today });
    expect(lookbackRange("3m", today, "1m")).toEqual({ period: "3m", from: "2026-09-23", to: today });
  });

  it("ignores an unknown or repeated period", () => {
    expect(lookbackRange("5y", today, "1m")).toMatchObject({ period: "1m" });
    expect(lookbackRange(["1w", "2m"], today, "1m")).toMatchObject({ period: "1m" });
  });
});
