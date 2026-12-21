import writeExcelFile, { type Cell, type Row } from "write-excel-file/node";
import { ageOn, dateLabel, shortMonthLabel, type IsoDate } from "@/lib/dates";
import { statusLabel } from "@/lib/demo/finance";
import { invoiceFilterPairs, invoiceSummary, type InvoiceReport } from "./invoices";
import { localMobile, missedLabel, overdueSummary, type OverdueReport } from "./overdue";
import { receiptFilterPairs, receiptSummary, type ReceiptReport } from "./receipts";
import { genderWord, statusWord, studentFilterPairs, studentSummary, type StudentReport } from "./students";
import { attendanceShare, type SchoolReports } from "./types";

const SAND = "#EBDDCB";
const PAPER = "#F5EBDD";

const title = (value: string): Row => [{ value, fontWeight: "bold", fontSize: 13 }];
const note = (value: string): Row => [{ value, textColor: "#6B6158" }];
const header = (...values: string[]): Row => values.map((value) => ({ value, fontWeight: "bold", backgroundColor: SAND }) satisfies Cell);
const share = (value: number | null): Cell => (value === null ? null : { value, type: Number, format: "0%" });
/** A real date cell, so Excel sorts and filters by it; shown as "15 Nov 2026". */
const day = (iso: IsoDate | null): Cell => (iso ? { value: new Date(`${iso}T00:00:00Z`), type: Date, format: "d mmm yyyy" } : null);
const rupees = (value: number): Cell => ({ value, type: Number, format: "#,##0" });

/**
 * All three reports on one sheet, in the page's order: attendance by centre and batch, new
 * students by month, fees collected by month. Same layout as the CSV, so whichever file is opened
 * shows everything. Numbers stay numbers (percentages formatted, rupees as plain amounts).
 */
export function reportsToRows(r: SchoolReports): Row[] {
  return [
    [{ value: "HEIAN Karate School reports", fontWeight: "bold", fontSize: 15 }],
    note(`Made on ${dateLabel(r.today)}.`),
    [],
    title("1. Attendance by centre and batch"),
    note(`${dateLabel(r.attendanceFrom)} to ${dateLabel(r.attendanceTo)}, from saved registers.`),
    header("Centre", "Batch", "Students", "Registers", "Attendance"),
    ...r.attendance.map((a): Row => {
      const style = a.kind === "centre" ? ({ fontWeight: "bold", backgroundColor: PAPER } as const) : {};
      const rate = attendanceShare(a);
      return [
        { value: a.centre, ...style },
        { value: a.kind === "centre" ? "All batches" : `${a.batch}${a.inactive ? " (inactive)" : ""}`, ...style },
        { value: a.students, type: Number, ...style },
        { value: a.registers, type: Number, ...style },
        rate === null ? { value: "", ...style } : { value: rate, type: Number, format: "0%", ...style },
      ];
    }),
    [],
    [],
    title("2. New students by month"),
    note("From admission dates on student records."),
    header("Month", "New students"),
    ...r.admissions.map((m): Row => [{ value: m.label }, { value: m.students, type: Number }]),
    [],
    [],
    title("3. Fees collected by month"),
    note("Sample data until online payments are live."),
    header("Month", "Collected (₹)", "Invoices paid", "Invoices issued", "Paid"),
    ...r.collections.map((m): Row => [
      { value: m.label },
      { value: m.collected, type: Number, format: "#,##0" },
      { value: m.paid, type: Number },
      { value: m.issued, type: Number },
      share(m.issued ? m.paid / m.issued : null),
    ]),
  ];
}

export async function reportsToXlsx(r: SchoolReports): Promise<Buffer> {
  return writeExcelFile(reportsToRows(r), {
    sheet: "Reports",
    columns: [{ width: 16 }, { width: 24 }, { width: 14 }, { width: 15 }, { width: 12 }],
  }).toBuffer();
}

/** The Overdue accounts list on one sheet: what it was filtered to, the totals, then one row per account. */
export function overdueToRows(r: OverdueReport): Row[] {
  return [
    [{ value: "HEIAN Karate School overdue accounts", fontWeight: "bold", fontSize: 15 }],
    note(`Families with unpaid invoices past the 15th. Made on ${dateLabel(r.today)}.`),
    note(`Centre: ${r.filters.centre}. Batch: ${r.filters.batch}. Months missed: ${r.filters.missed}.`),
    note(`${overdueSummary(r)} Sample data until online payments are live.`),
    [],
    header("Student", "Student ID", "Centre", "Batch", "Missed", "Unpaid months", "Late fee (₹)", "Outstanding (₹)", "Guardian", "Mobile"),
    ...r.accounts.map((a): Row => [
      { value: a.student },
      { value: a.code ?? "" },
      { value: a.centre ?? "" },
      { value: a.batch ?? "" },
      { value: missedLabel(a), ...(a.frozen ? { fontWeight: "bold", textColor: "#AF2D1D" } : {}) },
      { value: a.unpaidMonths.join(", ") },
      { value: a.lateFee, type: Number, format: "#,##0" },
      { value: a.outstanding, type: Number, format: "#,##0" },
      { value: a.guardian ?? "" },
      { value: a.mobile ?? "" },
    ]),
  ];
}

