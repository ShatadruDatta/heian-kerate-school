import { addDays, addMonths, type IsoDate } from "@/lib/dates";
import { codeNumber, hash, NAMED, pick, type StudentRef } from "./core";

/**
 * Sample fees, invoices and payments, following the SRS billing rules:
 * invoices on the 1st, pay by the 15th, then replacement penalty slabs
 * (1 month missed ₹10, 2 months ₹50, 3 months ₹100 and online checkout frozen).
 */

export const ADMISSION_FEE = 1500;
export const GRADING_FEE = 600;
export const DUE_DAY = 15;

export const PENALTY_SLABS = [
  { missed: 0, penalty: 0, online: "Enabled", label: "Paid on or before the 15th" },
  { missed: 1, penalty: 10, online: "Enabled", label: "1 month missed" },
  { missed: 2, penalty: 50, online: "Enabled", label: "2 months missed" },
  { missed: 3, penalty: 100, online: "Frozen: contact the office", label: "3 months missed" },
] as const;

export function monthlyFee(batch: string | null): number {
  if (batch === "Intermediate") return 1000;
  if (batch === "Foundation") return 700;
  return 800;
}

export function penaltyFor(missed: number): number {
  return PENALTY_SLABS[Math.min(missed, 3)].penalty;
}

export type Channel = "Razorpay · UPI" | "Razorpay · card" | "Razorpay · net banking" | "Cash at centre" | "UPI at office";
const channels: Channel[] = [
  "Razorpay · UPI",
  "Razorpay · UPI",
  "Razorpay · UPI",
  "Razorpay · UPI",
  "Razorpay · card",
  "Razorpay · net banking",
  "Cash at centre",
  "Cash at centre",
  "UPI at office",
];

export type InvoiceStatus = "paid" | "due" | "overdue" | "frozen";

export type Invoice = {
  number: string;
  period: string; // "2026-12"
  issuedOn: IsoDate;
  dueOn: IsoDate;
  trainingFee: number;
  penalty: number;
  total: number;
  status: InvoiceStatus;
  paidOn: IsoDate | null;
  channel: Channel | null;
  receipt: string | null;
};

export type Ledger = {
  student: StudentRef;
  invoices: Invoice[]; // newest first
  unpaid: Invoice[];
  missedMonths: number;
  penalty: number;
  outstanding: number;
  frozen: boolean;
  monthlyFee: number;
};

const fixedUnpaid: Record<string, number> = {
  [NAMED.nayan]: 0,
  [NAMED.tara]: 1,
  [NAMED.aarush]: 1,
  [NAMED.maya]: 3,
};

function unpaidMonthsFor(code: string | null): number {
  if (code && code in fixedUnpaid) return fixedUnpaid[code];
  const r = hash(`unpaid:${code}`) % 100;
  return r < 74 ? 0 : r < 89 ? 1 : r < 96 ? 2 : 3;
}

export function invoiceNumber(period: string, code: string | null): string {
  return `HKS-INV-${period.slice(2, 4)}${period.slice(5, 7)}-${String(codeNumber(code)).padStart(5, "0")}`;
}

export function receiptNumber(period: string, code: string | null): string {
  return `HKS-RCP-${period.slice(0, 4)}-${period.slice(5, 7)}${String(codeNumber(code)).padStart(3, "0")}`;
}

/** The student's invoices from admission (or the last six months) to the current month. */
export function ledgerFor(student: StudentRef, today: IsoDate): Ledger {
  const fee = monthlyFee(student.batch);
  const current = today.slice(0, 7);
  const admitted = (student.admittedOn ?? today).slice(0, 7);
  const earliest = addMonths(`${current}-01`, -5).slice(0, 7);
  const first = admitted > earliest ? admitted : earliest;

  const periods: string[] = [];
  for (let p = current; p >= first; p = addMonths(`${p}-01`, -1).slice(0, 7)) periods.push(p);

  const unpaidCount = Math.min(unpaidMonthsFor(student.code), periods.length);
  const invoices: Invoice[] = periods.map((period, index) => {
    const issuedOn = `${period}-01`;
    const dueOn = `${period}-${DUE_DAY}`;
    const unpaid = index < unpaidCount;
    if (unpaid) {
      return {
        number: invoiceNumber(period, student.code),
        period,
        issuedOn,
        dueOn,
        trainingFee: fee,
        penalty: 0,
        total: fee,
        status: today > dueOn ? "overdue" : "due",
        paidOn: null,
        channel: null,
        receipt: null,
      };
    }
    const h = hash(`paid:${student.code}:${period}`);
    const late = h % 11 === 0;
    const paidOn = addDays(issuedOn, late ? 17 + (h % 5) : 1 + (h % 13));
    const capped = paidOn > today ? today : paidOn;
    return {
      number: invoiceNumber(period, student.code),
      period,
      issuedOn,
      dueOn,
      trainingFee: fee,
      penalty: late ? 10 : 0,
      total: fee + (late ? 10 : 0),
      status: "paid",
      paidOn: capped,
      channel: pick(`ch:${student.code}:${period}`, channels),
      receipt: receiptNumber(period, student.code),
    };
  });

  const unpaid = invoices.filter((invoice) => invoice.status !== "paid");
  const missedMonths = unpaid.filter((invoice) => invoice.status === "overdue").length;
  const penalty = penaltyFor(missedMonths);
  const frozen = missedMonths >= 3;
  // The penalty is charged on the newest open invoice.
  if (unpaid.length > 0 && penalty > 0) {
    unpaid[0].penalty = penalty;
    unpaid[0].total = unpaid[0].trainingFee + penalty;
  }
  if (frozen) for (const invoice of unpaid) invoice.status = "frozen";

  return {
    student,
    invoices,
    unpaid,
    missedMonths,
    penalty,
    outstanding: unpaid.reduce((sum, invoice) => sum + invoice.total, 0),
    frozen,
    monthlyFee: fee,
  };
}

