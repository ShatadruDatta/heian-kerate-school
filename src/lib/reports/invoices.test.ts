import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import type { Invoice, InvoiceStatus, Ledger } from "@/lib/demo/finance";
import { invoicesToCsv } from "./csv";
import { invoiceFilterPairs, invoiceMonth, invoicesInMonth, invoiceStatusFor, invoiceSummary, type InvoiceReport } from "./invoices";
import { invoicesToPdf } from "./pdf";
import { invoicesToRows, invoicesToXlsx } from "./xlsx";

const invoice = (code: string, period: string, status: InvoiceStatus, penalty = 0): Invoice => ({
  number: `HKS-INV-${period.slice(2, 4)}${period.slice(5, 7)}-${code.slice(-5)}`,
  period,
  issuedOn: `${period}-01`,
  dueOn: `${period}-15`,
  trainingFee: 800,
  penalty,
  total: 800 + penalty,
  status,
  paidOn: status === "paid" ? `${period}-04` : null,
  channel: status === "paid" ? "Razorpay · UPI" : null,
  receipt: status === "paid" ? `HKS-RCP-${period.slice(0, 4)}-${period.slice(5, 7)}${code.slice(-3)}` : null,
});

function ledger(name: string, code: string, centreCode: string, batch: string, invoices: Invoice[]): Ledger {
  return {
    student: { id: name, code, name, dob: "2015-01-01", centre: centreCode === "dd" ? "Dum Dum" : "Lake Town", centreCode: centreCode.toUpperCase(), batch, batchId: batch, admittedOn: "2025-01-01" },
    invoices,
    unpaid: invoices.filter((i) => i.status !== "paid"),
    missedMonths: 0,
    penalty: 0,
    outstanding: 0,
    frozen: false,
    monthlyFee: 800,
  };
}

const ledgers = [
  ledger("Asha Sen", "HKS-2026-00002", "dd", "Foundation", [invoice("HKS-2026-00002", "2026-11", "paid", 10), invoice("HKS-2026-00002", "2026-12", "due")]),
  ledger("Bina Roy", "HKS-2026-00001", "dd", "Junior kata, evening", [invoice("HKS-2026-00001", "2026-11", "overdue")]),
  ledger("Chandra Pal", "HKS-2026-00003", "lt", "Foundation", [invoice("HKS-2026-00003", "2026-11", "paid")]),
];

describe("invoicesInMonth", () => {
  it("lists one month's invoices in number order", () => {
    expect(invoicesInMonth(ledgers, { month: "2026-11" }).map((i) => i.student.name)).toEqual(["Bina Roy", "Asha Sen", "Chandra Pal"]);
    expect(invoicesInMonth(ledgers, { month: "2026-12" }).map((i) => i.student.name)).toEqual(["Asha Sen"]);
  });

  it("narrows to a centre, a batch and a search on name or ID", () => {
    expect(invoicesInMonth(ledgers, { month: "2026-11", centre: "dd" })).toHaveLength(2);
    expect(invoicesInMonth(ledgers, { month: "2026-11", centre: "dd", batchId: "Foundation" }).map((i) => i.student.name)).toEqual(["Asha Sen"]);
    expect(invoicesInMonth(ledgers, { month: "2026-11", search: " chandra " }).map((i) => i.student.name)).toEqual(["Chandra Pal"]);
    expect(invoicesInMonth(ledgers, { month: "2026-11", search: "00001" }).map((i) => i.student.name)).toEqual(["Bina Roy"]);
  });

  it("reads the month and status filters", () => {
    expect(invoiceMonth("2026-11", "2026-12-21")).toBe("2026-11");
    expect(invoiceMonth("2026-13", "2026-12-21")).toBe("2026-12");
    expect(invoiceMonth(undefined, "2026-12-21")).toBe("2026-12");
    expect(invoiceStatusFor("open")?.statuses).toEqual(["due", "overdue", "frozen"]);
    expect(invoiceStatusFor("toString")).toBeUndefined();
  });
});

const report: InvoiceReport = {
  today: "2026-12-21",
  filters: { month: "November 2026", centre: "Dum Dum", batch: "All batches", status: "Any status", search: null },
  invoices: invoicesInMonth(ledgers, { month: "2026-11", centre: "dd" }),
};

