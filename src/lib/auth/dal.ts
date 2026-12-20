import "server-only";
import { io } from "next/cache";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type AppRole = Database["public"]["Enums"]["app_role"];

export type Viewer = {
  id: string;
  organizationId: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  roles: AppRole[];
};

/**
 * The signed-in person, or null. Verifies the session token and reads roles from the database on
 * every request, so a deactivated account loses access immediately. Deduplicated per request.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  // Sign-in state is always per request. Without this, runtime prefetches (which can read
  // cookies) would reach getClaims(), which checks token expiry against the clock.
  await io();
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return null;

  const [{ data: profile }, { data: roleRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, organization_id, full_name, email, phone, is_active")
      .eq("id", userId)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
  ]);

  if (!profile || !profile.is_active) return null;

  return {
    id: profile.id,
    organizationId: profile.organization_id,
    fullName: profile.full_name,
    email: profile.email,
    phone: profile.phone,
    roles: (roleRows ?? []).map((row) => row.role),
  };
});

export const isSuperAdmin = (viewer: Viewer) => viewer.roles.includes("super_admin");
export const isCentreManager = (viewer: Viewer) => viewer.roles.includes("centre_manager");
export const isStaff = (viewer: Viewer) => isSuperAdmin(viewer) || isCentreManager(viewer);
export const isFamily = (viewer: Viewer) => viewer.roles.includes("guardian") || viewer.roles.includes("student");

/** Staff only. Anyone else goes to `signIn`: the sign-in page of the portal they were opening. */
export async function requireStaff(signIn = "/staff/login"): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect(signIn);
  if (!isStaff(viewer)) redirect(`${signIn}?error=not_staff`);
  return viewer;
}

/** For the Admin portal (/admin). Centre Managers are sent to the Attendance portal (/manager). */
export async function requireSuperAdmin(): Promise<Viewer> {
  const viewer = await requireStaff();
  if (!isSuperAdmin(viewer)) redirect("/manager");
  return viewer;
}

/** For the Attendance portal (/manager). The Super Admin works from the Admin portal (/admin) instead. */
export async function requireManager(): Promise<Viewer> {
  const viewer = await requireStaff("/attendance/login");
  if (!isCentreManager(viewer)) redirect("/admin");
  return viewer;
}

/** For the Student portal. */
export async function requireFamily(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  if (!isFamily(viewer)) redirect(isSuperAdmin(viewer) ? "/admin" : isStaff(viewer) ? "/manager" : "/login");
  return viewer;
}

export function roleLabel(viewer: Viewer): string {
  if (isSuperAdmin(viewer)) return "Super Admin";
  if (isCentreManager(viewer)) return "Centre Manager";
  return "Parent";
}