export function statusTone(status: InvoiceStatus) {
  return status === "paid" ? "good" : status === "due" ? "warn" : "bad";
}

export function statusLabel(status: InvoiceStatus) {
  return { paid: "Paid", due: "Due", overdue: "Overdue", frozen: "Frozen" }[status];
}

export type PaymentRow = Invoice & { student: StudentRef };

/** Every payment across the given students, newest first. */
export function paymentsFor(ledgers: Ledger[]): PaymentRow[] {
  return ledgers
    .flatMap((ledger) => ledger.invoices.filter((i) => i.status === "paid").map((i) => ({ ...i, student: ledger.student })))
    .sort((a, b) => (b.paidOn ?? "").localeCompare(a.paidOn ?? "") || (b.receipt ?? "").localeCompare(a.receipt ?? ""));
}

export function isOnline(channel: Channel | null) {
  return channel?.startsWith("Razorpay") ?? false;
}

/** Cash recorded at centres that the Super Admin still has to confirm. */
export function pendingOfflinePayments(ledgers: Ledger[], today: IsoDate) {
  return ledgers
    .filter((ledger) => ledger.unpaid.length > 0 && !ledger.frozen && hash(`offline:${ledger.student.code}`) % 3 === 0)
    .slice(0, 5)
    .map((ledger, index) => ({
      reference: `CASH-${today.slice(2, 4)}${today.slice(5, 7)}-${String(index + 41).padStart(3, "0")}`,
      student: ledger.student,
      amount: ledger.unpaid[0].total,
      period: ledger.unpaid[0].period,
      recordedOn: addDays(today, -(index % 3)),
      recordedBy: ledger.student.centreCode === "DD" ? "S. Sen" : ledger.student.centreCode === "LT" ? "A. Roy" : "M. Das",
      method: index % 2 === 0 ? "Cash" : "UPI to school account",
    }));
}

export type FeeStructure = { centre: string; batch: string; monthly: number; admission: number; grading: number; effectiveFrom: IsoDate };

export function feeStructures(batches: { centre: string; batch: string }[]): FeeStructure[] {
  return batches.map((b) => ({
    centre: b.centre,
    batch: b.batch,
    monthly: monthlyFee(b.batch),
    admission: ADMISSION_FEE,
    grading: GRADING_FEE,
    effectiveFrom: "2026-04-01",
  }));
}

export const ADJUSTMENTS = [
  { id: "ADJ-0012", code: NAMED.ishita, student: "Ishita Saha", kind: "Sibling discount", amount: -100, period: "2026-12", by: "Demo Admin", reason: "Second child at the school: ₹100 off each month." },
  { id: "ADJ-0011", code: "HKS-2026-00009", student: "Kabir Ghosh", kind: "Scholarship", amount: -400, period: "2026-12", by: "Demo Admin", reason: "Merit scholarship, district kata gold." },
  { id: "ADJ-0010", code: NAMED.aarush, student: "Aarush Sen", kind: "Penalty waived", amount: -10, period: "2026-11", by: "Demo Admin", reason: "Payment was on time; bank settlement arrived late." },
  { id: "ADJ-0009", code: "HKS-2026-00051", student: "Rhea Kundu", kind: "Uniform charge", amount: 1200, period: "2026-11", by: "Demo Admin", reason: "New gi, size 140." },
];

export const REFUNDS = [
  { id: "RFD-0004", receipt: "HKS-RCP-2026-11088", student: "Sohom Bose", amount: 800, reason: "Paid twice for November (Razorpay and cash).", status: "Refunded", requestedOn: "2026-11-19", method: "Razorpay refund to UPI" },
  { id: "RFD-0003", receipt: "HKS-RCP-2026-10071", student: "Trisha Pal", amount: 500, reason: "Tournament entry: event cancelled for her age group.", status: "Refunded", requestedOn: "2026-10-28", method: "Cash at centre" },
  { id: "RFD-0005", receipt: "HKS-RCP-2026-12034", student: "Agnibha Mondal", amount: 800, reason: "Left the school before December classes began.", status: "Awaiting approval", requestedOn: "2026-12-16", method: "Bank transfer" },
];
