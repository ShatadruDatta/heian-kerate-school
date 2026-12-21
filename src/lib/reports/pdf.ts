import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import { ageOn, dateLabel, shortMonthLabel } from "@/lib/dates";
import { statusLabel } from "@/lib/demo/finance";
import { formatINR, percent } from "@/lib/format";
import { invoiceFilterPairs, invoiceSummary, type InvoiceReport } from "./invoices";
import { localMobile, missedLabel, overdueSummary, type OverdueReport } from "./overdue";
import { receiptFilterPairs, receiptSummary, type ReceiptReport } from "./receipts";
import { statusWord, studentFilterPairs, studentSummary, type StudentReport } from "./students";
import type { SchoolReports } from "./types";

/** Inter for text and figures (it has the ₹ glyph); Barlow Condensed for headings, as on the site. */
export type ReportFonts = { regular: Uint8Array; bold: Uint8Array; display: Uint8Array };

const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const C = { ink: hex("#201e1b"), warm: hex("#695d50"), vermilion: hex("#af2d1d"), sand: hex("#ebddcb"), paper: hex("#f5ebdd"), washi: hex("#d9cabb"), ochre: hex("#815512") };

// A4 in points, with 48pt side margins.
const A4 = { short: 595.28, long: 841.89 };
const LEFT = 48;
const BOTTOM = 64;
const ROW = 21;

type Column = { header: string; width: number; align?: "right" };
type TableRow = { cells: string[]; bold?: boolean; fill?: RGB; indent?: number };

/**
 * A new A4 export with the school's title block, and the pieces each export is drawn from:
 * sections, tables that carry their header onto each new page, and monthly bars. finish() adds
 * "Page i of n" to every page and returns the file.
 */
