import { shortMonthLabel, type IsoDate } from "@/lib/dates";
import type { Ledger } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

/** The tiles, and the Months missed menu that mirrors them. Three or more months missed is frozen. */
export const OVERDUE_BANDS = [
  { value: "1", label: "1 month missed", months: 1 },
  { value: "2", label: "2 months missed", months: 2 },
  { value: "frozen", label: "Frozen", months: 3 },
] as const;

export type OverdueBand = (typeof OVERDUE_BANDS)[number];

export const bandFor = (value: unknown): OverdueBand | undefined => OVERDUE_BANDS.find((b) => b.value === value);

/**
 * The overdue accounts at a centre (its code, lower case) and batch, most months missed first,
 * then the largest balance. The Overdue page and its exports both list accounts through this.
 */
export function overdueLedgers(ledgers: Ledger[], centre: string | undefined, batchId: string | undefined): Ledger[] {
  return ledgers
    .filter((l) => l.missedMonths > 0)
    .filter((l) => !centre || l.student.centreCode?.toLowerCase() === centre)
    .filter((l) => !batchId || l.student.batchId === batchId)
    .sort((a, b) => b.missedMonths - a.missedMonths || b.outstanding - a.outstanding);
}

export const inBand = (ledgers: Ledger[], band: OverdueBand) => ledgers.filter((l) => Math.min(l.missedMonths, 3) === band.months);

/** "Frozen", "2 months", "1 month": the Missed column, on the page and in the files. */
export const missedLabel = (a: { missedMonths: number; frozen: boolean }) =>
  a.frozen ? "Frozen" : `${a.missedMonths} month${a.missedMonths > 1 ? "s" : ""}`;

/**
 * "+919000000003" -> "90000 00003". Written without the +91 so a spreadsheet opening the CSV
 * reads it as text, not as a sum.
 */
export function localMobile(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `${m[1]} ${m[2]}` : e164;
}

export type OverdueAccount = {
  student: string;
  code: string | null;
  centre: string | null;
  batch: string | null;
  missedMonths: number;
  frozen: boolean;
  /** "Oct 2026", oldest first. */
  unpaidMonths: string[];
  lateFee: number;
  outstanding: number;
  guardian: string | null;
  mobile: string | null;
};

export type OverdueReport = {
  today: IsoDate;
  /** The page's three filters as they read on screen: "Dum Dum", "All batches", "Frozen". */
  filters: { centre: string; batch: string; missed: string };
  accounts: OverdueAccount[];
};

export function overdueAccount(l: Ledger, guardian: { name: string; phone: string } | null | undefined): OverdueAccount {
  return {
    student: l.student.name,
    code: l.student.code,
    centre: l.student.centre,
    batch: l.student.batch,
    missedMonths: l.missedMonths,
    frozen: l.frozen,
    unpaidMonths: l.unpaid
      .map((i) => i.period)
      .sort()
      .map(shortMonthLabel),
    lateFee: l.penalty,
    outstanding: l.outstanding,
    guardian: guardian?.name ?? null,
    mobile: guardian ? localMobile(guardian.phone) : null,
  };
}

export const overdueTotals = (r: OverdueReport) => ({
  accounts: r.accounts.length,
  outstanding: r.accounts.reduce((n, a) => n + a.outstanding, 0),
  lateFees: r.accounts.reduce((n, a) => n + a.lateFee, 0),
});

/** "31 accounts owe ₹41,960, including ₹620 in late fees." */
export function overdueSummary(r: OverdueReport): string {
  const t = overdueTotals(r);
  if (!t.accounts) return "No overdue accounts match these filters.";
  const who = t.accounts === 1 ? "1 account owes" : `${t.accounts} accounts owe`;
  return `${who} ${formatINR(t.outstanding)}, including ${formatINR(t.lateFees)} in late fees.`;
}
