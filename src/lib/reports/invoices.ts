import type { IsoDate } from "@/lib/dates";
import { statusLabel, type Invoice, type InvoiceStatus, type Ledger } from "@/lib/demo/finance";
import type { StudentRef } from "@/lib/demo/core";
import { formatINR } from "@/lib/format";

/** The Status menu. "Open" is everything not yet paid, the same invoices the Open tile counts. */
export const INVOICE_STATUS_FILTERS: { value: string; label: string; statuses: InvoiceStatus[] }[] = [
  { value: "paid", label: statusLabel("paid"), statuses: ["paid"] },
  { value: "open", label: "Open", statuses: ["due", "overdue", "frozen"] },
  ...(["due", "overdue", "frozen"] as const).map((s) => ({ value: s, label: statusLabel(s), statuses: [s] })),
];

export const invoiceStatusFor = (value: unknown) => INVOICE_STATUS_FILTERS.find((f) => f.value === value);

/** The ?month= the page and its export show: "2026-11", or this month when missing or malformed. */
export const invoiceMonth = (value: unknown, today: IsoDate) => (typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : today.slice(0, 7));

export type InvoiceWithStudent = Invoice & { student: StudentRef };

/**
 * One month's invoices at a centre (its code, lower case) and batch, matching a search on student
 * name or ID, in invoice-number order. The Invoices page and its exports both list invoices
 * through this; the Status filter is applied after, since the tiles count the whole month.
 */
export function invoicesInMonth(
  ledgers: Ledger[],
  o: { month: string; centre?: string; batchId?: string; search?: string },
): InvoiceWithStudent[] {
  const q = o.search?.trim().toLowerCase();
  return ledgers
    .filter((l) => !o.centre || l.student.centreCode?.toLowerCase() === o.centre)
    .filter((l) => !o.batchId || l.student.batchId === o.batchId)
    .filter((l) => !q || l.student.name.toLowerCase().includes(q) || (l.student.code ?? "").toLowerCase().includes(q))
    .flatMap((l) => l.invoices.filter((i) => i.period === o.month).map((i) => ({ ...i, student: l.student })))
    .sort((a, b) => a.number.localeCompare(b.number));
}

export type InvoiceReport = {
  today: IsoDate;
  /** The page's filters as they read on screen: "November 2026", "Dum Dum", "All batches", "Paid". */
  filters: { month: string; centre: string; batch: string; status: string; search: string | null };
  invoices: InvoiceWithStudent[];
};

export const invoiceTotals = (r: InvoiceReport) => {
  const sum = (list: InvoiceWithStudent[]) => list.reduce((n, i) => n + i.total, 0);
  const paid = r.invoices.filter((i) => i.status === "paid");
  return { count: r.invoices.length, total: sum(r.invoices), paid: sum(paid), open: sum(r.invoices.filter((i) => i.status !== "paid")) };
};

/** "40 invoices totalling ₹29,830: ₹26,830 paid, ₹3,000 open." */
export function invoiceSummary(r: InvoiceReport): string {
  const t = invoiceTotals(r);
  if (!t.count) return "No invoices match these filters.";
  return `${t.count === 1 ? "1 invoice" : `${t.count} invoices`} totalling ${formatINR(t.total)}: ${formatINR(t.paid)} paid, ${formatINR(t.open)} open.`;
}

/** The filters as labelled pairs, for the top of each file. The search appears only when there was one. */
export const invoiceFilterPairs = (r: InvoiceReport): [string, string][] => [
  ["Month", r.filters.month],
  ["Centre", r.filters.centre],
  ["Batch", r.filters.batch],
  ["Status", r.filters.status],
  ...(r.filters.search ? ([["Search", r.filters.search]] as [string, string][]) : []),
];