async function startPdf(fonts: ReportFonts, o: { title: string; heading: string; intro: string; footer: string; landscape?: boolean }) {
  const [W, H] = o.landscape ? [A4.long, A4.short] : [A4.short, A4.long];
  const RIGHT = W - LEFT;
  const TOP = H - 56;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  // Embedded whole: pdf-lib's subsetting drops most of Inter's letters ("Dum Dum" prints as "u u").
  const [regular, bold, display] = await Promise.all([doc.embedFont(fonts.regular), doc.embedFont(fonts.bold), doc.embedFont(fonts.display)]);
  doc.setTitle(o.title);
  doc.setAuthor("HEIAN Karate School");
  doc.setCreator("HEIAN Admin portal");

  let page: PDFPage = doc.addPage([W, H]);
  let y = TOP;
  const text = (value: string, x: number, size: number, font: PDFFont = regular, color: RGB = C.ink) => page.drawText(value, { x, y, size, font, color });
  const fit = (value: string, font: PDFFont, size: number, max: number) => {
    if (font.widthOfTextAtSize(value, size) <= max) return value;
    let cut = value;
    while (cut.length > 1 && font.widthOfTextAtSize(`${cut}…`, size) > max) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  };
  /** Start a new page when fewer than `height` points are left above the footer. */
  const room = (height: number) => {
    if (y - height >= BOTTOM) return false;
    page = doc.addPage([W, H]);
    y = TOP;
    return true;
  };

  // Title block.
  text("HEIAN Karate School", LEFT, 9, bold, C.vermilion);
  y -= 34;
  text(o.heading, LEFT, 32, display);
  y -= 20;
  text(o.intro, LEFT, 10.5, regular, C.warm);
  y -= 34;

  return {
    /** The width tables share out between their columns. */
    width: RIGHT - LEFT,

    section(title: string, description: string, sample = false) {
      room(90);
      text(title, LEFT, 17, display);
      if (sample) text("Sample data", RIGHT - bold.widthOfTextAtSize("Sample data", 8.5), 8.5, bold, C.ochre);
      y -= 15;
      text(description, LEFT, 9, regular, C.warm);
      y -= 14;
    },

    /** "Centre: Dum Dum   Batch: All batches", labels in bold. */
    labelled(pairs: [label: string, value: string][]) {
      let x = LEFT;
      for (const [label, value] of pairs) {
        text(`${label}:`, x, 9.5, bold, C.warm);
        x += bold.widthOfTextAtSize(`${label}:`, 9.5) + 4;
        text(value, x, 9.5);
        x += regular.widthOfTextAtSize(value, 9.5) + 22;
      }
      y -= 30;
    },

    line(value: string) {
      room(20);
      text(value, LEFT, 9.5, regular, C.warm);
      y -= 20;
    },

    table(columns: Column[], rows: TableRow[]) {
      const drawHeader = () => {
        page.drawRectangle({ x: LEFT, y: y - ROW, width: RIGHT - LEFT, height: ROW, color: C.sand });
        let x = LEFT;
        for (const c of columns) {
          const w = bold.widthOfTextAtSize(c.header, 8.5);
          page.drawText(c.header, { x: c.align === "right" ? x + c.width - 8 - w : x + 8, y: y - 14, size: 8.5, font: bold, color: C.ink });
          x += c.width;
        }
        y -= ROW;
      };
      drawHeader();
      for (const row of rows) {
        if (room(ROW)) drawHeader();
        if (row.fill) page.drawRectangle({ x: LEFT, y: y - ROW, width: RIGHT - LEFT, height: ROW, color: row.fill });
        let x = LEFT;
        row.cells.forEach((cell, i) => {
          const c = columns[i];
          const font = row.bold ? bold : regular;
          const indent = i === 0 ? (row.indent ?? 0) : 0;
          const value = fit(cell, font, 9, c.width - 16 - indent);
          const w = font.widthOfTextAtSize(value, 9);
          page.drawText(value, { x: c.align === "right" ? x + c.width - 8 - w : x + 8 + indent, y: y - 14, size: 9, font, color: C.ink });
          x += c.width;
        });
        page.drawLine({ start: { x: LEFT, y: y - ROW }, end: { x: RIGHT, y: y - ROW }, thickness: 0.5, color: C.washi });
        y -= ROW;
      }
      y -= 28;
    },

    /** One bar per month, as on the page: label, bar scaled to the largest month, figure. */
    bars(rows: { label: string; value: number; figure: string }[]) {
      const max = Math.max(1, ...rows.map((b) => b.value));
      const trackX = LEFT + 56;
      const trackW = RIGHT - 150 - trackX;
      y -= 8;
      for (const b of rows) {
        room(20);
        text(b.label, LEFT, 9, bold);
        page.drawRectangle({ x: trackX, y: y - 2, width: trackW, height: 10, color: C.sand });
        page.drawRectangle({ x: trackX, y: y - 2, width: (b.value / max) * trackW, height: 10, color: C.ink });
        text(b.figure, RIGHT - regular.widthOfTextAtSize(b.figure, 9), 9);
        y -= 20;
      }
      y -= 20;
    },

    /** Footer on every page, once the page count is known. */
    finish() {
      const pages = doc.getPages();
      pages.forEach((p, i) => {
        const right = `Page ${i + 1} of ${pages.length}`;
        p.drawLine({ start: { x: LEFT, y: 44 }, end: { x: RIGHT, y: 44 }, thickness: 0.5, color: C.washi });
        p.drawText(o.footer, { x: LEFT, y: 30, size: 8, font: regular, color: C.warm });
        p.drawText(right, { x: RIGHT - regular.widthOfTextAtSize(right, 8), y: 30, size: 8, font: regular, color: C.warm });
      });
      return doc.save();
    },
  };
}

