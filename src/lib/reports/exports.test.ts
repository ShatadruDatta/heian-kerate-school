import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { csvField, reportsToCsv } from "./csv";
import { reportsToPdf } from "./pdf";
import { exportFileName, isExportFormat, type SchoolReports } from "./types";
import { reportsToRows, reportsToXlsx } from "./xlsx";

const reports: SchoolReports = {
  today: "2026-12-21",
  attendanceFrom: "2026-10-27",
  attendanceTo: "2026-12-21",
  attendanceCustom: false,
  attendance: [
    { kind: "centre", centre: "Dum Dum", batch: null, students: 40, registers: 32, present: 88, marked: 100 },
    { kind: "batch", centre: "Dum Dum", batch: "Foundation", students: 22, registers: 16, present: 45, marked: 50 },
    { kind: "batch", centre: "Dum Dum", batch: "Junior kata, evening", students: 18, registers: 16, present: 43, marked: 50 },
    { kind: "centre", centre: "Salt Lake", batch: null, students: 0, registers: 0, present: 0, marked: 0 },
    { kind: "batch", centre: "Salt Lake", batch: "Seniors", inactive: true, students: 0, registers: 0, present: 0, marked: 0 },
  ],
  admissions: [{ month: "2026-12", label: "Dec 2026", students: 3 }],
  collections: [{ month: "2026-12", label: "Dec 2026", collected: 52060, paid: 65, issued: 96 }],
};

const fonts = () => {
  const dir = path.join(process.cwd(), "src/lib/reports/fonts");
  const read = (f: string) => new Uint8Array(readFileSync(path.join(dir, f)));
  return { regular: read("Inter-Regular.ttf"), bold: read("Inter-Bold.ttf"), display: read("BarlowCondensed-Bold.ttf") };
};

describe("csvField", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvField("Junior kata, evening")).toBe('"Junior kata, evening"');
    expect(csvField('The "A" batch')).toBe('"The ""A"" batch"');
    expect(csvField("two\nlines")).toBe('"two\nlines"');
    expect(csvField("Dum Dum")).toBe("Dum Dum");
    expect(csvField(88)).toBe("88");
    expect(csvField(null)).toBe("");
  });

  it("stops a name from running as a spreadsheet formula", () => {
    expect(csvField("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvField("+91 batch")).toBe("'+91 batch");
    expect(csvField("@home")).toBe("'@home");
  });
});

describe("reportsToCsv", () => {
  const csv = reportsToCsv(reports);
  const lines = csv.replace(/^\uFEFF/, "").split("\r\n");

  it("starts with a byte-order mark so Excel reads UTF-8", () => {
    expect(csv.startsWith("\uFEFF")).toBe(true);
  });

  it("lists each centre's total, then its batches", () => {
    expect(lines).toContain("Centre,Batch,Students,Registers,Attendance (%)");
    const first = lines.indexOf("Dum Dum,All batches,40,32,88");
    expect(first).toBeGreaterThan(0);
    expect(lines[first + 1]).toBe("Dum Dum,Foundation,22,16,90");
    expect(lines[first + 2]).toBe('Dum Dum,"Junior kata, evening",18,16,86');
    expect(lines).toContain("Salt Lake,All batches,0,0,");
    expect(lines).toContain("Salt Lake,Seniors (inactive),0,0,");
  });

  it("keeps amounts as plain numbers and labels the fees as sample data", () => {
    expect(lines).toContain("3. Fees collected by month,Sample data");
    expect(lines).toContain("Dec 2026,52060,65,96,68");
    expect(lines).toContain("Dec 2026,3");
  });
});

const TITLES = ["1. Attendance by centre and batch", "2. New students by month", "3. Fees collected by month"];

describe("all three reports in both spreadsheet formats", () => {
  it("puts the three reports in the CSV, in the page's order", () => {
    const csv = reportsToCsv(reports);
    const at = TITLES.map((t) => csv.indexOf(`\r\n${t},`));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("puts the three reports on the Excel sheet, in the page's order, with their rows", () => {
    const rows = reportsToRows(reports);
    const text = (row: (typeof rows)[number]) => row.map((c) => (c && typeof c === "object" && "value" in c ? String(c.value ?? "") : String(c ?? ""))).join("|");
    const lines = rows.map(text);
    const at = TITLES.map((t) => lines.indexOf(t));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(lines).toContain("Dum Dum|All batches|40|32|0.88");
    expect(lines).toContain("Dum Dum|Foundation|22|16|0.9");
    expect(lines).toContain("Dec 2026|3");
    expect(lines).toContain("Dec 2026|52060|65|96|0.6770833333333334");
  });
});

describe("reportsToXlsx", () => {
  it("writes an Excel workbook", async () => {
    const file = await reportsToXlsx(reports);
    expect(file.subarray(0, 2).toString()).toBe("PK"); // .xlsx is a zip
    expect(file.length).toBeGreaterThan(3000);
  });
});

describe("reportsToPdf", () => {
  it("writes an A4 PDF with the school's title", async () => {
    const bytes = await reportsToPdf(reports, fonts());
    expect(new TextDecoder().decode(bytes.subarray(0, 5))).toBe("%PDF-");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getTitle()).toBe("HEIAN Karate School reports");
    const { width, height } = doc.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([595, 842]);
  });

  it("adds pages when a table runs long", async () => {
    const many = Array.from({ length: 60 }, (_, i) => ({ ...reports.attendance[1], batch: `Batch ${i + 1}` }));
    const doc = await PDFDocument.load(await reportsToPdf({ ...reports, attendance: [reports.attendance[0], ...many] }, fonts()));
    expect(doc.getPageCount()).toBeGreaterThan(1);
  });
});

describe("export formats", () => {
  it("accepts only Excel, CSV and PDF", () => {
    expect(["xlsx", "csv", "pdf"].every(isExportFormat)).toBe(true);
    expect(isExportFormat("exe")).toBe(false);
    expect(isExportFormat("toString")).toBe(false);
    expect(isExportFormat(null)).toBe(false);
  });

  it("names files after the day they were made", () => {
    expect(exportFileName("reports", "2026-12-21", "pdf")).toBe("heian-reports-2026-12-21.pdf");
    expect(exportFileName("overdue-accounts", "2026-12-21", "csv")).toBe("heian-overdue-accounts-2026-12-21.csv");
  });
});
