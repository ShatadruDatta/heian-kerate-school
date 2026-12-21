import { studentsToCsv } from "@/lib/reports/csv";
import { studentsToPdf } from "@/lib/reports/pdf";
import { downloadResponse, readReportFonts } from "@/lib/reports/respond";
import { buildStudentReport } from "@/lib/reports/students-data";
import { exportFileName, isExportFormat } from "@/lib/reports/types";
import { studentsToXlsx } from "@/lib/reports/xlsx";

/**
 * GET /admin/students/export?format=xlsx|csv|pdf[&q=&centre=&batch=&status=]: the Students list as
 * a download, with the page's filters. Super Admin only: buildStudentReport() checks the session
 * through getAdminScope(), like the page itself.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = params.get("format");
  if (!isExportFormat(format)) return new Response("Choose Excel, CSV or PDF.", { status: 400 });

  const report = await buildStudentReport(Object.fromEntries(["q", "centre", "batch", "status"].map((k) => [k, params.get(k)])));
  const body =
    format === "csv"
      ? studentsToCsv(report)
      : format === "xlsx"
        ? new Uint8Array(await studentsToXlsx(report))
        : new Uint8Array(await studentsToPdf(report, await readReportFonts()));
  return downloadResponse(body, format, exportFileName("students", report.today, format));
}