/** The Reports page as an A4 PDF: the three reports in order, page numbers in the footer. */
export async function reportsToPdf(r: SchoolReports, fonts: ReportFonts): Promise<Uint8Array> {
  const pdf = await startPdf(fonts, {
    title: "HEIAN Karate School reports",
    heading: "Reports",
    intro: `Students, attendance and fees across the school. Made on ${dateLabel(r.today)}.`,
    footer: `HEIAN Karate School · Reports · ${dateLabel(r.today)}`,
  });

  pdf.section("Attendance by centre and batch", `${dateLabel(r.attendanceFrom)} to ${dateLabel(r.attendanceTo)}, from saved registers.`);
  pdf.table(
    [
      { header: "Centre and batch", width: 223 },
      { header: "Students", width: 80, align: "right" },
      { header: "Registers", width: 80, align: "right" },
      { header: "Attendance", width: pdf.width - 383, align: "right" },
    ],
    r.attendance.map((a) => ({
      cells: [
        a.kind === "centre" ? a.centre : `${a.batch}${a.inactive ? " (inactive)" : ""}`,
        String(a.students),
        String(a.registers),
        percent(a.present, a.marked),
      ],
      bold: a.kind === "centre",
      fill: a.kind === "centre" ? C.paper : undefined,
      indent: a.kind === "batch" ? 14 : 0,
    })),
  );

  pdf.section("New students by month", "From admission dates on student records.");
  pdf.bars(r.admissions.map((m) => ({ label: m.label, value: m.students, figure: String(m.students) })));

  pdf.section("Fees collected by month", "Paid invoices for each month's fees.", true);
  pdf.bars(r.collections.map((m) => ({ label: m.label, value: m.collected, figure: `${formatINR(m.collected)} · ${percent(m.paid, m.issued)} paid` })));

  return pdf.finish();
}

/**
 * The Overdue accounts list as a landscape A4 PDF, to print for the office or attach to a message:
 * the filters it was made with, the totals, then one row per account with the guardian to call.
 */
export async function overdueToPdf(r: OverdueReport, fonts: ReportFonts): Promise<Uint8Array> {
  const pdf = await startPdf(fonts, {
    title: "HEIAN Karate School overdue accounts",
    heading: "Overdue accounts",
    intro: `Families with unpaid invoices past the 15th. Made on ${dateLabel(r.today)}.`,
    footer: `HEIAN Karate School · Overdue accounts · ${dateLabel(r.today)}`,
    landscape: true,
  });

  pdf.labelled([
    ["Centre", r.filters.centre],
    ["Batch", r.filters.batch],
    ["Months missed", r.filters.missed],
  ]);
  pdf.section("Accounts", overdueSummary(r), true);
  if (r.accounts.length) {
    pdf.table(
      [
        { header: "Student", width: 150 },
        { header: "Centre and batch", width: 170 },
        { header: "Missed", width: 74 },
        { header: "Late fee", width: 60, align: "right" },
        { header: "Outstanding", width: 80, align: "right" },
        { header: "Guardian", width: 112 },
        { header: "Mobile", width: pdf.width - 646 },
      ],
      r.accounts.map((a) => ({
        cells: [
          a.student,
          [a.centre, a.batch].filter(Boolean).join(" · "),
          missedLabel(a),
          formatINR(a.lateFee),
          formatINR(a.outstanding),
          a.guardian ?? "—",
          a.mobile ?? "—",
        ],
      })),
    );
  } else {
    pdf.line("Change the filters on the Overdue accounts page to list other accounts.");
  }

  return pdf.finish();
}

/**
 * The Invoices list as a landscape A4 PDF: the filters it was made with, the totals, then every
 * matching invoice (all pages of the on-screen list).
 */
export async function invoicesToPdf(r: InvoiceReport, fonts: ReportFonts): Promise<Uint8Array> {
  const pdf = await startPdf(fonts, {
    title: "HEIAN Karate School invoices",
    heading: "Invoices",
    intro: `Monthly training invoices, issued on the 1st and due by the 15th. Made on ${dateLabel(r.today)}.`,
    footer: `HEIAN Karate School · Invoices · ${dateLabel(r.today)}`,
    landscape: true,
  });

  pdf.labelled(invoiceFilterPairs(r));
  pdf.section(r.filters.month, invoiceSummary(r), true);
  if (r.invoices.length) {
    pdf.table(
      [
        { header: "Invoice", width: 118 },
        { header: "Student", width: 134 },
        { header: "Centre and batch", width: 142 },
        { header: "Due", width: 76 },
        { header: "Late fee", width: 56, align: "right" },
        { header: "Total", width: 66, align: "right" },
        { header: "Status", width: 70 },
        { header: "Paid on", width: pdf.width - 662 },
      ],
      r.invoices.map((i) => ({
        cells: [
          i.number,
          i.student.name,
          [i.student.centre, i.student.batch].filter(Boolean).join(" · "),
          dateLabel(i.dueOn),
          i.penalty ? formatINR(i.penalty) : "—",
          formatINR(i.total),
          statusLabel(i.status),
          i.paidOn ? dateLabel(i.paidOn) : "—",
        ],
      })),
    );
  } else {
    pdf.line("Change the filters on the Invoices page to list other invoices.");
  }

  return pdf.finish();
}

