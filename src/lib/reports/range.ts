import { addDays, isIsoDate, type IsoDate } from "@/lib/dates";

/** "Attendance by centre and batch" looks back eight weeks, today included, unless dates are chosen. */
export const ATTENDANCE_DAYS = 56;

/**
 * The From and To dates for the attendance report, from the page's ?from= and ?to=. Anything
 * missing or not a date falls back to the last eight weeks; dates after today become today;
 * a From later than To is swapped rather than refused.
 */
export function attendanceRange(fromParam: unknown, toParam: unknown, today: IsoDate) {
  const defaultFrom = addDays(today, -ATTENDANCE_DAYS + 1);
  // addDays(…, 0) turns an overflowing date such as 2026-02-30 into the real day it lands on.
  const read = (value: unknown, fallback: IsoDate) => {
    if (!isIsoDate(value)) return fallback;
    const date = addDays(value, 0);
    return date > today ? today : date;
  };
  let from = read(fromParam, defaultFrom);
  let to = read(toParam, today);
  if (from > to) [from, to] = [to, from];
  return { from, to, custom: from !== defaultFrom || to !== today };
}
