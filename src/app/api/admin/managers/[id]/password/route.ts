import { guardAdminMutation } from "@/lib/auth/api";
import { jsonError, readJson } from "@/lib/http";
import { CENTRE_PASSWORD_RULE } from "@/lib/password";
import { createAdminClient } from "@/lib/supabase/admin";
import { setManagerPasswordSchema } from "@/lib/validation/admin";
import { uuid } from "@/lib/validation/common";

/**
 * POST /api/admin/managers/:id/password: the Super Admin sets a new sign-in password for a Centre
 * Manager, for example when they've forgotten it or the invitation never arrived. Body: {"password"}.
 *
 * The password goes straight to Supabase Auth, which keeps only a hash. It isn't stored, logged or
 * sent back here; the Super Admin's screen shows it once. A database trigger records when it was set
 * (profiles.password_set_at) and the audit log records who set it. Devices where the manager is
 * already signed in stay signed in: to cut access straight away, deactivate the account instead.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/managers/[id]/password">) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;
  const { viewer, supabase } = guard.ctx;

  const id = uuid.safeParse((await ctx.params).id);
  if (!id.success) return jsonError(404, "Centre Manager not found.");
  const userId = id.data;

  const body = await readJson(request, setManagerPasswordSchema);
  if (!body.ok) return body.response;

  // The Super Admin can read every role and profile row (RLS), so these confirm the target is an
  // active Centre Manager in this school.
  const [{ data: role }, { data: profile }] = await Promise.all([
    supabase.from("user_roles").select("user_id").eq("user_id", userId).eq("role", "centre_manager").maybeSingle(),
    supabase.from("profiles").select("is_active").eq("id", userId).maybeSingle(),
  ]);
  if (!role || !profile) return jsonError(404, "Centre Manager not found.");
  if (!profile.is_active) return jsonError(409, "This account is deactivated. Reactivate it before setting a password.");

  const admin = createAdminClient();
  // email_confirm: a manager who never opened the invitation can sign in with this password straight away.
  const { error } = await admin.auth.admin.updateUserById(userId, { password: body.data.password, email_confirm: true });
  if (error) {
    if (error.code === "weak_password") {
      return jsonError(422, "Check the highlighted fields.", { password: [`Supabase refused this password. ${CENTRE_PASSWORD_RULE}`] });
    }
    console.error("Setting a manager password failed", { code: error.code, status: error.status });
    return jsonError(502, "The password couldn't be set. Try again.");
  }

  await admin.from("audit_logs").insert({
    organization_id: viewer.organizationId,
    actor_id: viewer.id,
    action: "staff.password_set",
    entity_type: "profiles",
    entity_id: userId,
  });

  return Response.json({ id: userId });
}
