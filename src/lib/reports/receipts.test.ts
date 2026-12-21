import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import type { Invoice, Ledger } from "@/lib/demo/finance";
import { receiptsToCsv } from "./csv";
import { filterReceipts, receiptFilterPairs, receiptMonth, receiptSummary, type ReceiptReport } from "./receipts";
import { receiptsToPdf } from "./pdf";
import { receiptsToRows, receiptsToXlsx } from "./xlsx";

const paid = (code: string, period: string, paidOn: string | null, penalty = 0): Invoice => ({
  number: `HKS-INV-${period.slice(2, 4)}${period.slice(5, 7)}-${code.slice(-5)}`,
  period,
  issuedOn: `${period}-01`,
  dueOn: `${period}-15`,
  trainingFee: 800,
  penalty,
  total: 800 + penalty,
  status: paidOn ? "paid" : "due",
  paidOn,
  channel: paidOn ? "Razorpay · net banking" : null,
  receipt: paidOn ? `HKS-RCP-${period.slice(0, 4)}-${period.slice(5, 7)}${code.slice(-3)}` : null,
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
  ledger("Asha Sen", "HKS-2026-00002", "dd", "Foundation", [paid("HKS-2026-00002", "2026-12", null), paid("HKS-2026-00002", "2026-11", "2026-11-20", 10)]),
  ledger("Bina Roy", "HKS-2026-00001", "dd", "Junior kata, evening", [paid("HKS-2026-00001", "2026-12", "2026-12-03"), paid("HKS-2026-00001", "2026-11", "2026-11-04")]),
  ledger("Chandra Pal", "HKS-2026-00003", "lt", "Foundation", [paid("HKS-2026-00003", "2026-10", "2026-11-02")]),
];

describe("filterReceipts", () => {
  it("lists paid invoices only, newest first", () => {
    expect(filterReceipts(ledgers, {}).map((p) => p.receipt)).toEqual(["HKS-RCP-2026-12001", "HKS-RCP-2026-11002", "HKS-RCP-2026-11001", "HKS-RCP-2026-10003"]);
  });

  it("puts a receipt in the month it was paid, not the month it was for", () => {
    expect(filterReceipts(ledgers, { month: "2026-11" }).map((p) => p.student.name)).toEqual(["Asha Sen", "Bina Roy", "Chandra Pal"]);
  });

  it("narrows to a centre, a batch and a search on receipt number, name or ID", () => {
    expect(filterReceipts(ledgers, { centre: "dd" })).toHaveLength(3);
    expect(filterReceipts(ledgers, { centre: "dd", batchId: "Foundation" }).map((p) => p.student.name)).toEqual(["Asha Sen"]);
    expect(filterReceipts(ledgers, { search: "rcp-2026-10" }).map((p) => p.student.name)).toEqual(["Chandra Pal"]);
    expect(filterReceipts(ledgers, { search: " bina " })).toHaveLength(2);
  });

  it("only takes a month from this year's menu", () => {
    expect(receiptMonth("2026-11", "2026-12-21")).toBe("2026-11");
    expect(receiptMonth("2025-11", "2026-12-21")).toBeUndefined();
    expect(receiptMonth(undefined, "2026-12-21")).toBeUndefined();
  });
});

const report: ReceiptReport = {
  today: "2026-12-21",
  filters: { centre: "Dum Dum", batch: "All batches", month: "November 2026", search: null },
  oneMonth: true,
  receipts: filterReceipts(ledgers, { centre: "dd", month: "2026-11" }),
};

const fonts = () => {
  const dir = path.join(process.cwd(), "src/lib/reports/fonts");
  const read = (f: string) => new Uint8Array(readFileSync(path.join(dir, f)));
  return { regular: read("Inter-Regular.ttf"), bold: read("Inter-Bold.ttf"), display: read("BarlowCondensed-Bold.ttf") };
};

describe("receiptSummary", () => {
  it("totals the listed receipts", () => {
    expect(receiptSummary(report)).toBe("2 receipts totalling ₹1,610, newest first.");
    expect(receiptSummary({ ...report, receipts: report.receipts.slice(0, 1) })).toBe("1 receipt totalling ₹810, newest first.");
    expect(receiptSummary({ ...report, receipts: [] })).toBe("No receipts match these filters.");
    expect(receiptFilterPairs({ ...report, filters: { ...report.filters, search: "sen" } }).map(([label]) => label)).toEqual(["Centre", "Batch", "Month paid", "Search"]);
  });
});

describe("receiptsToCsv", () => {
  const lines = receiptsToCsv(report).replace(/^\uFEFF/, "").split("\r\n");

  it("records the filters and total above the list", () => {
    expect(lines).toContain("Month paid,November 2026");
    expect(lines).toContain("Receipts,2");
    expect(lines).toContain("Total (INR),1610");
  });

  it("writes every receipt, newest first", () => {
    const at = lines.indexOf("Receipt,Paid on,Student,Student ID,Centre,Batch,For,Invoice,Training fee (INR),Late fee (INR),Amount (INR),Method");
    expect(at).toBeGreaterThan(0);
    expect(lines[at + 1]).toBe("HKS-RCP-2026-11002,2026-11-20,Asha Sen,HKS-2026-00002,Dum Dum,Foundation,Nov 2026,HKS-INV-2611-00002,800,10,810,Razorpay · net banking");
    expect(lines[at + 2]).toBe('HKS-RCP-2026-11001,2026-11-04,Bina Roy,HKS-2026-00001,Dum Dum,"Junior kata, evening",Nov 2026,HKS-INV-2611-00001,800,0,800,Razorpay · net banking');
  });
});

describe("receipts Excel sheet", () => {
  it("writes the paid date as a real date", () => {
    const rows = receiptsToRows(report);
    const header = rows.findIndex((r) => (r[0] as { value?: unknown } | null)?.value === "Receipt");
    const first = rows[header + 1] as { value: unknown; format?: string }[];
    expect(first[0].value).toBe("HKS-RCP-2026-11002");
    expect((first[1].value as Date).toISOString().slice(0, 10)).toBe("2026-11-20");
    expect(first[10].value).toBe(810);
    expect(rows).toHaveLength(header + 1 + report.receipts.length);
  });

  it("writes an Excel workbook", async () => {
    expect((await receiptsToXlsx(report)).subarray(0, 2).toString()).toBe("PK");
  });
});

describe("receiptsToPdf", () => {
  it("writes a landscape A4 PDF with its title", async () => {
    const doc = await PDFDocument.load(await receiptsToPdf(report, fonts()));
    expect(doc.getTitle()).toBe("HEIAN Karate School receipts");
    const { width, height } = doc.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([842, 595]);
  });

  it("runs onto more pages for a long list, and copes with an empty one", async () => {
    const many = { ...report, receipts: Array.from({ length: 60 }, () => report.receipts[0]) };
    expect((await PDFDocument.load(await receiptsToPdf(many, fonts()))).getPageCount()).toBeGreaterThan(1);
    expect((await PDFDocument.load(await receiptsToPdf({ ...report, receipts: [] }, fonts()))).getPageCount()).toBe(1);
  });
});
