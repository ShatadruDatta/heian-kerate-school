import { guardAdminMutation } from "@/lib/auth/api";
import { publicEnv } from "@/lib/env";
import { databaseErrorResponse, jsonError, readJson } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { inviteManagerSchema } from "@/lib/validation/admin";

/**
 * POST /api/admin/managers: invite a Centre Manager by email (Super Admin).
 * 1. Supabase sends the invitation (template: supabase/templates/invite.html).
 * 2. setup_centre_manager() grants the role and centres, running as the Super Admin so it is audited.
 * If step 2 fails, the half-created account is removed.
 */
export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;
  const { viewer, supabase } = guard.ctx;

  const body = await readJson(request, inviteManagerSchema);
  if (!body.ok) return body.response;
  const input = body.data;

  const admin = createAdminClient();

  // Supabase re-sends an invitation to an existing unconfirmed account instead of failing, and the
  // clean-up below deletes the account if setup fails. Refusing existing emails up front means the
  // clean-up can only ever remove an account this request created. (Resending is a separate action.)
  const { data: existing, error: lookupError } = await admin
    .from("profiles")
    .select("id")
    .eq("email", input.email)
    .maybeSingle();
  if (lookupError) return databaseErrorResponse(lookupError);
  if (existing) {
    return jsonError(409, `${input.email} already has an account. Use a different email for this manager.`, {
      email: ["This email already has an account."],
    });
  }

  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(input.email, {
    data: { full_name: input.full_name },
    redirectTo: `${publicEnv().NEXT_PUBLIC_SITE_URL}/staff/set-password`,
  });

  if (inviteError || !invited?.user) {
    if (inviteError?.code === "email_exists" || inviteError?.status === 422) {
      return jsonError(409, `${input.email} already has an account. Use a different email for this manager.`);
    }
    console.error("Invitation failed", { code: inviteError?.code, status: inviteError?.status });
    return jsonError(502, "The invitation email couldn't be sent. Check the email settings and try again.");
  }

  const userId = invited.user.id;
  const { error: setupError } = await supabase.rpc("setup_centre_manager", {
    p_user_id: userId,
    p_full_name: input.full_name,
    p_title: input.title,
    p_centre_ids: input.centre_ids,
  });

  if (setupError) {
    await admin.auth.admin.deleteUser(userId);
    return databaseErrorResponse(setupError);
  }

  await admin.from("audit_logs").insert({
    organization_id: viewer.organizationId,
    actor_id: viewer.id,
    action: "staff.invited",
    entity_type: "profiles",
    entity_id: userId,
    context: { email: input.email, title: input.title, centre_ids: input.centre_ids },
  });

  return Response.json({ id: userId }, { status: 201 });
}
