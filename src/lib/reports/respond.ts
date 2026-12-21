import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReportFonts } from "./pdf";
import { EXPORT_FORMATS, type ExportFormat } from "./types";

// The PDF fonts. next.config.ts traces this folder into every export route.
const FONTS = path.join(process.cwd(), "src/lib/reports/fonts");

export async function readReportFonts(): Promise<ReportFonts> {
  const [regular, bold, display] = await Promise.all(
    ["Inter-Regular.ttf", "Inter-Bold.ttf", "BarlowCondensed-Bold.ttf"].map((f) => readFile(path.join(FONTS, f))),
  );
  return { regular, bold, display };
}

/** An export as a download: never cached, since it holds families' names and balances. */
export function downloadResponse(body: BodyInit, format: ExportFormat, fileName: string): Response {
  return new Response(body, {
    headers: {
      "Content-Type": EXPORT_FORMATS[format].type,
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
