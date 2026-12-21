import type { SchoolStudent } from "@/lib/data/school";
import type { IsoDate } from "@/lib/dates";
import { studentSearch } from "@/lib/student-search";

/** The Status menu. With no choice the page shows active students; "all" shows every status. */
export const STUDENT_STATUS_FILTERS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Left the school" },
  { value: "suspended", label: "Suspended" },
];

/** The ?status= the page and its export use: active unless another is chosen. */
export const studentStatus = (value: unknown) => (typeof value === "string" && value ? value : "active");

export const studentStatusLabel = (status: string) =>
  status === "all" ? "Any status" : (STUDENT_STATUS_FILTERS.find((f) => f.value === status)?.label ?? status);

/** "Left", "Active", "Suspended": the Status column, on the page and in the files. */
export const statusWord = (status: string) => (status === "inactive" ? "Left" : status.charAt(0).toUpperCase() + status.slice(1));

/** "female" -> "Female"; blank when not recorded. */
export const genderWord = (gender: string | null) => (gender ? gender.charAt(0).toUpperCase() + gender.slice(1) : "");

/**
 * Students with a status (or "all") at a centre (its code, lower case) and batch, matching the
 * Students search, in student ID order. The Students page and its exports both list students
 * through this.
 */
export function filterStudents(
  students: SchoolStudent[],
  o: { status: string; centre?: string; batchId?: string; search?: string; today: IsoDate },
): SchoolStudent[] {
  const matches = studentSearch(o.search, o.today);
  return students.filter(
    (s) =>
      (o.status === "all" || s.status === o.status) &&
      (!o.centre || s.centre?.code.toLowerCase() === o.centre) &&
      (!o.batchId || s.batch?.id === o.batchId) &&
      matches(s),
  );
}

export type StudentReport = {
  today: IsoDate;
  /** The page's filters as they read on screen: "Dum Dum", "All batches", "Active". */
  filters: { centre: string; batch: string; status: string; search: string | null };
  students: SchoolStudent[];
};

/** "96 students, in student ID order." */
export function studentSummary(r: StudentReport): string {
  const n = r.students.length;
  if (!n) return "No students match these filters.";
  return `${n === 1 ? "1 student" : `${n} students`}, in student ID order.`;
}

/** The filters as labelled pairs, for the top of each file. The search appears only when there was one. */
export const studentFilterPairs = (r: StudentReport): [string, string][] => [
  ["Centre", r.filters.centre],
  ["Batch", r.filters.batch],
  ["Status", r.filters.status],
  ...(r.filters.search ? ([["Search", r.filters.search]] as [string, string][]) : []),
];
