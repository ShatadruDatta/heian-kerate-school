import "server-only";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { getAdminScope, listLedgers, listSchoolBatches } from "@/lib/data/school";
import { monthLabel } from "@/lib/dates";
import { filterReceipts, receiptMonth, type ReceiptReport } from "./receipts";

const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);

/**
 * The Receipts list for an export, narrowed by the page's own filters (?q=, ?centre=, ?batch=,
 * ?month=) so the file holds every receipt the Super Admin was looking at, across all pages of the
 * list. Super Admin only: getAdminScope() checks the session, as on the page.
 */
export async function buildReceiptReport(params: { q?: unknown; centre?: unknown; batch?: unknown; month?: unknown }): Promise<ReceiptReport> {
  const [{ today }, ledgers, { centres, batches }] = await Promise.all([getAdminScope(), listLedgers(), listSchoolBatches()]);
  const { centre, batch } = centreAndBatch(batches, text(params.centre), text(params.batch));
  const month = receiptMonth(params.month, today);
  const search = text(params.q)?.trim() || null;

  return {
    today,
    filters: {
      centre: centre ? (centres.find((c) => c.code.toLowerCase() === centre)?.name ?? centre) : "All centres",
      batch: batch?.name ?? "All batches",
      month: month ? monthLabel(month) : "All months",
      search,
    },
    oneMonth: Boolean(month),
    receipts: filterReceipts(ledgers, { centre, batchId: batch?.id, month, search: search ?? undefined }),
  };
}
