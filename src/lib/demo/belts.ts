import { addMonths, type IsoDate } from "@/lib/dates";
import { hash, NAMED, type StudentRef } from "./core";

export type Belt = { key: string; name: string; kyu: string; color: string; minMonths: number };

/** Shotokan kyu grades as the school awards them. Minimum months at the previous grade. */
export const BELTS: Belt[] = [
  { key: "white", name: "White", kyu: "10th kyu", color: "#F7F2E8", minMonths: 0 },
  { key: "yellow", name: "Yellow", kyu: "9th kyu", color: "#E4B935", minMonths: 4 },
  { key: "orange", name: "Orange", kyu: "8th kyu", color: "#D9752B", minMonths: 4 },
  { key: "green", name: "Green", kyu: "7th kyu", color: "#3E7A47", minMonths: 6 },
  { key: "blue", name: "Blue", kyu: "6th kyu", color: "#2C5A97", minMonths: 6 },
  { key: "purple", name: "Purple", kyu: "5th kyu", color: "#663B88", minMonths: 6 },
  { key: "brown", name: "Brown", kyu: "3rd kyu", color: "#6B4126", minMonths: 9 },
  { key: "black", name: "Black", kyu: "1st dan", color: "#201E1B", minMonths: 12 },
];

const fixedBelt: Record<string, string> = {
  [NAMED.nayan]: "yellow",
  [NAMED.tara]: "white",
  [NAMED.ishita]: "yellow",
  [NAMED.maya]: "yellow",
  [NAMED.aarush]: "white",
  [NAMED.taraDas]: "white",
  [NAMED.riddhi]: "white",
};

/** Current belt: fixed for the named students, otherwise drawn from the batch's usual range. */
export function beltFor(student: Pick<StudentRef, "code" | "batch">): Belt {
  const fixed = student.code ? fixedBelt[student.code] : undefined;
  if (fixed) return BELTS.find((b) => b.key === fixed)!;
  const h = hash(`belt:${student.code}`);
  const range = student.batch === "Intermediate" ? [3, 4, 4, 5, 5, 6] : student.batch === "Junior kata" ? [1, 1, 2, 2, 3] : [0, 0, 0, 1];
  return BELTS[range[h % range.length]];
}

export type GradingRecord = { belt: Belt; date: IsoDate; result: "Passed" | "Passed with merit"; examiner: string; venue: string };

const examiners = ["Sensei R. Chatterjee (5th dan)", "Sensei P. Ghosh (4th dan)", "Sensei R. Chatterjee (5th dan)"];
const venues = ["Salt Lake indoor court", "Lake Town community hall", "Dum Dum hall 2"];

/** Gradings from the student's first belt up to the current one, newest first. */
export function gradingHistory(student: Pick<StudentRef, "code" | "batch" | "admittedOn">): GradingRecord[] {
  const current = BELTS.indexOf(beltFor(student));
  const records: GradingRecord[] = [];
  // School gradings run in late June and late December.
  let date: IsoDate = "2026-06-27";
  for (let i = current; i >= 1; i--) {
    const h = hash(`grade:${student.code}:${i}`);
    records.push({
      belt: BELTS[i],
      date,
      result: h % 4 === 0 ? "Passed with merit" : "Passed",
      examiner: examiners[h % examiners.length],
      venue: venues[(h >> 3) % venues.length],
    });
    date = date.endsWith("06-27") ? `${Number(date.slice(0, 4)) - 1}-12-20` : `${date.slice(0, 4)}-06-27`;
  }
  return records;
}

/** Next grading the student is working towards and whether they look ready for it. */
export function nextGrading(student: Pick<StudentRef, "code" | "batch" | "admittedOn">, attendanceRate: number | null) {
  const current = beltFor(student);
  const index = BELTS.indexOf(current);
  const next = BELTS[Math.min(index + 1, BELTS.length - 1)];
  const lastGraded = gradingHistory(student)[0]?.date ?? student.admittedOn ?? "2026-01-05";
  const eligibleFrom = addMonths(lastGraded, next.minMonths);
  const attendanceOk = attendanceRate === null || attendanceRate >= 0.75;
  return { current, next, eligibleFrom, attendanceOk };
}
