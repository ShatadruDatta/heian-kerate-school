import { readFileSync } from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import type { SchoolStudent } from "@/lib/data/school";
import { studentsToCsv } from "./csv";
import { studentsToPdf } from "./pdf";
import { filterStudents, genderWord, statusWord, studentFilterPairs, studentStatus, studentStatusLabel, studentSummary, type StudentReport } from "./students";
import { studentsToRows, studentsToXlsx } from "./xlsx";

const TODAY = "2026-12-21";
const DD = { id: "c1", code: "DD", name: "Dum Dum" };
const LT = { id: "c2", code: "LT", name: "Lake Town" };

const student = (code: string, name: string, dob: string, status: string, centre: typeof DD | null, batch: string | null, guardian: SchoolStudent["guardian"] = null): SchoolStudent => ({
  id: code,
  name,
  code,
  dob,
  gender: "female",
  status,
  admittedOn: "2026-04-01",
  centre,
  batch: batch ? { id: batch, name: batch } : null,
  guardian,
});

const students = [
  student("HKS-2026-00001", "Asha Sen", "2016-01-10", "active", DD, "Foundation", { name: "Ravi Sen", phone: "+919000000001" }),
  student("HKS-2026-00002", "Bina Roy", "2014-06-02", "active", DD, "Junior kata, evening"),
  student("HKS-2026-00003", "Chandra Pal", "2012-03-15", "inactive", null, null),
  student("HKS-2026-00004", "Dev Sen", "2013-12-25", "suspended", LT, "Foundation"),
];

describe("filterStudents", () => {
  it("shows active students unless another status is chosen", () => {
    expect(studentStatus(undefined)).toBe("active");
    expect(studentStatus("")).toBe("active");
    expect(filterStudents(students, { status: "active", today: TODAY }).map((s) => s.name)).toEqual(["Asha Sen", "Bina Roy"]);
    expect(filterStudents(students, { status: "all", today: TODAY })).toHaveLength(4);
    expect(filterStudents(students, { status: "inactive", today: TODAY }).map((s) => s.name)).toEqual(["Chandra Pal"]);
  });

  it("narrows to a centre, a batch and the Students search", () => {
    expect(filterStudents(students, { status: "all", centre: "dd", today: TODAY })).toHaveLength(2);
    expect(filterStudents(students, { status: "all", centre: "lt", batchId: "Foundation", today: TODAY }).map((s) => s.name)).toEqual(["Dev Sen"]);
    expect(filterStudents(students, { status: "all", search: "sen 10", today: TODAY }).map((s) => s.name)).toEqual(["Asha Sen"]);
    expect(filterStudents(students, { status: "all", search: "90000 00001", today: TODAY }).map((s) => s.name)).toEqual(["Asha Sen"]);
  });

  it("names statuses and genders as the page does", () => {
    expect(statusWord("inactive")).toBe("Left");
    expect(statusWord("suspended")).toBe("Suspended");
    expect(studentStatusLabel("all")).toBe("Any status");
    expect(studentStatusLabel("inactive")).toBe("Left the school");
    expect(genderWord("female")).toBe("Female");
    expect(genderWord(null)).toBe("");
  });
});

const report: StudentReport = {
  today: TODAY,
  filters: { centre: "Dum Dum", batch: "All batches", status: "Active", search: null },
  students: filterStudents(students, { status: "active", centre: "dd", today: TODAY }),
};

const fonts = () => {
  const dir = path.join(process.cwd(), "src/lib/reports/fonts");
  const read = (f: string) => new Uint8Array(readFileSync(path.join(dir, f)));
  return { regular: read("Inter-Regular.ttf"), bold: read("Inter-Bold.ttf"), display: read("BarlowCondensed-Bold.ttf") };
};

describe("studentSummary", () => {
  it("counts the listed students", () => {
    expect(studentSummary(report)).toBe("2 students, in student ID order.");
    expect(studentSummary({ ...report, students: report.students.slice(0, 1) })).toBe("1 student, in student ID order.");
    expect(studentSummary({ ...report, students: [] })).toBe("No students match these filters.");
    expect(studentFilterPairs({ ...report, filters: { ...report.filters, search: "sen" } }).at(-1)).toEqual(["Search", "sen"]);
  });
});

describe("studentsToCsv", () => {
  const csv = studentsToCsv(report);
  const lines = csv.replace(/^\uFEFF/, "").split("\r\n");

  it("records the filters and count, and is not marked as sample data", () => {
    expect(lines).toContain("Centre,Dum Dum");
    expect(lines).toContain("Status,Active");
    expect(lines).toContain("Students,2");
    expect(csv).not.toContain("Sample data");
  });

  it("writes every student with age, sortable dates and a text mobile", () => {
    expect(lines).toContain("Student,Student ID,Age,Date of birth,Gender,Centre,Batch,Guardian,Mobile,Admitted,Status");
    expect(lines).toContain("Asha Sen,HKS-2026-00001,10,2016-01-10,Female,Dum Dum,Foundation,Ravi Sen,90000 00001,2026-04-01,Active");
    expect(lines).toContain('Bina Roy,HKS-2026-00002,12,2014-06-02,Female,Dum Dum,"Junior kata, evening",,,2026-04-01,Active');
  });
});

describe("students Excel sheet", () => {
  it("writes ages as numbers and dates as real dates", () => {
    const rows = studentsToRows(report);
    const header = rows.findIndex((r) => (r[0] as { value?: unknown } | null)?.value === "Student");
    const first = rows[header + 1] as { value: unknown }[];
    expect(first[0].value).toBe("Asha Sen");
    expect(first[2].value).toBe(10);
    expect((first[3].value as Date).toISOString().slice(0, 10)).toBe("2016-01-10");
    expect(rows).toHaveLength(header + 1 + report.students.length);
  });

  it("writes an Excel workbook", async () => {
    expect((await studentsToXlsx(report)).subarray(0, 2).toString()).toBe("PK");
  });
});

describe("studentsToPdf", () => {
  it("writes a landscape A4 PDF with its title", async () => {
    const doc = await PDFDocument.load(await studentsToPdf(report, fonts()));
    expect(doc.getTitle()).toBe("HEIAN Karate School students");
    const { width, height } = doc.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([842, 595]);
  });

  it("runs onto more pages for a long list, and copes with an empty one", async () => {
    const many = { ...report, students: Array.from({ length: 60 }, () => report.students[0]) };
    expect((await PDFDocument.load(await studentsToPdf(many, fonts()))).getPageCount()).toBeGreaterThan(1);
    expect((await PDFDocument.load(await studentsToPdf({ ...report, students: [] }, fonts()))).getPageCount()).toBe(1);
  });
});
