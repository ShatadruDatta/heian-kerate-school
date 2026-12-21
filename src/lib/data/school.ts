import "server-only";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";
import { requireSuperAdmin } from "@/lib/auth/dal";
import { addDays, todayIST, type IsoDate } from "@/lib/dates";
import type { StudentRef } from "@/lib/demo/core";
import { ledgerFor, type Ledger } from "@/lib/demo/finance";
import { occurrencesOn } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";

/**
 * Super Admin reads across every centre. Each function checks the role itself and queries as the
 * signed-in user, so row-level security still applies.
 */

function fail(what: string, error: { code?: string; message: string }): never {
  console.error(`Couldn't load ${what}`, { code: error.code, message: error.message });
  throw new Error(`Couldn't load ${what}.`);
}

const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export const getAdminScope = cache(async () => {
  const viewer = await requireSuperAdmin();
  const supabase = await createClient();
  await io();
  return { viewer, supabase, today: todayIST() };
});

export type SchoolBatch = {
  id: string;
  name: string;
  capacity: number | null;
  status: string;
  centre: { id: string; code: string; name: string };
  slots: { weekday: number; start_time: string; end_time: string }[];
};

/** Centres with their batches and schedules. */
export const listSchoolBatches = cache(async () => {
  const { supabase } = await getAdminScope();
  const { data, error } = await supabase
    .from("centres")
    .select("id, code, name, status, batches(id, name, capacity, status, batch_schedules(weekday, start_time, end_time))")
    .order("code");
  if (error) fail("centres", error);
  const centres = data.map((c) => ({ id: c.id, code: c.code, name: c.name, status: c.status }));
  const batches: SchoolBatch[] = data.flatMap((c) =>
    c.batches.map((b) => ({
      id: b.id,
      name: b.name,
      capacity: b.capacity,
      status: b.status,
      centre: { id: c.id, code: c.code, name: c.name },
      slots: b.batch_schedules,
    })),
  );
  return { centres, batches };
});

export type SchoolStudent = {
  id: string;
  name: string;
  code: string | null;
  dob: string;
  gender: string | null;
  status: string;
  admittedOn: string | null;
  centre: { id: string; code: string; name: string } | null;
  batch: { id: string; name: string } | null;
  guardian: { name: string; phone: string } | null;
};

/**
 * When each enrolment ran, to count who was enrolled on a past day. `end` is the last day enrolled
 * (inclusive, as the register uses it) and is null while the enrolment is current.
 */
export const listEnrolmentSpans = cache(async () => {
  const { supabase } = await getAdminScope();
  const { data, error } = await supabase.from("enrollments").select("student_id, centre_id, start_date, end_date");
  if (error) fail("enrolments", error);
  return data.map((e) => ({ studentId: e.student_id, centreId: e.centre_id, start: e.start_date, end: e.end_date }));
});

/** Every student with their current enrolment and primary guardian. */
export const listSchoolStudents = cache(async (): Promise<SchoolStudent[]> => {
  const { supabase } = await getAdminScope();
  const { data, error } = await supabase
    .from("students")
    .select(
      "id, full_name, student_code, date_of_birth, gender, status, admitted_on, enrollments(status, centre:centres(id, code, name), batch:batches(id, name)), student_guardians(is_primary, guardian:guardians(full_name, phone))",
    )
    .order("student_code");
  if (error) fail("students", error);
  return data.map((s) => {
    const active = s.enrollments.find((e) => e.status === "active");
    const primary = [...s.student_guardians].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))[0];
    return {
      id: s.id,
      name: s.full_name,
      code: s.student_code,
      dob: s.date_of_birth,
      gender: s.gender,
      status: s.status,
      admittedOn: s.admitted_on,
      centre: active?.centre ?? null,
      batch: active?.batch ?? null,
      guardian: primary?.guardian ? { name: primary.guardian.full_name, phone: primary.guardian.phone } : null,
    };
  });
});

export function toRef(s: SchoolStudent): StudentRef {
  return {
    id: s.id,
    code: s.code,
    name: s.name,
    dob: s.dob,
    centre: s.centre?.name ?? null,
    centreCode: s.centre?.code ?? null,
    batch: s.batch?.name ?? null,
    batchId: s.batch?.id ?? null,
    admittedOn: s.admittedOn,
  };
}

/** Sample ledgers for every active student, built from the real student list. */
export const listLedgers = cache(async (): Promise<Ledger[]> => {
  const [{ today }, students] = await Promise.all([getAdminScope(), listSchoolStudents()]);
  return students.filter((s) => s.status === "active" && s.batch).map((s) => ledgerFor(toRef(s), today));
});

