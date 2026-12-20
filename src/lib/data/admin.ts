import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { isSuperAdmin, requireStaff, requireSuperAdmin, type Viewer } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

/**
 * Reads for the admin portal. Every function checks the caller's role itself (pages render in
 * parallel with layouts, so a layout check alone is not enough) and queries as the signed-in user,
 * so row-level security applies on top.
 */

type RecordStatus = Database["public"]["Enums"]["record_status"];

function fail(what: string, error: { code?: string; message: string }): never {
  console.error(`Couldn't load ${what}`, { code: error.code, message: error.message });
  throw new Error(`Couldn't load ${what}.`);
}

const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/** Centres a manager is assigned to. Not used for the Super Admin, who works across all centres. */
const assignedCentreIds = cache(async (userId: string): Promise<string[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("staff_centre_assignments").select("centre_id").eq("user_id", userId);
  if (error) fail("your centres", error);
  return data.map((row) => row.centre_id);
});

/** null means "every centre" (Super Admin). */
async function centreScope(viewer: Viewer): Promise<string[] | null> {
  return isSuperAdmin(viewer) ? null : assignedCentreIds(viewer.id);
}

// ---------------------------------------------------------------- centres

export async function listCentres() {
  await requireSuperAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("centres")
    .select(
      "id, code, name, city, status, batches(id, status), staff_centre_assignments(user_id, manager:profiles!staff_centre_assignments_user_id_fkey(id, full_name, email, is_active, password_set_at))",
    )
    .order("code");
  if (error) fail("centres", error);

  const active = (centre: (typeof data)[number]) =>
    centre.staff_centre_assignments.flatMap((row) => (row.manager?.is_active ? [row.manager] : []));
  const states = await authStates([...new Set(data.flatMap((centre) => active(centre).map((m) => m.id)))]);

  return data.map((centre) => ({
    id: centre.id,
    code: centre.code,
    name: centre.name,
    city: centre.city,
    status: centre.status,
    activeBatches: centre.batches.filter((batch) => batch.status === "active").length,
    managers: active(centre)
      .map((manager) => ({
        id: manager.id,
        name: manager.full_name || "Name not set",
        email: manager.email,
        passwordSetAt: manager.password_set_at,
        invited: !(states.get(manager.id)?.accepted ?? false),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  }));
}

export async function getCentre(id: string) {
  await requireSuperAdmin();
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("centres")
    .select("id, code, name, address_line, city, pincode, phone, email, map_url, status")
    .eq("id", id)
    .maybeSingle();
  if (error) fail("the centre", error);
  if (!data) notFound();
  return data;
}

export type CentreOption = { id: string; code: string; name: string; status: RecordStatus };

/** Centres the viewer can put batches in: every centre for the Super Admin, assigned ones for a manager. */
export async function listCentreOptions(viewer: Viewer): Promise<CentreOption[]> {
  const supabase = await createClient();
  const scope = await centreScope(viewer);
  let query = supabase.from("centres").select("id, code, name, status").order("code");
  if (scope) query = query.in("id", scope);
  const { data, error } = await query;
  if (error) fail("centres", error);
  return data;
}

// ---------------------------------------------------------------- batches

export async function listBatches(centreFilter: string | undefined) {
  const viewer = await requireStaff();
  const supabase = await createClient();
  const scope = await centreScope(viewer);
  const centres = await listCentreOptions(viewer);

  const selectedCentre = centreFilter && centres.some((c) => c.id === centreFilter) ? centreFilter : undefined;

  let query = supabase
    .from("batches")
    .select(
      "id, name, status, capacity, age_group, skill_level, centre:centres(id, code, name), mentor:profiles!batches_mentor_id_fkey(full_name), batch_schedules(weekday, start_time, end_time)",
    )
    .order("name");
  if (selectedCentre) query = query.eq("centre_id", selectedCentre);
  else if (scope) query = query.in("centre_id", scope);

  const { data, error } = await query;
  if (error) fail("batches", error);

  const batches = [...data].sort(
    (a, b) => (a.centre?.code ?? "").localeCompare(b.centre?.code ?? "") || a.name.localeCompare(b.name),
  );
  return { viewer, centres, selectedCentre, batches };
}

export async function getBatch(id: string) {
  const viewer = await requireStaff();
  if (!isUuid(id)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("batches")
    .select(
      "id, centre_id, name, mentor_id, age_group, skill_level, capacity, status, batch_schedules(weekday, start_time, end_time)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) fail("the batch", error);
  if (!data) notFound();

  // Managers can see other centres' active batches (for the public timetable) but can't edit them.
  const scope = await centreScope(viewer);
  if (scope && !scope.includes(data.centre_id)) notFound();

  return {
    ...data,
    batch_schedules: [...data.batch_schedules].sort(
      (a, b) => a.weekday - b.weekday || a.start_time.localeCompare(b.start_time),
    ),
  };
}

export type MentorOption = { id: string; name: string };

/** Centre Managers assigned to each centre: the only people who can mentor a batch there. */
export async function listMentorOptions(centreIds: string[]): Promise<Record<string, MentorOption[]>> {
  if (centreIds.length === 0) return {};
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("staff_centre_assignments")
    .select("centre_id, user_id, person:profiles!staff_centre_assignments_user_id_fkey(full_name, is_active)")
    .in("centre_id", centreIds);
  if (error) fail("mentors", error);

  const byCentre: Record<string, MentorOption[]> = {};
  for (const row of data) {
    if (!row.person?.is_active) continue;
    (byCentre[row.centre_id] ??= []).push({ id: row.user_id, name: row.person.full_name || "Name not set" });
  }
  for (const list of Object.values(byCentre)) list.sort((a, b) => a.name.localeCompare(b.name));
  return byCentre;
}

export async function getBatchFormOptions() {
  const viewer = await requireStaff();
  const centres = await listCentreOptions(viewer);
  const mentors = await listMentorOptions(centres.map((c) => c.id));
  return { viewer, centres, mentors };
}

// ---------------------------------------------------------------- centre managers

export type ManagerStatus = "active" | "invited" | "deactivated";

/** Sign-in state lives in Supabase Auth, which only the secret-key client can read. Super Admin only. */
async function authStates(userIds: string[]) {
  const admin = createAdminClient();
  const results = await Promise.all(userIds.map((id) => admin.auth.admin.getUserById(id)));
  const states = new Map<string, { accepted: boolean; lastSignInAt: string | null }>();
  results.forEach(({ data }, index) => {
    states.set(userIds[index], {
      accepted: Boolean(data.user?.email_confirmed_at),
      lastSignInAt: data.user?.last_sign_in_at ?? null,
    });
  });
  return states;
}

function managerStatus(isActive: boolean, accepted: boolean): ManagerStatus {
  if (!isActive) return "deactivated";
  return accepted ? "active" : "invited";
}

export async function listManagers() {
  await requireSuperAdmin();
  const supabase = await createClient();

  const { data: roles, error: rolesError } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role", "centre_manager");
  if (rolesError) fail("Centre Managers", rolesError);
  const ids = roles.map((row) => row.user_id);
  if (ids.length === 0) return [];

  const [{ data, error }, states] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, full_name, email, is_active, staff_profiles(title), staff_centre_assignments!staff_centre_assignments_user_id_fkey(centre:centres(code, name))",
      )
      .in("id", ids)
      .order("full_name"),
    authStates(ids),
  ]);
  if (error) fail("Centre Managers", error);

  return data.map((person) => {
    const state = states.get(person.id);
    return {
      id: person.id,
      fullName: person.full_name || "Name not set",
      email: person.email,
      title: person.staff_profiles?.title ?? "Centre Manager",
      centres: person.staff_centre_assignments
        .map((row) => row.centre)
        .filter((centre) => centre !== null)
        .sort((a, b) => a.code.localeCompare(b.code)),
      status: managerStatus(person.is_active, state?.accepted ?? false),
      lastSignInAt: state?.lastSignInAt ?? null,
    };
  });
}

export async function getManager(id: string) {
  const viewer = await requireSuperAdmin();
  if (!isUuid(id)) notFound();
  const supabase = await createClient();

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("user_id", id)
    .eq("role", "centre_manager")
    .maybeSingle();
  if (roleError) fail("the Centre Manager", roleError);
  if (!role) notFound();

  const [{ data, error }, states, centres] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "id, full_name, email, is_active, password_set_at, staff_profiles(title), staff_centre_assignments!staff_centre_assignments_user_id_fkey(centre_id)",
      )
      .eq("id", id)
      .maybeSingle(),
    authStates([id]),
    listCentreOptions(viewer),
  ]);
  if (error) fail("the Centre Manager", error);
  if (!data) notFound();

  const state = states.get(id);
  return {
    isSelf: viewer.id === id,
    manager: {
      id: data.id,
      fullName: data.full_name || "Name not set",
      email: data.email,
      title: data.staff_profiles?.title ?? "Centre Manager",
      centreIds: data.staff_centre_assignments.map((row) => row.centre_id),
      status: managerStatus(data.is_active, state?.accepted ?? false),
      lastSignInAt: state?.lastSignInAt ?? null,
      passwordSetAt: data.password_set_at,
    },
    centres,
  };
}

export async function getInviteOptions() {
  const viewer = await requireSuperAdmin();
  return { centres: await listCentreOptions(viewer) };
}
