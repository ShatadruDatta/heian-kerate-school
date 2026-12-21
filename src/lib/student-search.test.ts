import { describe, expect, it } from "vitest";
import { studentSearch, type SearchableStudent } from "./student-search";

const today = "2026-12-21";
const aarush: SearchableStudent = {
  name: "Aarush Sen",
  code: "HKS-2026-00005",
  dob: "2016-03-02", // 10 on `today`
  centre: { name: "Dum Dum" },
  batch: { name: "Junior kata" },
  guardian: { name: "Debashis Sen", phone: "+919000000003" },
};
const finds = (query: string) => studentSearch(query, today)(aarush);

describe("studentSearch", () => {
  it("finds everyone when nothing is typed", () => {
    expect(finds("")).toBe(true);
    expect(finds("   ")).toBe(true);
  });

  it("matches the student's name and ID, ignoring case", () => {
    expect(finds("Aarush Sen")).toBe(true);
    expect(finds("aaru")).toBe(true);
    expect(finds("hks-2026-00005")).toBe(true);
    expect(finds("00005")).toBe(true);
  });

  it("matches centre, batch and guardian name", () => {
    expect(finds("dum dum")).toBe(true);
    expect(finds("junior kata")).toBe(true);
    expect(finds("debashis")).toBe(true);
  });

  it("matches the guardian mobile with or without +91 and spaces", () => {
    expect(finds("9000000003")).toBe(true);
    expect(finds("+91 90000 00003")).toBe(true);
    expect(finds("+919000000003")).toBe(true);
    expect(finds("90000 00004")).toBe(false);
  });

  it("reads a spaced-out mobile number as one number, not as part of a student ID", () => {
    const kriti = { ...aarush, name: "Kriti Mondal", code: "HKS-2026-00003", guardian: { name: "Rina Mondal", phone: "+919000020111" } };
    expect(studentSearch("90000 00003", today)(kriti)).toBe(false);
    expect(studentSearch("00003", today)(kriti)).toBe(true);
    expect(studentSearch("10 junior", today)(kriti)).toBe(true);
  });

  it("treats a one- or two-digit number as an exact age", () => {
    expect(finds("10")).toBe(true);
    expect(finds("1")).toBe(false);
    expect(finds("11")).toBe(false);
  });

  it("needs every word to match something", () => {
    expect(finds("sen junior 10")).toBe(true);
    expect(finds("sen foundation")).toBe(false);
    expect(finds("aarush 12")).toBe(false);
  });

  it("copes with a student who has no centre, batch or guardian yet", () => {
    const pending = { ...aarush, centre: null, batch: null, guardian: null, code: null };
    expect(studentSearch("aarush", today)(pending)).toBe(true);
    expect(studentSearch("dum", today)(pending)).toBe(false);
    expect(studentSearch("9000", today)(pending)).toBe(false);
  });
});
