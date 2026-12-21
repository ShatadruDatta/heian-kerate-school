import { reportsToCsv } from "@/lib/reports/csv";
import { buildReports } from "@/lib/reports/data";
import { reportsToPdf } from "@/lib/reports/pdf";
import { downloadResponse, readReportFonts } from "@/lib/reports/respond";
import { exportFileName, isExportFormat } from "@/lib/reports/types";
import { reportsToXlsx } from "@/lib/reports/xlsx";

/**
 * GET /admin/reports/export?format=xlsx|csv|pdf[&from=&to=]: the Reports page as a download. Super Admin only:
 * buildReports() checks the session through getAdminScope(), like the page itself.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = params.get("format");
  if (!isExportFormat(format)) return new Response("Choose Excel, CSV or PDF.", { status: 400 });

  // The same From and To as the page, so the file matches what the Super Admin was looking at.
  const reports = await buildReports({ from: params.get("from"), to: params.get("to") });
  const body =
    format === "csv"
      ? reportsToCsv(reports)
      : format === "xlsx"
        ? new Uint8Array(await reportsToXlsx(reports))
        : new Uint8Array(await reportsToPdf(reports, await readReportFonts()));
  return downloadResponse(body, format, exportFileName("reports", reports.today, format));
}
