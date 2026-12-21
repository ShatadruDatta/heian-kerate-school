import { receiptsToCsv } from "@/lib/reports/csv";
import { receiptsToPdf } from "@/lib/reports/pdf";
import { buildReceiptReport } from "@/lib/reports/receipts-data";
import { downloadResponse, readReportFonts } from "@/lib/reports/respond";
import { exportFileName, isExportFormat } from "@/lib/reports/types";
import { receiptsToXlsx } from "@/lib/reports/xlsx";

/**
 * GET /admin/receipts/export?format=xlsx|csv|pdf[&q=&centre=&batch=&month=]: the Receipts list as
 * a download, with the page's filters. Super Admin only: buildReceiptReport() checks the session
 * through getAdminScope(), like the page itself.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = params.get("format");
  if (!isExportFormat(format)) return new Response("Choose Excel, CSV or PDF.", { status: 400 });

  const report = await buildReceiptReport(Object.fromEntries(["q", "centre", "batch", "month"].map((k) => [k, params.get(k)])));
  const body =
    format === "csv"
      ? receiptsToCsv(report)
      : format === "xlsx"
        ? new Uint8Array(await receiptsToXlsx(report))
        : new Uint8Array(await receiptsToPdf(report, await readReportFonts()));
  return downloadResponse(body, format, exportFileName("receipts", report.today, format));
}
