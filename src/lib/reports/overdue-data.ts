import "server-only";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { getAdminScope, listLedgers, listSchoolBatches, listSchoolStudents } from "@/lib/data/school";
import { bandFor, inBand, overdueAccount, overdueLedgers, type OverdueReport } from "./overdue";

const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);

/**
 * The Overdue accounts list for an export, narrowed by the page's own filters (?centre=, ?batch=,
 * ?missed=) so the file holds exactly the accounts the Super Admin was looking at. Super Admin
 * only: getAdminScope() checks the session, as on the page.
 */
export async function buildOverdueReport(params: { centre?: unknown; batch?: unknown; missed?: unknown }): Promise<OverdueReport> {
  const [{ today }, ledgers, students, { centres, batches }] = await Promise.all([getAdminScope(), listLedgers(), listSchoolStudents(), listSchoolBatches()]);
  const { centre, batch } = centreAndBatch(batches, text(params.centre), text(params.batch));
  const band = bandFor(params.missed);
  const overdue = overdueLedgers(ledgers, centre, batch?.id);
  const guardians = new Map(students.map((s) => [s.id, s.guardian]));

  return {
    today,
    filters: {
      centre: centre ? (centres.find((c) => c.code.toLowerCase() === centre)?.name ?? centre) : "All centres",
      batch: batch?.name ?? "All batches",
      missed: band?.label ?? "All overdue",
    },
    accounts: (band ? inBand(overdue, band) : overdue).map((l) => overdueAccount(l, guardians.get(l.student.id))),
  };
}