const fonts = () => {
  const dir = path.join(process.cwd(), "src/lib/reports/fonts");
  const read = (f: string) => new Uint8Array(readFileSync(path.join(dir, f)));
  return { regular: read("Inter-Regular.ttf"), bold: read("Inter-Bold.ttf"), display: read("BarlowCondensed-Bold.ttf") };
};

describe("invoiceSummary", () => {
  it("totals the listed invoices, paid and open", () => {
    expect(invoiceSummary(report)).toBe("2 invoices totalling ₹1,610: ₹810 paid, ₹800 open.");
    expect(invoiceSummary({ ...report, invoices: report.invoices.slice(0, 1) })).toBe("1 invoice totalling ₹800: ₹0 paid, ₹800 open.");
    expect(invoiceSummary({ ...report, invoices: [] })).toBe("No invoices match these filters.");
  });

  it("shows the search only when there was one", () => {
    expect(invoiceFilterPairs(report).map(([label]) => label)).toEqual(["Month", "Centre", "Batch", "Status"]);
    expect(invoiceFilterPairs({ ...report, filters: { ...report.filters, search: "asha" } }).at(-1)).toEqual(["Search", "asha"]);
  });
});

describe("invoicesToCsv", () => {
  const lines = invoicesToCsv(report).replace(/^\uFEFF/, "").split("\r\n");

  it("records the filters and totals above the list", () => {
    expect(lines).toContain("Month,November 2026");
    expect(lines).toContain("Centre,Dum Dum");
    expect(lines).toContain("Status,Any status");
    expect(lines).toContain("Total (INR),1610");
    expect(lines).toContain("Open (INR),800");
    expect(lines.some((l) => l.startsWith("Search,"))).toBe(false);
  });

  it("writes every invoice with sortable dates and plain amounts", () => {
    expect(lines).toContain("Invoice,Student,Student ID,Centre,Batch,Issued,Due,Training fee (INR),Late fee (INR),Total (INR),Status,Paid on,Paid by,Receipt");
    expect(lines).toContain('HKS-INV-2611-00001,Bina Roy,HKS-2026-00001,Dum Dum,"Junior kata, evening",2026-11-01,2026-11-15,800,0,800,Overdue,,,');
    expect(lines).toContain("HKS-INV-2611-00002,Asha Sen,HKS-2026-00002,Dum Dum,Foundation,2026-11-01,2026-11-15,800,10,810,Paid,2026-11-04,Razorpay · UPI,HKS-RCP-2026-11002");
  });
});

describe("invoices Excel sheet", () => {
  it("writes dates as real dates and amounts as numbers", () => {
    const rows = invoicesToRows(report);
    const header = rows.findIndex((r) => (r[0] as { value?: unknown } | null)?.value === "Invoice");
    const first = rows[header + 1] as { value: unknown; format?: string }[];
    expect(first[0].value).toBe("HKS-INV-2611-00001");
    expect((first[6].value as Date).toISOString().slice(0, 10)).toBe("2026-11-15");
    expect(first[6].format).toBe("d mmm yyyy");
    expect(first[9].value).toBe(800);
    expect(first[11]).toBeNull();
    expect(rows).toHaveLength(header + 1 + report.invoices.length);
  });

  it("writes an Excel workbook", async () => {
    const file = await invoicesToXlsx(report);
    expect(file.subarray(0, 2).toString()).toBe("PK");
  });
});

describe("invoicesToPdf", () => {
  it("writes a landscape A4 PDF with its title", async () => {
    const doc = await PDFDocument.load(await invoicesToPdf(report, fonts()));
    expect(doc.getTitle()).toBe("HEIAN Karate School invoices");
    const { width, height } = doc.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([842, 595]);
  });

  it("runs onto more pages for a long list, and copes with an empty one", async () => {
    const many = { ...report, invoices: Array.from({ length: 60 }, () => report.invoices[0]) };
    expect((await PDFDocument.load(await invoicesToPdf(many, fonts()))).getPageCount()).toBeGreaterThan(1);
    expect((await PDFDocument.load(await invoicesToPdf({ ...report, invoices: [] }, fonts()))).getPageCount()).toBe(1);
  });
});
