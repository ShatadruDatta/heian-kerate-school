import { addDays, monthsBefore, type IsoDate } from "@/lib/dates";

/** "Last …" choices for lists that look back from today. Each one includes today. */
export const LOOKBACK_PERIODS = [
  { value: "1w", label: "Last 1 week" },
  { value: "1m", label: "Last 1 month" },
  { value: "2m", label: "Last 2 months" },
  { value: "3m", label: "Last 3 months" },
] as const;

export type LookbackPeriod = (typeof LOOKBACK_PERIODS)[number]["value"];

export function isLookbackPeriod(value: unknown): value is LookbackPeriod {
  return LOOKBACK_PERIODS.some((p) => p.value === value);
}

/** First day of a period that ends today: "1w" on 22 Dec starts 16 Dec; "1m" starts 23 Nov. */
export function lookbackStart(period: LookbackPeriod, today: IsoDate): IsoDate {
  if (period === "1w") return addDays(today, -6);
  return addDays(monthsBefore(today, Number(period[0])), 1);
}

export type LookbackRange = { period: LookbackPeriod; from: IsoDate; to: IsoDate };

/** The dates a list shows for its ?period=: that "Last …" period, or `fallback` when it is missing or unknown. */
export function lookbackRange(period: unknown, today: IsoDate, fallback: LookbackPeriod): LookbackRange {
  const chosen = isLookbackPeriod(period) ? period : fallback;
  return { period: chosen, from: lookbackStart(chosen, today), to: today };
}
