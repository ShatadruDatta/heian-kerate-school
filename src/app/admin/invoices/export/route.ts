import { invoicesToCsv } from "@/lib/reports/csv";
import { buildInvoiceReport } from "@/lib/reports/invoices-data";
import { invoicesToPdf } from "@/lib/reports/pdf";
import { downloadResponse, readReportFonts } from "@/lib/reports/respond";
import { exportFileName, isExportFormat } from "@/lib/reports/types";
import { invoicesToXlsx } from "@/lib/reports/xlsx";

/**
 * GET /admin/invoices/export?format=xlsx|csv|pdf[&q=&month=&centre=&batch=&status=]: the Invoices
 * list as a download, with the page's filters. Super Admin only: buildInvoiceReport() checks the
 * session through getAdminScope(), like the page itself.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = params.get("format");
  if (!isExportFormat(format)) return new Response("Choose Excel, CSV or PDF.", { status: 400 });

  const report = await buildInvoiceReport(Object.fromEntries(["q", "month", "centre", "batch", "status"].map((k) => [k, params.get(k)])));
  const body =
    format === "csv"
      ? invoicesToCsv(report)
      : format === "xlsx"
        ? new Uint8Array(await invoicesToXlsx(report))
        : new Uint8Array(await invoicesToPdf(report, await readReportFonts()));
  return downloadResponse(body, format, exportFileName("invoices", report.today, format));
}
