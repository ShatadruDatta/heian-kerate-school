import "server-only";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { getAdminScope, listLedgers, listSchoolBatches } from "@/lib/data/school";
import { monthLabel } from "@/lib/dates";
import { invoiceMonth, invoicesInMonth, invoiceStatusFor, type InvoiceReport } from "./invoices";

const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);

/**
 * The Invoices list for an export, narrowed by the page's own filters (?q=, ?month=, ?centre=,
 * ?batch=, ?status=) so the file holds every invoice the Super Admin was looking at, across all
 * pages of the list. Super Admin only: getAdminScope() checks the session, as on the page.
 */
export async function buildInvoiceReport(params: { q?: unknown; month?: unknown; centre?: unknown; batch?: unknown; status?: unknown }): Promise<InvoiceReport> {
  const [{ today }, ledgers, { centres, batches }] = await Promise.all([getAdminScope(), listLedgers(), listSchoolBatches()]);
  const month = invoiceMonth(params.month, today);
  const { centre, batch } = centreAndBatch(batches, text(params.centre), text(params.batch));
  const status = invoiceStatusFor(params.status);
  const search = text(params.q)?.trim() || null;
  const inMonth = invoicesInMonth(ledgers, { month, centre, batchId: batch?.id, search: search ?? undefined });

  return {
    today,
    filters: {
      month: monthLabel(month),
      centre: centre ? (centres.find((c) => c.code.toLowerCase() === centre)?.name ?? centre) : "All centres",
      batch: batch?.name ?? "All batches",
      status: status?.label ?? "Any status",
      search,
    },
    invoices: status ? inMonth.filter((i) => status.statuses.includes(i.status)) : inMonth,
  };
}
