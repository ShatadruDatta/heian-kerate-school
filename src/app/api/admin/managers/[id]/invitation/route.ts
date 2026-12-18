import { guardAdminMutation } from "@/lib/auth/api";
import { publicEnv } from "@/lib/env";
import { jsonError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { uuid } from "@/lib/validation/common";

/**
 * POST /api/admin/managers/:id/invitation: send a fresh invitation to a Centre Manager who hasn't
 * accepted yet (Super Admin). Invitation links expire, so this is the way back in.
 * For an unconfirmed account Supabase re-sends the invite email and invalidates the old link.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/admin/managers/[id]/invitation">) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;
  const { viewer, supabase } = guard.ctx;

  const id = uuid.safeParse((await ctx.params).id);
  if (!id.success) return jsonError(404, "Centre Manager not found.");
  const userId = id.data;

  const { data: role } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("user_id", userId)
    .eq("role", "centre_manager")
    .maybeSingle();
  if (!role) return jsonError(404, "Centre Manager not found.");

  const admin = createAdminClient();
  const { data: found, error: userError } = await admin.auth.admin.getUserById(userId);
  if (userError || !found.user?.email) return jsonError(404, "Centre Manager not found.");
  if (found.user.email_confirmed_at) {
    return jsonError(409, "They've already accepted the invitation. They can reset their password from the sign-in page.");
  }

  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(found.user.email, {
    redirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/staff/set-password`,
  });
  if (inviteError) {
    if (inviteError.status === 429) return jsonError(429, "Too many emails were sent. Wait a few minutes, then try again.");
    console.error("Re-invitation failed", { code: inviteError.code, status: inviteError.status });
    return jsonError(502, "The invitation email couldn't be sent. Check the email settings and try again.");
  }

  await admin.from("audit_logs").insert({
    organization_id: viewer.organizationId,
    actor_id: viewer.id,
    action: "staff.reinvited",
    entity_type: "profiles",
    entity_id: userId,
  });

  return Response.json({ id: userId });
}
