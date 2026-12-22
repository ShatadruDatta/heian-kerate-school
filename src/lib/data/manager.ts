import "server-only";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";
import { requireManager } from "@/lib/auth/dal";
import { addDays, isIsoDate, nowTimeIST, todayIST, type IsoDate } from "@/lib/dates";
import { occurrencesOn, type WeeklySlot } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";

/**
 * Reads for the Centre Manager area. Queries run as the signed-in manager, so row-level security
 * limits them to the centres they are assigned to; the explicit centre filter keeps lists tidy.
 */

function fail(what: string, error: { code?: string; message: string }): never {
  console.error(`Couldn't load ${what}`, { code: error.code, message: error.message });
  throw new Error(`Couldn't load ${what}.`);
}

const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export type ManagedBatch = {
  id: string;
  name: string;
  ageGroup: string | null;
  skillLevel: string | null;
  capacity: number | null;
  status: string;
  centre: { id: string; code: string; name: string };
  slots: WeeklySlot[];
};

/** The manager, their centres and batches, and today's date. Deduplicated per request. */
export const getManagerScope = cache(async () => {
  const viewer = await requireManager();
  const supabase = await createClient();
  const { data: assignments, error: assignError } = await supabase
    .from("staff_centre_assignments")
    .select("centre_id")
    .eq("user_id", viewer.id);
  if (assignError) fail("your centres", assignError);
  const centreIds = assignments.map((a) => a.centre_id);

  const { data, error } = await supabase
    .from("centres")
    .select("id, code, name, batches(id, name, age_group, skill_level, capacity, status, batch_schedules(weekday, start_time, end_time))")
    .in("id", centreIds.length ? centreIds : ["00000000-0000-0000-0000-000000000000"])
    .order("code");
  if (error) fail("your centres", error);

  const centres = data.map((c) => ({ id: c.id, code: c.code, name: c.name }));
  const batches: ManagedBatch[] = data.flatMap((c) =>
    c.batches.map((b) => ({
      id: b.id,
      name: b.name,
      ageGroup: b.age_group,
      skillLevel: b.skill_level,
      capacity: b.capacity,
      status: b.status,
      centre: { id: c.id, code: c.code, name: c.name },
      slots: [...b.batch_schedules].sort((x, y) => x.weekday - y.weekday || x.start_time.localeCompare(y.start_time)),
    })),
  );

  // Dates are per request; keep them out of any prerender.
  await io();
  return { viewer, supabase, centres, batches, today: todayIST(), now: nowTimeIST() };
});

/** Active enrolments per batch today. */
async function enrolledCounts(batchIds: string[], on: IsoDate) {
  if (!batchIds.length) return new Map<string, number>();
  const { supabase } = await getManagerScope();
  const { data, error } = await supabase
    .from("enrollments")
    .select("batch_id")
    .in("batch_id", batchIds)
    .lte("start_date", on)
    .or(`end_date.is.null,end_date.gte.${on}`);
  if (error) fail("enrolments", error);
  const counts = new Map<string, number>();
  for (const row of data) counts.set(row.batch_id, (counts.get(row.batch_id) ?? 0) + 1);
  return counts;
}

export type ClassOnDay = {
  date: IsoDate;
  start: string;
  end: string;
  batch: ManagedBatch;
  enrolled: number;
  saved: { sessionId: string; present: number; absent: number; savedAt: string | null } | null;
};

