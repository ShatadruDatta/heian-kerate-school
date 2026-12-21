import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import type { Ledger } from "@/lib/demo/finance";
import { overdueToCsv } from "./csv";
import { bandFor, inBand, localMobile, missedLabel, overdueAccount, overdueLedgers, overdueSummary, type OverdueReport } from "./overdue";
import { overdueToPdf } from "./pdf";
import { overdueToRows, overdueToXlsx } from "./xlsx";

/** A sample ledger: `missed` unpaid months up to December 2026, at ₹800 a month. */
function ledger(name: string, centreCode: string, batchId: string, missed: number, penalty = [0, 10, 50, 100][Math.min(missed, 3)]): Ledger {
  const periods = ["2026-12", "2026-11", "2026-10", "2026-09"].slice(0, missed);
  const unpaid = periods.map((period) => ({ number: `INV-${period}`, period }) as Ledger["unpaid"][number]);
  return {
    student: { id: name, code: `HKS-${name}`, name, dob: "2015-01-01", centre: centreCode === "dd" ? "Dum Dum" : "Lake Town", centreCode: centreCode.toUpperCase(), batch: batchId, batchId, admittedOn: "2025-01-01" },
    invoices: unpaid,
    unpaid,
    missedMonths: missed,
    penalty,
    outstanding: missed * 800 + penalty,
    frozen: missed >= 3,
    monthlyFee: 800,
  };
}

const ledgers = [
  ledger("Asha", "dd", "Foundation", 1),
  ledger("Bina", "dd", "Junior kata", 3),
  ledger("Chandra", "lt", "Foundation", 2),
  ledger("Dev", "dd", "Foundation", 0),
  ledger("Esha", "dd", "Foundation", 2),
];

describe("overdueLedgers", () => {
  it("lists only overdue accounts, most months missed first", () => {
    expect(overdueLedgers(ledgers, undefined, undefined).map((l) => l.student.name)).toEqual(["Bina", "Chandra", "Esha", "Asha"]);
  });

  it("narrows to a centre and a batch", () => {
    expect(overdueLedgers(ledgers, "dd", undefined).map((l) => l.student.name)).toEqual(["Bina", "Esha", "Asha"]);
    expect(overdueLedgers(ledgers, "dd", "Foundation").map((l) => l.student.name)).toEqual(["Esha", "Asha"]);
  });

  it("splits the list into the page's bands", () => {
    const all = overdueLedgers(ledgers, undefined, undefined);
    expect(inBand(all, bandFor("2")!).map((l) => l.student.name)).toEqual(["Chandra", "Esha"]);
    expect(inBand(all, bandFor("frozen")!).map((l) => l.student.name)).toEqual(["Bina"]);
    expect(bandFor("4")).toBeUndefined();
  });
});

describe("one account", () => {
  const account = overdueAccount(ledger("Bina", "dd", "Junior kata", 3), { name: "Ravi Sen", phone: "+919000000003" });

  it("lists unpaid months oldest first", () => {
    expect(account.unpaidMonths).toEqual(["Oct 2026", "Nov 2026", "Dec 2026"]);
  });

  it("writes the mobile without +91, so a spreadsheet keeps it as text", () => {
    expect(account.mobile).toBe("90000 00003");
    expect(localMobile("+447700900123")).toBe("+447700900123");
  });

  it("labels months missed as on the page", () => {
    expect(missedLabel(account)).toBe("Frozen");
    expect(missedLabel({ missedMonths: 1, frozen: false })).toBe("1 month");
    expect(missedLabel({ missedMonths: 2, frozen: false })).toBe("2 months");
  });
});

const report: OverdueReport = {
  today: "2026-12-21",
  filters: { centre: "Dum Dum", batch: "All batches", missed: "All overdue" },
  accounts: [
    overdueAccount(ledger("Bina", "dd", "Junior kata, evening", 3), { name: "Ravi Sen", phone: "+919000000003" }),
    overdueAccount(ledger("Asha", "dd", "Foundation", 1), null),
  ],
};

const fonts = () => {
  const dir = path.join(process.cwd(), "src/lib/reports/fonts");
  const read = (f: string) => new Uint8Array(readFileSync(path.join(dir, f)));
  return { regular: read("Inter-Regular.ttf"), bold: read("Inter-Bold.ttf"), display: read("BarlowCondensed-Bold.ttf") };
};

describe("overdueSummary", () => {
  it("totals what the listed accounts owe", () => {
    expect(overdueSummary(report)).toBe("2 accounts owe ₹3,310, including ₹110 in late fees.");
    expect(overdueSummary({ ...report, accounts: report.accounts.slice(1) })).toBe("1 account owes ₹810, including ₹10 in late fees.");
    expect(overdueSummary({ ...report, accounts: [] })).toBe("No overdue accounts match these filters.");
  });
});

describe("overdueToCsv", () => {
  const csv = overdueToCsv(report);
  const lines = csv.replace(/^\uFEFF/, "").split("\r\n");

  it("records the filters and totals above the list", () => {
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(lines).toContain("Centre,Dum Dum");
    expect(lines).toContain("Batch,All batches");
    expect(lines).toContain("Months missed,All overdue");
    expect(lines).toContain("Accounts,2");
    expect(lines).toContain("Outstanding (INR),3310");
  });

  it("writes one row per account, amounts as plain numbers", () => {
    expect(lines).toContain("Student,Student ID,Centre,Batch,Missed,Unpaid months,Late fee (INR),Outstanding (INR),Guardian,Mobile");
    expect(lines).toContain('Bina,HKS-Bina,Dum Dum,"Junior kata, evening",Frozen,"Oct 2026, Nov 2026, Dec 2026",100,2500,Ravi Sen,90000 00003');
    expect(lines).toContain("Asha,HKS-Asha,Dum Dum,Foundation,1 month,Dec 2026,10,810,,");
  });
});

describe("overdue Excel sheet", () => {
  it("has the filters, the header and one row per account", () => {
    const rows = overdueToRows(report);
    const text = (row: (typeof rows)[number]) => row.map((c) => (c && typeof c === "object" && "value" in c ? String(c.value ?? "") : String(c ?? ""))).join("|");
    const lines = rows.map(text);
    expect(lines).toContain("Centre: Dum Dum. Batch: All batches. Months missed: All overdue.");
    expect(lines).toContain("Student|Student ID|Centre|Batch|Missed|Unpaid months|Late fee (₹)|Outstanding (₹)|Guardian|Mobile");
    expect(lines).toContain("Bina|HKS-Bina|Dum Dum|Junior kata, evening|Frozen|Oct 2026, Nov 2026, Dec 2026|100|2500|Ravi Sen|90000 00003");
  });

  it("writes an Excel workbook", async () => {
    const file = await overdueToXlsx(report);
    expect(file.subarray(0, 2).toString()).toBe("PK");
  });
});

describe("overdueToPdf", () => {
  it("writes a landscape A4 PDF with its title", async () => {
    const doc = await PDFDocument.load(await overdueToPdf(report, fonts()));
    expect(doc.getTitle()).toBe("HEIAN Karate School overdue accounts");
    const { width, height } = doc.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([842, 595]);
  });

  it("runs onto more pages for a long list, and copes with an empty one", async () => {
    const many = { ...report, accounts: Array.from({ length: 60 }, () => report.accounts[0]) };
    expect((await PDFDocument.load(await overdueToPdf(many, fonts()))).getPageCount()).toBeGreaterThan(1);
    expect((await PDFDocument.load(await overdueToPdf({ ...report, accounts: [] }, fonts()))).getPageCount()).toBe(1);
  });
});