/** The Receipts list as a landscape A4 PDF: the filters, the total, then every matching receipt, newest first. */
export async function receiptsToPdf(r: ReceiptReport, fonts: ReportFonts): Promise<Uint8Array> {
  const pdf = await startPdf(fonts, {
    title: "HEIAN Karate School receipts",
    heading: "Receipts",
    intro: `Every receipt issued, newest first. Made on ${dateLabel(r.today)}.`,
    footer: `HEIAN Karate School · Receipts · ${dateLabel(r.today)}`,
    landscape: true,
  });

  pdf.labelled(receiptFilterPairs(r));
  pdf.section(r.oneMonth ? `Paid in ${r.filters.month}` : "All receipts", receiptSummary(r), true);
  if (r.receipts.length) {
    pdf.table(
      [
        { header: "Receipt", width: 118 },
        { header: "Paid on", width: 80 },
        { header: "Student", width: 136 },
        { header: "Centre and batch", width: 140 },
        { header: "For", width: 70 },
        { header: "Method", width: 134 },
        { header: "Amount", width: pdf.width - 678, align: "right" },
      ],
      r.receipts.map((p) => ({
        cells: [
          p.receipt ?? "—",
          p.paidOn ? dateLabel(p.paidOn) : "—",
          p.student.name,
          [p.student.centre, p.student.batch].filter(Boolean).join(" · "),
          shortMonthLabel(p.period),
          p.channel ?? "—",
          formatINR(p.total),
        ],
      })),
    );
  } else {
    pdf.line("Change the filters on the Receipts page to list other receipts.");
  }

  return pdf.finish();
}

/** The Students list as a landscape A4 PDF: the filters, then every matching student with the guardian to call. */
export async function studentsToPdf(r: StudentReport, fonts: ReportFonts): Promise<Uint8Array> {
  const pdf = await startPdf(fonts, {
    title: "HEIAN Karate School students",
    heading: "Students",
    intro: `Every student at every centre. Made on ${dateLabel(r.today)}.`,
    footer: `HEIAN Karate School · Students · ${dateLabel(r.today)}`,
    landscape: true,
  });

  pdf.labelled(studentFilterPairs(r));
  pdf.section(r.filters.status === "Any status" ? "All students" : r.filters.status, studentSummary(r));
  if (r.students.length) {
    pdf.table(
      [
        { header: "Student", width: 126 },
        { header: "Student ID", width: 100 },
        { header: "Age", width: 36, align: "right" },
        { header: "Centre and batch", width: 146 },
        { header: "Guardian", width: 116 },
        { header: "Mobile", width: 80 },
        { header: "Admitted", width: 76 },
        { header: "Status", width: pdf.width - 680 },
      ],
      r.students.map((s) => ({
        cells: [
          s.name,
          s.code ?? "—",
          String(ageOn(s.dob, r.today)),
          [s.centre?.name, s.batch?.name].filter(Boolean).join(" · ") || "—",
          s.guardian?.name ?? "—",
          s.guardian ? localMobile(s.guardian.phone) : "—",
          s.admittedOn ? dateLabel(s.admittedOn) : "—",
          statusWord(s.status),
        ],
      })),
    );
  } else {
    pdf.line("Change the filters on the Students page to list other students.");
  }

  return pdf.finish();
}
