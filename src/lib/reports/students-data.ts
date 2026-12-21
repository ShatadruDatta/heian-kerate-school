import "server-only";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { getAdminScope, listSchoolBatches, listSchoolStudents } from "@/lib/data/school";
import { filterStudents, studentStatus, studentStatusLabel, type StudentReport } from "./students";

const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);

/**
 * The Students list for an export, narrowed by the page's own filters (?q=, ?centre=, ?batch=,
 * ?status=) so the file holds every student the Super Admin was looking at, across all pages of
 * the list. Super Admin only: getAdminScope() checks the session, as on the page.
 */
export async function buildStudentReport(params: { q?: unknown; centre?: unknown; batch?: unknown; status?: unknown }): Promise<StudentReport> {
  const [{ today }, all, { centres, batches }] = await Promise.all([getAdminScope(), listSchoolStudents(), listSchoolBatches()]);
  const { centre, batch } = centreAndBatch(batches, text(params.centre), text(params.batch));
  const status = studentStatus(params.status);
  const search = text(params.q)?.trim() || null;

  return {
    today,
    filters: {
      centre: centre ? (centres.find((c) => c.code.toLowerCase() === centre)?.name ?? centre) : "All centres",
      batch: batch?.name ?? "All batches",
      status: studentStatusLabel(status),
      search,
    },
    students: filterStudents(all, { status, centre, batchId: batch?.id, search: search ?? undefined, today }),
  };
}