export async function overdueToXlsx(r: OverdueReport): Promise<Buffer> {
  return writeExcelFile(overdueToRows(r), {
    sheet: "Overdue accounts",
    columns: [{ width: 22 }, { width: 16 }, { width: 12 }, { width: 22 }, { width: 10 }, { width: 26 }, { width: 12 }, { width: 15 }, { width: 22 }, { width: 14 }],
  }).toBuffer();
}

/** The Invoices list on one sheet: the filters, the totals, then every matching invoice. */
export function invoicesToRows(r: InvoiceReport): Row[] {
  return [
    [{ value: "HEIAN Karate School invoices", fontWeight: "bold", fontSize: 15 }],
    note(`Monthly training invoices, issued on the 1st and due by the 15th. Made on ${dateLabel(r.today)}.`),
    note(`${invoiceFilterPairs(r).map(([label, value]) => `${label}: ${value}.`).join(" ")}`),
    note(`${invoiceSummary(r)} Sample data until online payments are live.`),
    [],
    header("Invoice", "Student", "Student ID", "Centre", "Batch", "Issued", "Due", "Training fee (₹)", "Late fee (₹)", "Total (₹)", "Status", "Paid on", "Paid by", "Receipt"),
    ...r.invoices.map((i): Row => [
      { value: i.number },
      { value: i.student.name },
      { value: i.student.code ?? "" },
      { value: i.student.centre ?? "" },
      { value: i.student.batch ?? "" },
      day(i.issuedOn),
      day(i.dueOn),
      rupees(i.trainingFee),
      rupees(i.penalty),
      rupees(i.total),
      { value: statusLabel(i.status), ...(i.status === "paid" ? {} : { fontWeight: "bold", textColor: "#AF2D1D" }) },
      day(i.paidOn),
      { value: i.channel ?? "" },
      { value: i.receipt ?? "" },
    ]),
  ];
}

export async function invoicesToXlsx(r: InvoiceReport): Promise<Buffer> {
  return writeExcelFile(invoicesToRows(r), {
    sheet: "Invoices",
    columns: [20, 22, 16, 12, 22, 13, 13, 15, 12, 11, 10, 13, 22, 20].map((width) => ({ width })),
  }).toBuffer();
}

/** The Receipts list on one sheet: the filters, the total, then every matching receipt, newest first. */
export function receiptsToRows(r: ReceiptReport): Row[] {
  return [
    [{ value: "HEIAN Karate School receipts", fontWeight: "bold", fontSize: 15 }],
    note(`Every receipt issued, newest first. Made on ${dateLabel(r.today)}.`),
    note(`${receiptFilterPairs(r).map(([label, value]) => `${label}: ${value}.`).join(" ")}`),
    note(`${receiptSummary(r)} Sample data until online payments are live.`),
    [],
    header("Receipt", "Paid on", "Student", "Student ID", "Centre", "Batch", "For", "Invoice", "Training fee (₹)", "Late fee (₹)", "Amount (₹)", "Method"),
    ...r.receipts.map((p): Row => [
      { value: p.receipt ?? "" },
      day(p.paidOn),
      { value: p.student.name },
      { value: p.student.code ?? "" },
      { value: p.student.centre ?? "" },
      { value: p.student.batch ?? "" },
      { value: shortMonthLabel(p.period) },
      { value: p.number },
      rupees(p.trainingFee),
      rupees(p.penalty),
      rupees(p.total),
      { value: p.channel ?? "" },
    ]),
  ];
}

export async function receiptsToXlsx(r: ReceiptReport): Promise<Buffer> {
  return writeExcelFile(receiptsToRows(r), {
    sheet: "Receipts",
    columns: [20, 13, 22, 16, 12, 22, 10, 20, 15, 12, 12, 22].map((width) => ({ width })),
  }).toBuffer();
}

/** The Students list on one sheet: the filters, the count, then every matching student. */
export function studentsToRows(r: StudentReport): Row[] {
  return [
    [{ value: "HEIAN Karate School students", fontWeight: "bold", fontSize: 15 }],
    note(`Every student at every centre. Made on ${dateLabel(r.today)}.`),
    note(`${studentFilterPairs(r).map(([label, value]) => `${label}: ${value}.`).join(" ")}`),
    note(studentSummary(r)),
    [],
    header("Student", "Student ID", "Age", "Date of birth", "Gender", "Centre", "Batch", "Guardian", "Mobile", "Admitted", "Status"),
    ...r.students.map((s): Row => [
      { value: s.name },
      { value: s.code ?? "" },
      { value: ageOn(s.dob, r.today), type: Number },
      day(s.dob),
      { value: genderWord(s.gender) },
      { value: s.centre?.name ?? "" },
      { value: s.batch?.name ?? "" },
      { value: s.guardian?.name ?? "" },
      { value: s.guardian ? localMobile(s.guardian.phone) : "" },
      day(s.admittedOn),
      { value: statusWord(s.status), ...(s.status === "suspended" ? { fontWeight: "bold", textColor: "#AF2D1D" } : {}) },
    ]),
  ];
}

export async function studentsToXlsx(r: StudentReport): Promise<Buffer> {
  return writeExcelFile(studentsToRows(r), {
    sheet: "Students",
    columns: [22, 16, 6, 14, 9, 12, 22, 22, 14, 13, 11].map((width) => ({ width })),
  }).toBuffer();
}
