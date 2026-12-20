import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { requireFamily } from "@/lib/auth/dal";
import { todayIST } from "@/lib/dates";
import type { StudentRef } from "@/lib/demo/core";
import { createClient } from "@/lib/supabase/server";

/**
 * Reads for the Student portal. Row-level security limits every query to the signed-in person's
 * own children (guardian) or themselves (adult student).
 */

export const STUDENT_COOKIE = "heian_student";

export type Slot = { weekday: number; start_time: string; end_time: string };

export type FamilyStudent = {
  id: string;
  name: string;
  code: string | null;
  dob: string;
  status: string;
  gender: string | null;
  bloodGroup: string | null;
  admittedOn: string | null;
  enrolment: {
    startDate: string;
    centre: { id: string; code: string; name: string; address: string; city: string; pincode: string | null; phone: string | null; email: string | null; mapUrl: string | null };
    batch: { id: string; name: string; ageGroup: string | null; skillLevel: string | null; instructor: string | null; slots: Slot[] };
  } | null;
  history: { centre: string; batch: string; startDate: string; endDate: string | null; reason: string | null }[];
};

function fail(what: string, error: { code?: string; message: string }): never {
  console.error(`Couldn't load ${what}`, { code: error.code, message: error.message });
  throw new Error(`Couldn't load ${what}.`);
}

/** The viewer's students, deduplicated per request. */
export const getFamily = cache(async () => {
  const viewer = await requireFamily();
  const supabase = await createClient();
  const [{ data, error }, instructors, cookieStore, guardian] = await Promise.all([
    supabase
      .from("students")
      .select(
        "id, full_name, student_code, date_of_birth, status, gender, blood_group, admitted_on, enrollments(status, start_date, end_date, end_reason, centre:centres(id, code, name, address_line, city, pincode, phone, email, map_url), batch:batches(id, name, age_group, skill_level, mentor_id, batch_schedules(weekday, start_time, end_time)))",
      )
      .order("full_name"),
    supabase.rpc("website_instructors"),
    cookies(),
    supabase.from("guardians").select("full_name").eq("user_id", viewer.id).maybeSingle(),
  ]);
  if (error) fail("your students", error);
  const instructorName = new Map((instructors.data ?? []).map((row) => [row.user_id, row.full_name]));

  const students: FamilyStudent[] = data.map((student) => {
    const active = student.enrollments.find((e) => e.status === "active");
    return {
      id: student.id,
      name: student.full_name,
      code: student.student_code,
      dob: student.date_of_birth,
      status: student.status,
      gender: student.gender,
      bloodGroup: student.blood_group,
      admittedOn: student.admitted_on,
      enrolment:
        active && active.centre && active.batch
          ? {
              startDate: active.start_date,
              centre: {
                id: active.centre.id,
                code: active.centre.code,
                name: active.centre.name,
                address: active.centre.address_line,
                city: active.centre.city,
                pincode: active.centre.pincode,
                phone: active.centre.phone,
                email: active.centre.email,
                mapUrl: active.centre.map_url,
              },
              batch: {
                id: active.batch.id,
                name: active.batch.name,
                ageGroup: active.batch.age_group,
                skillLevel: active.batch.skill_level,
                instructor: active.batch.mentor_id ? (instructorName.get(active.batch.mentor_id) ?? null) : null,
                slots: [...active.batch.batch_schedules].sort(
                  (a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time),
                ),
              },
            }
          : null,
      history: student.enrollments
        .filter((e) => e.status === "ended")
        .map((e) => ({
          centre: e.centre?.name ?? "—",
          batch: e.batch?.name ?? "—",
          startDate: e.start_date,
          endDate: e.end_date,
          reason: e.end_reason,
        }))
        .sort((a, b) => b.startDate.localeCompare(a.startDate)),
    };
  });

  const chosen = cookieStore.get(STUDENT_COOKIE)?.value;
  const active = students.find((s) => s.id === chosen) ?? null;
  // Families sign in by phone, so their profile has no name: use the school's guardian record.
  const displayName = viewer.fullName || guardian.data?.full_name || "Parent";
  // Today's date is per request: keep it out of any prerender (runtime prefetches include cookies).
  await io();
  return { viewer, displayName, students, active, today: todayIST() };
});

/** For portal pages about one child: sends the family to choose (and confirm) a child first. */
export async function requireActiveStudent() {
  const family = await getFamily();
  if (!family.active) redirect("/portal/choose-student");
  return { ...family, student: family.active };
}

export function studentRef(student: FamilyStudent): StudentRef {
  return {
    id: student.id,
    code: student.code,
    name: student.name,
    dob: student.dob,
    centre: student.enrolment?.centre.name ?? null,
    centreCode: student.enrolment?.centre.code ?? null,
    batch: student.enrolment?.batch.name ?? null,
    batchId: student.enrolment?.batch.id ?? null,
    admittedOn: student.admittedOn,
  };
}

export type AttendanceEntry = { date: string; start: string; end: string; batch: string; centre: string; status: "present" | "absent" };

/** Saved registers that include this student, newest first. */
export async function getStudentAttendance(studentId: string): Promise<AttendanceEntry[]> {
  await requireFamily();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("attendance_records")
    .select("status, session:attendance_sessions(session_date, start_time, end_time, batch:batches(name, centre:centres(name)))")
    .eq("student_id", studentId);
  if (error) fail("attendance", error);
  return data
    .filter((row) => row.session)
    .map((row) => ({
      date: row.session!.session_date,
      start: row.session!.start_time,
      end: row.session!.end_time,
      batch: row.session!.batch?.name ?? "—",
      centre: row.session!.batch?.centre?.name ?? "—",
      status: row.status,
    }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start));
}

/** Present / total over the given entries. */
export function attendanceRate(entries: AttendanceEntry[]) {
  const present = entries.filter((e) => e.status === "present").length;
  return { present, total: entries.length, rate: entries.length ? present / entries.length : null };
}

/** Medical and emergency details: visible to the student's own family and their staff. */
export async function getStudentMedical(studentId: string) {
  await requireFamily();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("student_medical_info")
    .select("conditions, allergies, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship")
    .eq("student_id", studentId)
    .maybeSingle();
  if (error) fail("medical details", error);
  return data;
}
