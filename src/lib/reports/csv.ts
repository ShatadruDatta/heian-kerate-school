import { ageOn, dateLabel, shortMonthLabel } from "@/lib/dates";
import { statusLabel } from "@/lib/demo/finance";
import { invoiceFilterPairs, invoiceTotals, type InvoiceReport } from "./invoices";
import { localMobile, missedLabel, overdueTotals, type OverdueReport } from "./overdue";
import { receiptFilterPairs, receiptsTotal, type ReceiptReport } from "./receipts";
import { genderWord, statusWord, studentFilterPairs, type StudentReport } from "./students";
import { attendanceShare, type SchoolReports } from "./types";

type Field = string | number | null;

/**
 * One CSV field. Quoted when it holds a comma, quote or line break. Text that a spreadsheet would
 * run as a formula (starting =, +, -, @, tab or return) gets a leading apostrophe, because centre
 * and batch names are typed in by staff.
 */
export function csvField(value: Field): string {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const line = (fields: Field[]) => fields.map(csvField).join(",");
const percentOf = (share: number | null) => (share === null ? null : Math.round(share * 100));

/**
 * All three reports in one CSV, in the page's order: one block each, with its own header row and
 * a blank line between. Amounts are plain numbers in rupees so they add up in a spreadsheet.
 * Starts with a byte-order mark so Excel reads it as UTF-8.
 */
export function reportsToCsv(r: SchoolReports): string {
  const rows: Field[][] = [
    ["HEIAN Karate School reports"],
    ["Made on", dateLabel(r.today)],
    [],
    ["1. Attendance by centre and batch", `${dateLabel(r.attendanceFrom)} to ${dateLabel(r.attendanceTo)}, from saved registers`],
    ["Centre", "Batch", "Students", "Registers", "Attendance (%)"],
    ...r.attendance.map((a) => [
      a.centre,
      a.kind === "centre" ? "All batches" : `${a.batch}${a.inactive ? " (inactive)" : ""}`,
      a.students,
      a.registers,
      percentOf(attendanceShare(a)),
    ]),
    [],
    ["2. New students by month", "From admission dates on student records"],
    ["Month", "New students"],
    ...r.admissions.map((m) => [m.label, m.students]),
    [],
    ["3. Fees collected by month", "Sample data"],
    ["Month", "Collected (INR)", "Invoices paid", "Invoices issued", "Paid (%)"],
    ...r.collections.map((m) => [m.label, m.collected, m.paid, m.issued, percentOf(m.issued ? m.paid / m.issued : null)]),
  ];
  return `\uFEFF${rows.map(line).join("\r\n")}\r\n`;
}

/**
 * The Overdue accounts list as the page shows it, after the filters it was made with. Amounts are
 * plain numbers in rupees; mobiles are written without +91 so a spreadsheet keeps them as text.
 */
export function overdueToCsv(r: OverdueReport): string {
  const t = overdueTotals(r);
  const rows: Field[][] = [
    ["HEIAN Karate School overdue accounts"],
    ["Made on", dateLabel(r.today)],
    ["Centre", r.filters.centre],
    ["Batch", r.filters.batch],
    ["Months missed", r.filters.missed],
    ["Accounts", t.accounts],
    ["Outstanding (INR)", t.outstanding],
    ["Late fees (INR)", t.lateFees],
    ["Sample data until online payments are live"],
    [],
    ["Student", "Student ID", "Centre", "Batch", "Missed", "Unpaid months", "Late fee (INR)", "Outstanding (INR)", "Guardian", "Mobile"],
    ...r.accounts.map((a) => [
      a.student,
      a.code,
      a.centre,
      a.batch,
      missedLabel(a),
      a.unpaidMonths.join(", "),
      a.lateFee,
      a.outstanding,
      a.guardian,
      a.mobile,
    ]),
  ];
  return `\uFEFF${rows.map(line).join("\r\n")}\r\n`;
}

/**
 * The Invoices list after the page's filters: every matching invoice, not just the page on screen.
 * Dates are written 2026-11-15 so a spreadsheet sorts them; amounts are plain numbers in rupees.
 */
export function invoicesToCsv(r: InvoiceReport): string {
  const t = invoiceTotals(r);
  const rows: Field[][] = [
    ["HEIAN Karate School invoices"],
    ["Made on", dateLabel(r.today)],
    ...invoiceFilterPairs(r),
    ["Invoices", t.count],
    ["Total (INR)", t.total],
    ["Paid (INR)", t.paid],
    ["Open (INR)", t.open],
    ["Sample data until online payments are live"],
    [],
    ["Invoice", "Student", "Student ID", "Centre", "Batch", "Issued", "Due", "Training fee (INR)", "Late fee (INR)", "Total (INR)", "Status", "Paid on", "Paid by", "Receipt"],
    ...r.invoices.map((i) => [
      i.number,
      i.student.name,
      i.student.code,
      i.student.centre,
      i.student.batch,
      i.issuedOn,
      i.dueOn,
      i.trainingFee,
      i.penalty,
      i.total,
      statusLabel(i.status),
      i.paidOn,
      i.channel,
      i.receipt,
    ]),
  ];
  return `\uFEFF${rows.map(line).join("\r\n")}\r\n`;
}

/** The Receipts list after the page's filters, newest first: every matching receipt, not just the page on screen. */
export function receiptsToCsv(r: ReceiptReport): string {
  const rows: Field[][] = [
    ["HEIAN Karate School receipts"],
    ["Made on", dateLabel(r.today)],
    ...receiptFilterPairs(r),
    ["Receipts", r.receipts.length],
    ["Total (INR)", receiptsTotal(r)],
    ["Sample data until online payments are live"],
    [],
    ["Receipt", "Paid on", "Student", "Student ID", "Centre", "Batch", "For", "Invoice", "Training fee (INR)", "Late fee (INR)", "Amount (INR)", "Method"],
    ...r.receipts.map((p) => [
      p.receipt,
      p.paidOn,
      p.student.name,
      p.student.code,
      p.student.centre,
      p.student.batch,
      shortMonthLabel(p.period),
      p.number,
      p.trainingFee,
      p.penalty,
      p.total,
      p.channel,
    ]),
  ];
  return `\uFEFF${rows.map(line).join("\r\n")}\r\n`;
}

/**
 * The Students list after the page's filters, in student ID order: every matching student, not
 * just the page on screen. Dates are written 2015-04-09 so a spreadsheet sorts them.
 */
export function studentsToCsv(r: StudentReport): string {
  const rows: Field[][] = [
    ["HEIAN Karate School students"],
    ["Made on", dateLabel(r.today)],
    ...studentFilterPairs(r),
    ["Students", r.students.length],
    [],
    ["Student", "Student ID", "Age", "Date of birth", "Gender", "Centre", "Batch", "Guardian", "Mobile", "Admitted", "Status"],
    ...r.students.map((s) => [
      s.name,
      s.code,
      ageOn(s.dob, r.today),
      s.dob,
      genderWord(s.gender),
      s.centre?.name ?? null,
      s.batch?.name ?? null,
      s.guardian?.name ?? null,
      s.guardian ? localMobile(s.guardian.phone) : null,
      s.admittedOn,
      statusWord(s.status),
    ]),
  ];
  return `\uFEFF${rows.map(line).join("\r\n")}\r\n`;
}
