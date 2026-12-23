import { describe, expect, it } from "vitest";
import { optionMatcher } from "./option-search";

const aarush = "Aarush Sen\nHKS-2026-00005 · Dum Dum, Junior kata · ₹810 open";

describe("optionMatcher", () => {
  it("matches everything when nothing is typed", () => {
    expect(optionMatcher("")(aarush)).toBe(true);
    expect(optionMatcher("   ")(aarush)).toBe(true);
  });

  it("ignores case and matches part of a word", () => {
    expect(optionMatcher("aaru")(aarush)).toBe(true);
    expect(optionMatcher("SEN")(aarush)).toBe(true);
  });

  it("needs every word, in any order", () => {
    expect(optionMatcher("sen aarush")(aarush)).toBe(true);
    expect(optionMatcher("sen dum")(aarush)).toBe(true);
    expect(optionMatcher("sen salt")(aarush)).toBe(false);
  });

  it("finds a student ID with or without its prefix", () => {
    expect(optionMatcher("00005")(aarush)).toBe(true);
    expect(optionMatcher("hks-2026-00005")(aarush)).toBe(true);
    expect(optionMatcher("00052")(aarush)).toBe(false);
  });

  it("finds Bengali names", () => {
    expect(optionMatcher("সেন")("আরুষ সেন")).toBe(true);
  });
});
