import type { IsoDate } from "@/lib/dates";

export type AttendanceRow = {
  /** A centre's total, or one of its batches (listed straight after it). */
  kind: "centre" | "batch";
  centre: string;
  batch: string | null;
  inactive?: boolean;
  students: number;
  registers: number;
  present: number;
  marked: number;
};

export type SchoolReports = {
  today: IsoDate;
  /** The attendance report's dates: the last eight weeks unless the Super Admin picked others. */
  attendanceFrom: IsoDate;
  attendanceTo: IsoDate;
  attendanceCustom: boolean;
  attendance: AttendanceRow[];
  admissions: { month: string; label: string; students: number }[];
  /** Sample data until Razorpay is live. */
  collections: { month: string; label: string; collected: number; paid: number; issued: number }[];
};

export const EXPORT_FORMATS = {
  xlsx: { label: "Excel", type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
  csv: { label: "CSV", type: "text/csv; charset=utf-8" },
  pdf: { label: "PDF", type: "application/pdf" },
} as const;

export type ExportFormat = keyof typeof EXPORT_FORMATS;

export const isExportFormat = (value: unknown): value is ExportFormat => typeof value === "string" && Object.hasOwn(EXPORT_FORMATS, value);

/** Present as a share of marked, 0–1, or null when nothing was marked. */
export const attendanceShare = (r: { present: number; marked: number }) => (r.marked ? r.present / r.marked : null);

/** exportFileName("reports", …) -> "heian-reports-2026-12-21.xlsx" */
export const exportFileName = (name: string, today: IsoDate, format: ExportFormat) => `heian-${name}-${today}.${format}`;