/** Today's and yesterday's classes (the correction window) with their register state. */
export async function getTrainingDay() {
  const scope = await getManagerScope();
  const { supabase, batches, today } = scope;
  const yesterday = addDays(today, -1);
  const active = batches.filter((b) => b.status === "active");
  const ids = active.map((b) => b.id);

  const [counts, sessions] = await Promise.all([
    enrolledCounts(ids, today),
    ids.length
      ? supabase
          .from("attendance_sessions")
          .select("id, batch_id, session_date, start_time, saved_at, attendance_records(status)")
          .in("batch_id", ids)
          .in("session_date", [yesterday, today])
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (sessions.error) fail("registers", sessions.error);

  const savedKey = (batchId: string, date: string, start: string) => `${batchId}|${date}|${start.slice(0, 5)}`;
  const saved = new Map(
    (sessions.data ?? []).map((s) => [
      savedKey(s.batch_id, s.session_date, s.start_time),
      {
        sessionId: s.id,
        present: s.attendance_records.filter((r) => r.status === "present").length,
        absent: s.attendance_records.filter((r) => r.status === "absent").length,
        savedAt: s.saved_at,
      },
    ]),
  );

  const classesOn = (date: IsoDate): ClassOnDay[] =>
    active
      .flatMap((batch) =>
        occurrencesOn(batch.slots, date).map((o) => ({
          date,
          start: o.start,
          end: o.end,
          batch,
          enrolled: counts.get(batch.id) ?? 0,
          saved: saved.get(savedKey(batch.id, date, o.start)) ?? null,
        })),
      )
      .sort((a, b) => a.start.localeCompare(b.start) || a.batch.centre.code.localeCompare(b.batch.centre.code));

  return { ...scope, todayClasses: classesOn(today), yesterdayClasses: classesOn(yesterday), yesterday };
}

export type RosterEntry = {
  studentId: string;
  name: string;
  code: string | null;
  medical: string | null;
  status: "present" | "absent" | null;
};

/** One class's register: who is enrolled on that date and any saved marks. */
export async function getRegister(batchId: string, date: string, start: string) {
  const scope = await getManagerScope();
  const batch = scope.batches.find((b) => b.id === batchId);
  if (!isUuid(batchId) || !batch || !isIsoDate(date)) notFound();
  const slot = occurrencesOn(batch.slots, date).find((o) => o.start.slice(0, 5) === start.slice(0, 5));
  if (!slot) notFound();

  const { supabase, today } = scope;
  const [roster, session] = await Promise.all([
    supabase
      .from("enrollments")
      .select("student:students(id, full_name, student_code, student_medical_info(conditions, allergies))")
      .eq("batch_id", batchId)
      .lte("start_date", date)
      .or(`end_date.is.null,end_date.gte.${date}`),
    supabase
      .from("attendance_sessions")
      .select("id, saved_at, attendance_records(student_id, status)")
      .eq("batch_id", batchId)
      .eq("session_date", date)
      .eq("start_time", slot.start)
      .maybeSingle(),
  ]);
  if (roster.error) fail("the register", roster.error);
  if (session.error) fail("the register", session.error);

  const marks = new Map((session.data?.attendance_records ?? []).map((r) => [r.student_id, r.status]));
  const entries: RosterEntry[] = roster.data
    .flatMap((row) => (row.student ? [row.student] : []))
    .map((s) => {
      const med = s.student_medical_info;
      const notes = [med?.conditions, med?.allergies ? `Allergy: ${med.allergies}` : null].filter(Boolean).join(" · ");
      return { studentId: s.id, name: s.full_name, code: s.student_code, medical: notes || null, status: marks.get(s.id) ?? null };
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const editable = date <= today && date >= addDays(today, -1);
  return { ...scope, batch, slot, entries, session: session.data, editable };
}

export type SavedRegisterRow = {
  id: string;
  date: string;
  start: string;
  end: string;
  batch: ManagedBatch;
  present: number;
  absent: number;
  savedAt: string | null;
  savedByMe: boolean;
};

/** Saved registers for the manager's batches, newest first. */
/** Registers saved at the manager's centres between two dates (both included), newest first. */
export async function listSavedRegisters(filter: { batch?: string; from: string; to: string }) {
  const scope = await getManagerScope();
  const { supabase, batches, viewer } = scope;
  const ids = (filter.batch ? batches.filter((b) => b.id === filter.batch) : batches).map((b) => b.id);
  if (!ids.length) return { ...scope, rows: [] as SavedRegisterRow[] };
  const { data, error } = await supabase
    .from("attendance_sessions")
    .select("id, batch_id, session_date, start_time, end_time, saved_at, saved_by, attendance_records(status)")
    .in("batch_id", ids)
    .gte("session_date", filter.from)
    .lte("session_date", filter.to)
    .order("session_date", { ascending: false })
    .order("start_time", { ascending: false });
  if (error) fail("saved registers", error);
  const byId = new Map(batches.map((b) => [b.id, b]));
  const rows: SavedRegisterRow[] = data.map((s) => ({
    id: s.id,
    date: s.session_date,
    start: s.start_time,
    end: s.end_time,
    batch: byId.get(s.batch_id)!,
    present: s.attendance_records.filter((r) => r.status === "present").length,
    absent: s.attendance_records.filter((r) => r.status === "absent").length,
    savedAt: s.saved_at,
    savedByMe: s.saved_by === viewer.id,
  }));
  return { ...scope, rows };
}

/** One saved register with every student's mark. */
export async function getSavedRegister(sessionId: string) {
  const scope = await getManagerScope();
  if (!isUuid(sessionId)) notFound();
  const { data, error } = await scope.supabase
    .from("attendance_sessions")
    .select("id, batch_id, session_date, start_time, end_time, saved_at, saved_by, attendance_records(status, marked_at, student:students(id, full_name, student_code))")
    .eq("id", sessionId)
    .maybeSingle();
  if (error) fail("the register", error);
  const batch = data ? scope.batches.find((b) => b.id === data.batch_id) : undefined;
  if (!data || !batch) notFound();
  const records = data.attendance_records
    .map((r) => ({ status: r.status, name: r.student?.full_name ?? "—", code: r.student?.student_code ?? null, id: r.student?.id ?? "" }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const editable = data.session_date <= scope.today && data.session_date >= addDays(scope.today, -1);
  return { ...scope, session: data, batch, records, editable };
}

export type AssignedStudent = {
  id: string;
  name: string;
  code: string | null;
  dob: string;
  batch: ManagedBatch;
  since: string;
  medical: string | null;
  guardian: { name: string; phone: string; relationship: string } | null;
  attendance: { present: number; total: number };
};

/** Students currently enrolled at the manager's centres, with recent attendance. */
export async function listAssignedStudents(filter: { batch?: string; q?: string }) {
  const scope = await getManagerScope();
  const { supabase, batches, today } = scope;
  const ids = (filter.batch ? batches.filter((b) => b.id === filter.batch) : batches).map((b) => b.id);
  if (!ids.length) return { ...scope, students: [] as AssignedStudent[] };
  const from = addDays(today, -28);

  const [enrolments, records] = await Promise.all([
    supabase
      .from("enrollments")
      .select(
        "batch_id, start_date, student:students(id, full_name, student_code, date_of_birth, status, student_medical_info(conditions, allergies), student_guardians(is_primary, relationship, guardian:guardians(full_name, phone)))",
      )
      .in("batch_id", ids)
      .eq("status", "active"),
    supabase
      .from("attendance_records")
      .select("student_id, status, session:attendance_sessions!inner(session_date, batch_id)")
      .in("session.batch_id", ids)
      .gte("session.session_date", from),
  ]);
  if (enrolments.error) fail("students", enrolments.error);
  if (records.error) fail("attendance", records.error);

  const tally = new Map<string, { present: number; total: number }>();
  for (const r of records.data) {
    const t = tally.get(r.student_id) ?? { present: 0, total: 0 };
    t.total += 1;
    if (r.status === "present") t.present += 1;
    tally.set(r.student_id, t);
  }
  const byId = new Map(batches.map((b) => [b.id, b]));
  const q = filter.q?.trim().toLowerCase();

  const students: AssignedStudent[] = enrolments.data
    .flatMap((e) => (e.student ? [{ e, s: e.student }] : []))
    .map(({ e, s }) => {
      const links = [...s.student_guardians].sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
      const primary = links[0];
      const med = s.student_medical_info;
      const notes = [med?.conditions, med?.allergies ? `Allergy: ${med.allergies}` : null].filter(Boolean).join(" · ");
      return {
        id: s.id,
        name: s.full_name,
        code: s.student_code,
        dob: s.date_of_birth,
        batch: byId.get(e.batch_id)!,
        since: e.start_date,
        medical: notes || null,
        guardian: primary?.guardian ? { name: primary.guardian.full_name, phone: primary.guardian.phone, relationship: primary.relationship } : null,
        attendance: tally.get(s.id) ?? { present: 0, total: 0 },
      };
    })
    .filter((s) => !q || s.name.toLowerCase().includes(q) || (s.code ?? "").toLowerCase().includes(q))
    .sort((a, b) => a.batch.name.localeCompare(b.batch.name) || a.name.localeCompare(b.name));

  return { ...scope, students };
}

/** Batches with enrolment counts, for the schedule page. */
export async function getSchedule() {
  const scope = await getManagerScope();
  const counts = await enrolledCounts(
    scope.batches.map((b) => b.id),
    scope.today,
  );
  return { ...scope, counts };
}
