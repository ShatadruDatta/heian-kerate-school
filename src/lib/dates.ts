/**
 * Calendar dates as ISO strings ("2026-12-18") in the school's time zone (IST). Plain strings
 * avoid time-zone drift between the server, the browser and Postgres `date` columns.
 */
export type IsoDate = string;

const IST = "Asia/Kolkata";

/** Today's date in India. Read it inside a request (after cookies, a query or `connection()`). */
export function todayIST(now: Date = new Date()): IsoDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Current time in India as "HH:MM". */
export function nowTimeIST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: IST, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
}

function toUtc(iso: IsoDate): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtc(date: Date): IsoDate {
  return date.toISOString().slice(0, 10);
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  const date = toUtc(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtc(date);
}

/** The same day `months` months earlier, or that month's last day if it is shorter: 31 Mar -> 28 Feb. */
export function monthsBefore(iso: IsoDate, months: number): IsoDate {
  const [year, month, day] = iso.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 - months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return fromUtc(target);
}

export function addMonths(iso: IsoDate, months: number): IsoDate {
  const date = toUtc(iso);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  return fromUtc(date);
}

/** "2026" -> ["2026-01", …, "2026-12"], for a Month menu that runs January to December. */
export function monthsOfYear(year: string): string[] {
  return Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
}

/** "2026-11" -> "2026-11-30" */
export function lastDayOfMonth(month: string): IsoDate {
  return addDays(addMonths(`${month}-01`, 1), -1);
}

/** 1 = Monday … 7 = Sunday, matching batch_schedules.weekday. */
export function isoWeekday(iso: IsoDate): number {
  const day = toUtc(iso).getUTCDay();
  return day === 0 ? 7 : day;
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);
}

export function isIsoDate(value: unknown): value is IsoDate {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toUtc(value).getTime());
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Built by hand rather than with Intl: en-GB abbreviates September as "Sept", and the school writes "Sep".
function parts(iso: IsoDate) {
  const date = toUtc(iso);
  return { day: date.getUTCDate(), month: MONTHS[date.getUTCMonth()], year: date.getUTCFullYear(), weekday: WEEKDAYS[date.getUTCDay()] };
}

/** "Thu 17 Dec" */
export const dayLabel = (iso: IsoDate) => {
  const p = parts(iso);
  return `${p.weekday.slice(0, 3)} ${p.day} ${p.month.slice(0, 3)}`;
};
/** "Thursday 17 December" */
export const longDayLabel = (iso: IsoDate) => {
  const p = parts(iso);
  return `${p.weekday} ${p.day} ${p.month}`;
};
/** "17 Dec 2026" */
export const dateLabel = (iso: IsoDate) => {
  const p = parts(iso);
  return `${p.day} ${p.month.slice(0, 3)} ${p.year}`;
};
/** "17 December 2026" */
export const longDateLabel = (iso: IsoDate) => {
  const p = parts(iso);
  return `${p.day} ${p.month} ${p.year}`;
};

/** "2026-12" -> "December 2026" */
export const monthLabel = (month: string) => `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
/** "2026-12" -> "Dec 2026" */
export const shortMonthLabel = (month: string) => `${MONTHS[Number(month.slice(5, 7)) - 1].slice(0, 3)} ${month.slice(0, 4)}`;
/** "2026-12" -> "December" */
export const monthName = (month: string) => MONTHS[Number(month.slice(5, 7)) - 1];

/** "2026-12" -> "2027-01" */
function nextMonth(month: string): string {
  const year = Number(month.slice(0, 4));
  const index = Number(month.slice(5, 7));
  return index === 12 ? `${year + 1}-01` : `${year}-${String(index + 1).padStart(2, "0")}`;
}

/**
 * The months asked for in a `?month=` parameter, given once or repeated, kept to `allowed` and in
 * its order. `fallback` (usually this month) when none of them is valid.
 */
export function chosenMonths(value: unknown, allowed: readonly string[], fallback: string): string[] {
  const asked = new Set((Array.isArray(value) ? value : [value]).filter((v): v is string => typeof v === "string"));
  const months = allowed.filter((month) => asked.has(month));
  return months.length ? months : [fallback];
}

/**
 * Several months in words: "December 2026"; "October–December 2026" when they run on; "Jan, Mar and
 * Dec 2026" when they don't. `short` is for a filter button: "Oct–Dec 2026", "Jan, Mar, Dec 2026",
 * or "5 months in 2026" once a list would be too long.
 */
export function monthsLabel(months: readonly string[], { short = false }: { short?: boolean } = {}): string {
  const list = [...new Set(months)].sort();
  if (list.length <= 1) return list[0] ? monthLabel(list[0]) : "";
  const first = list[0];
  const last = list[list.length - 1];
  const year = first.slice(0, 4);
  const oneYear = year === last.slice(0, 4);
  const name = (month: string) => (short ? monthName(month).slice(0, 3) : monthName(month));
  if (list.every((month, i) => i === 0 || month === nextMonth(list[i - 1]))) {
    return oneYear ? `${name(first)}–${name(last)} ${year}` : `${name(first)} ${year}–${name(last)} ${last.slice(0, 4)}`;
  }
  if (short && list.length > 3) return oneYear ? `${list.length} months in ${year}` : `${list.length} months`;
  const names = list.map((month) => (oneYear ? monthName(month).slice(0, 3) : shortMonthLabel(month)));
  const joined = short ? names.join(", ") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return oneYear ? `${joined} ${year}` : joined;
}

/** Timestamps from Postgres, shown in IST: "17 Dec 2026, 18:12". */
export function timestampLabel(value: string | null | undefined): string {
  if (!value) return "—";
  const part = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: IST,
      day: "numeric",
      month: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(value))
      .map((p) => [p.type, p.value]),
  );
  return `${part.day} ${MONTHS[Number(part.month) - 1].slice(0, 3)} ${part.year}, ${part.hour}:${part.minute}`;
}

/** Timestamps from Postgres as an IST date: "21 Dec 2026". */
export const timestampDateLabel = (value: string) => timestampLabel(value).split(",")[0];

/** Whole years between a date of birth and a date. */
export function ageOn(dob: IsoDate, on: IsoDate): number {
  const [by, bm, bd] = dob.split("-").map(Number);
  const [y, m, d] = on.split("-").map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}
