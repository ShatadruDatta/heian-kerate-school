import { isIP } from "node:net";
import { jsonError, readJson, rejectCrossSite } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSignInClient } from "@/lib/supabase/server";
import { centreSignInSchema } from "@/lib/validation/attendance";

/**
 * POST /api/attendance/sign-in: the Attendance portal's sign-in. A Centre Manager picks their centre
 * and types the password the Super Admin set for them (Password column on Centres). The server tries
 * that password against the centre's active managers, so the register still records who took it.
 * Supabase Auth checks the password and rate-limits attempts per visitor IP.
 */
export async function POST(request: Request) {
  const crossSite = rejectCrossSite(request);
  if (crossSite) return crossSite;

  const body = await readJson(request, centreSignInSchema);
  if (!body.ok) return body.response;
  const { centre_id, password } = body.data;

  const admin = createAdminClient();
  const { data: centre, error } = await admin
    .from("centres")
    .select(
      "name, status, staff_centre_assignments(manager:profiles!staff_centre_assignments_user_id_fkey(email, is_active, password_set_at))",
    )
    .eq("id", centre_id)
    .maybeSingle();
  if (error) {
    console.error("Centre sign-in lookup failed", error.message);
    return jsonError(503, "Sign-in isn't available right now. Try again in a minute.");
  }
  if (!centre || centre.status !== "active") {
    return jsonError(404, "That centre isn't open for sign-in. Choose your centre again.", {
      centre_id: ["Choose your centre."],
    });
  }

  // Managers with a password, most recently set first.
  const managers = centre.staff_centre_assignments
    .flatMap(({ manager }) => (manager?.is_active && manager.email && manager.password_set_at ? [manager] : []))
    .sort((a, b) => (b.password_set_at ?? "").localeCompare(a.password_set_at ?? ""));
  if (managers.length === 0) {
    return jsonError(409, `${centre.name} has no password yet. Ask the school office to set one.`);
  }

  const supabase = await createSignInClient(visitorIp(request));
  for (const manager of managers) {
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: manager.email!, password });
    if (!signInError) return Response.json({ ok: true });
    if (signInError.status === 429) return jsonError(429, "Too many attempts. Wait a few minutes, then try again.");
    // A wrong password (invalid_credentials) or an account that can't sign in: try the next manager.
    if (!signInError.status || signInError.status >= 500) {
      console.error("Centre sign-in failed", signInError.code ?? signInError.status, signInError.message);
      return jsonError(503, "Sign-in isn't available right now. Try again in a minute.");
    }
  }
  return jsonError(401, `That isn't the password for ${centre.name}.`, {
    password: [`That isn't the password for ${centre.name}. Check it and try again.`],
  });
}

/**
 * The visitor's IP, as set by the hosting platform (Vercel overwrites both headers, so a visitor
 * can't choose their own). Null in local development, where Supabase sees this machine's address.
 */
function visitorIp(request: Request): string | null {
  const candidate = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0];
  const ip = candidate?.trim() ?? "";
  return isIP(ip) ? ip : null;
}
