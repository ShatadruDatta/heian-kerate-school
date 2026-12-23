import { describe, expect, it } from "vitest";
import {
  ageOn,
  chosenMonths,
  dateLabel,
  dayLabel,
  lastDayOfMonth,
  longDateLabel,
  longDayLabel,
  monthLabel,
  monthsBefore,
  monthsLabel,
  monthsOfYear,
  shortMonthLabel,
  timestampLabel,
  todayIST,
} from "./dates";

describe("months of a year", () => {
  it("runs January to December", () => {
    const months = monthsOfYear("2026");
    expect(months).toHaveLength(12);
    expect(months[0]).toBe("2026-01");
    expect(months[11]).toBe("2026-12");
  });

  it("finds the last day, including February and December", () => {
    expect(lastDayOfMonth("2026-11")).toBe("2026-11-30");
    expect(lastDayOfMonth("2026-12")).toBe("2026-12-31");
    expect(lastDayOfMonth("2026-02")).toBe("2026-02-28");
    expect(lastDayOfMonth("2028-02")).toBe("2028-02-29");
  });
});

describe("monthsBefore", () => {
  it("keeps the day of the month", () => {
    expect(monthsBefore("2026-12-21", 1)).toBe("2026-11-21");
    expect(monthsBefore("2026-01-15", 2)).toBe("2025-11-15");
    expect(monthsBefore("2026-12-21", 3)).toBe("2026-09-21");
  });

  it("uses the last day of a shorter month", () => {
    expect(monthsBefore("2026-03-31", 1)).toBe("2026-02-28");
    expect(monthsBefore("2028-03-31", 1)).toBe("2028-02-29");
    expect(monthsBefore("2026-05-31", 1)).toBe("2026-04-30");
  });
});

describe("date labels", () => {
  it("writes September as Sep, not Sept", () => {
    expect(dayLabel("2026-09-15")).toBe("Tue 15 Sep");
    expect(dateLabel("2026-09-01")).toBe("1 Sep 2026");
    expect(shortMonthLabel("2026-09")).toBe("Sep 2026");
  });

  it("formats long forms", () => {
    expect(longDayLabel("2026-12-17")).toBe("Thursday 17 December");
    expect(longDateLabel("2027-02-14")).toBe("14 February 2027");
    expect(monthLabel("2026-12")).toBe("December 2026");
  });

  it("shows timestamps in IST on a 24-hour clock", () => {
    expect(timestampLabel("2026-09-17T12:42:00Z")).toBe("17 Sep 2026, 18:12");
    expect(timestampLabel(null)).toBe("—");
  });

  it("rolls the date over at IST midnight", () => {
    expect(todayIST(new Date("2026-12-17T18:29:00Z"))).toBe("2026-12-17");
    expect(todayIST(new Date("2026-12-17T18:31:00Z"))).toBe("2026-12-18");
  });

  it("counts age in whole years", () => {
    expect(ageOn("2014-12-18", "2026-12-17")).toBe(11);
    expect(ageOn("2014-12-18", "2026-12-18")).toBe(12);
  });
});

describe("chosenMonths", () => {
  const year = ["2026-01", "2026-02", "2026-03", "2026-10", "2026-11", "2026-12"];

  it("reads one month or several, in calendar order and without repeats", () => {
    expect(chosenMonths("2026-11", year, "2026-12")).toEqual(["2026-11"]);
    expect(chosenMonths(["2026-12", "2026-10", "2026-12"], year, "2026-12")).toEqual(["2026-10", "2026-12"]);
  });

  it("drops months outside the list and falls back when nothing is left", () => {
    expect(chosenMonths(["2025-12", "2026-02"], year, "2026-12")).toEqual(["2026-02"]);
    expect(chosenMonths(undefined, year, "2026-12")).toEqual(["2026-12"]);
    expect(chosenMonths(["soon", "2027-01"], year, "2026-12")).toEqual(["2026-12"]);
  });
});

describe("monthsLabel", () => {
  it("names one month in full", () => {
    expect(monthsLabel(["2026-12"])).toBe("December 2026");
    expect(monthsLabel(["2026-12"], { short: true })).toBe("December 2026");
  });

  it("shows months that run on as a range", () => {
    expect(monthsLabel(["2026-12", "2026-10", "2026-11"])).toBe("October–December 2026");
    expect(monthsLabel(["2026-10", "2026-11", "2026-12"], { short: true })).toBe("Oct–Dec 2026");
    expect(monthsLabel(["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"])).toBe("January–December 2026");
    expect(monthsLabel(["2026-12", "2027-01"])).toBe("December 2026–January 2027");
  });

  it("lists months that don't run on", () => {
    expect(monthsLabel(["2026-01", "2026-03", "2026-12"])).toBe("Jan, Mar and Dec 2026");
    expect(monthsLabel(["2026-01", "2026-12"])).toBe("Jan and Dec 2026");
    expect(monthsLabel(["2026-01", "2026-03", "2026-12"], { short: true })).toBe("Jan, Mar, Dec 2026");
    expect(monthsLabel(["2026-01", "2026-03", "2026-05", "2026-12"], { short: true })).toBe("4 months in 2026");
  });
});
