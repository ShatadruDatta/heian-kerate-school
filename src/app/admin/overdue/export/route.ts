import { overdueToCsv } from "@/lib/reports/csv";
import { buildOverdueReport } from "@/lib/reports/overdue-data";
import { overdueToPdf } from "@/lib/reports/pdf";
import { downloadResponse, readReportFonts } from "@/lib/reports/respond";
import { exportFileName, isExportFormat } from "@/lib/reports/types";
import { overdueToXlsx } from "@/lib/reports/xlsx";

/**
 * GET /admin/overdue/export?format=xlsx|csv|pdf[&centre=&batch=&missed=]: the Overdue accounts list
 * as a download, with the page's filters. Super Admin only: buildOverdueReport() checks the session
 * through getAdminScope(), like the page itself.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = params.get("format");
  if (!isExportFormat(format)) return new Response("Choose Excel, CSV or PDF.", { status: 400 });

  const report = await buildOverdueReport({ centre: params.get("centre"), batch: params.get("batch"), missed: params.get("missed") });
  const body =
    format === "csv"
      ? overdueToCsv(report)
      : format === "xlsx"
        ? new Uint8Array(await overdueToXlsx(report))
        : new Uint8Array(await overdueToPdf(report, await readReportFonts()));
  return downloadResponse(body, format, exportFileName("overdue-accounts", report.today, format));
}