/** One student's full record. */
export async function getSchoolStudent(id: string) {
  const { supabase, today } = await getAdminScope();
  if (!isUuid(id)) notFound();
  const [student, records] = await Promise.all([
    supabase
      .from("students")
      .select(
        "id, full_name, student_code, date_of_birth, gender, blood_group, status, admitted_on, address_line, city, pincode, prior_experience, student_medical_info(conditions, allergies, emergency_contact_name, emergency_contact_phone, emergency_contact_relationship), student_guardians(is_primary, relationship, guardian:guardians(id, full_name, phone, email, user_id)), enrollments(id, status, start_date, end_date, end_reason, centre:centres(id, code, name), batch:batches(id, name))",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("attendance_records")
      .select("status, session:attendance_sessions!inner(session_date, start_time, batch:batches(name))")
      .eq("student_id", id)
      .gte("session.session_date", addDays(today, -56)),
  ]);
  if (student.error) fail("the student", student.error);
  if (records.error) fail("attendance", records.error);
  if (!student.data) notFound();
  const s = student.data;
  const enrolments = [...s.enrollments].sort((a, b) => b.start_date.localeCompare(a.start_date));
  const active = enrolments.find((e) => e.status === "active");
  const attendance = records.data
    .filter((r) => r.session)
    .map((r) => ({ date: r.session!.session_date, start: r.session!.start_time, batch: r.session!.batch?.name ?? "—", status: r.status }))
    .sort((a, b) => b.date.localeCompare(a.date));
  const ref: StudentRef = {
    id: s.id,
    code: s.student_code,
    name: s.full_name,
    dob: s.date_of_birth,
    centre: active?.centre?.name ?? null,
    centreCode: active?.centre?.code ?? null,
    batch: active?.batch?.name ?? null,
    batchId: active?.batch?.id ?? null,
    admittedOn: s.admitted_on,
  };
  return { student: s, enrolments, active, attendance, ref, today };
}

export type SessionRow = {
  id: string;
  date: string;
  start: string;
  end: string;
  batch: SchoolBatch;
  present: number;
  absent: number;
  savedAt: string | null;
  savedBy: string | null;
};

/** Saved registers in a date range, plus classes that should have a register but don't. */
export async function listAttendance(filter: { centre?: string; batch?: string; days: number }) {
  const { supabase, today } = await getAdminScope();
  const { centres, batches } = await listSchoolBatches();
  const inScope = batches.filter(
    (b) => (!filter.centre || b.centre.code.toLowerCase() === filter.centre) && (!filter.batch || b.id === filter.batch),
  );
  const ids = inScope.map((b) => b.id);
  const from = addDays(today, -filter.days + 1);
  const { data, error } = ids.length
    ? await supabase
        .from("attendance_sessions")
        .select("id, batch_id, session_date, start_time, end_time, saved_at, saved_by, attendance_records(status)")
        .in("batch_id", ids)
        .gte("session_date", from)
        .order("session_date", { ascending: false })
        .order("start_time", { ascending: false })
    : { data: [], error: null };
  if (error) fail("attendance", error);

  const byId = new Map(batches.map((b) => [b.id, b]));
  const sessions: SessionRow[] = (data ?? []).map((s) => ({
    id: s.id,
    date: s.session_date,
    start: s.start_time,
    end: s.end_time,
    batch: byId.get(s.batch_id)!,
    present: s.attendance_records.filter((r) => r.status === "present").length,
    absent: s.attendance_records.filter((r) => r.status === "absent").length,
    savedAt: s.saved_at,
    savedBy: s.saved_by,
  }));

  const saved = new Set(sessions.map((s) => `${s.batch.id}|${s.date}|${s.start.slice(0, 5)}`));
  const missing: { date: IsoDate; start: string; end: string; batch: SchoolBatch }[] = [];
  for (let d = 0; d < Math.min(filter.days, 14); d++) {
    const date = addDays(today, -d);
    for (const b of inScope.filter((x) => x.status === "active")) {
      for (const o of occurrencesOn(b.slots, date)) {
        if (date === today) continue; // Today's classes may not have happened yet.
        if (!saved.has(`${b.id}|${date}|${o.start}`)) missing.push({ date, start: o.start, end: o.end, batch: b });
      }
    }
  }
  return { centres, sessions, missing, today };
}

/** One saved register, for correction by the Super Admin. */
export async function getAttendanceSession(id: string) {
  const { supabase } = await getAdminScope();
  if (!isUuid(id)) notFound();
  const { data, error } = await supabase
    .from("attendance_sessions")
    .select("id, batch_id, session_date, start_time, end_time, saved_at, attendance_records(status, marked_at, student:students(id, full_name, student_code))")
    .eq("id", id)
    .maybeSingle();
  if (error) fail("the register", error);
  if (!data) notFound();
  const { batches } = await listSchoolBatches();
  const batch = batches.find((b) => b.id === data.batch_id);
  if (!batch) notFound();
  return { session: data, batch };
}

/** Recent audit entries with the actor's name. */
export async function listAudit(filter: { entity?: string; limit?: number }) {
  const { supabase } = await getAdminScope();
  let query = supabase
    .from("audit_logs")
    .select("id, action, entity_type, entity_id, actor_id, created_at, old_data, new_data")
    .order("created_at", { ascending: false })
    .limit(filter.limit ?? 80);
  if (filter.entity) query = query.eq("entity_type", filter.entity);
  const { data, error } = await query;
  if (error) fail("the audit history", error);
  const actorIds = Array.from(new Set(data.map((d) => d.actor_id).filter((x): x is string => Boolean(x))));
  const { data: people } = actorIds.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", actorIds)
    : { data: [] };
  const names = new Map((people ?? []).map((p) => [p.id, p.full_name || p.email || "Staff"]));
  return data.map((d) => ({ ...d, actor: d.actor_id ? (names.get(d.actor_id) ?? "Unknown user") : "System" }));
}

/** Everyone with a login, with their roles. */
export async function listUsers() {
  const { supabase } = await getAdminScope();
  const [profiles, roles, assignments] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, phone, is_active, created_at").order("full_name"),
    supabase.from("user_roles").select("user_id, role"),
    supabase.from("staff_centre_assignments").select("user_id, centre:centres(name)"),
  ]);
  for (const r of [profiles, roles, assignments]) if (r.error) fail("users", r.error);
  const roleMap = new Map<string, string[]>();
  for (const r of roles.data ?? []) roleMap.set(r.user_id, [...(roleMap.get(r.user_id) ?? []), r.role]);
  const centreMap = new Map<string, string[]>();
  for (const a of assignments.data ?? []) if (a.centre) centreMap.set(a.user_id, [...(centreMap.get(a.user_id) ?? []), a.centre.name]);
  return (profiles.data ?? []).map((p) => ({ ...p, roles: roleMap.get(p.id) ?? [], centres: centreMap.get(p.id) ?? [] }));
}
