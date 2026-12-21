import { monthsOfYear, type IsoDate } from "@/lib/dates";
import { paymentsFor, type Ledger, type PaymentRow } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

/** The Month paid menu: January to December of this year. */
export const receiptMonths = (today: IsoDate) => monthsOfYear(today.slice(0, 4));

/** The ?month= chosen, if it is one of the menu's months; otherwise every month. */
export const receiptMonth = (value: unknown, today: IsoDate) => receiptMonths(today).find((m) => m === value);

/**
 * Receipts at a centre (its code, lower case) and batch, paid in a month, matching a search on
 * receipt number, student name or ID, newest first. A receipt belongs to the month it was paid in,
 * as on Collections. The Receipts page and its exports both list receipts through this.
 */
export function filterReceipts(
  ledgers: Ledger[],
  o: { centre?: string; batchId?: string; month?: string; search?: string },
): PaymentRow[] {
  const q = o.search?.trim().toLowerCase();
  return paymentsFor(ledgers).filter(
    (p) =>
      (!o.centre || p.student.centreCode?.toLowerCase() === o.centre) &&
      (!o.batchId || p.student.batchId === o.batchId) &&
      (!o.month || p.paidOn?.startsWith(o.month)) &&
      (!q || (p.receipt ?? "").toLowerCase().includes(q) || p.student.name.toLowerCase().includes(q) || (p.student.code ?? "").toLowerCase().includes(q)),
  );
}

export type ReceiptReport = {
  today: IsoDate;
  /** The page's filters as they read on screen: "Dum Dum", "All batches", "November 2026". */
  filters: { centre: string; batch: string; month: string; search: string | null };
  /** True when a month was chosen, so the file can say "Paid in November 2026". */
  oneMonth: boolean;
  receipts: PaymentRow[];
};

export const receiptsTotal = (r: ReceiptReport) => r.receipts.reduce((n, p) => n + p.total, 0);

/** "65 receipts totalling ₹52,060, newest first." */
export function receiptSummary(r: ReceiptReport): string {
  const n = r.receipts.length;
  if (!n) return "No receipts match these filters.";
  return `${n === 1 ? "1 receipt" : `${n} receipts`} totalling ${formatINR(receiptsTotal(r))}, newest first.`;
}

/** The filters as labelled pairs, for the top of each file. The search appears only when there was one. */
export const receiptFilterPairs = (r: ReceiptReport): [string, string][] => [
  ["Centre", r.filters.centre],
  ["Batch", r.filters.batch],
  ["Month paid", r.filters.month],
  ...(r.filters.search ? ([["Search", r.filters.search]] as [string, string][]) : []),
];
