import { guardAdminMutation } from "@/lib/auth/api";
import { databaseErrorResponse, jsonError, readJson } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateManagerSchema } from "@/lib/validation/admin";
import { uuid } from "@/lib/validation/common";

/** ~100 years: Supabase's way of saying "banned until further notice". */
const BAN_INDEFINITELY = "876000h";

/** PATCH /api/admin/managers/:id: change title or centres, or deactivate/reactivate (Super Admin). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/managers/[id]">) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;
  const { viewer, supabase } = guard.ctx;

  const id = uuid.safeParse((await ctx.params).id);
  if (!id.success) return jsonError(404, "Centre Manager not found.");
  const userId = id.data;

  const body = await readJson(request, updateManagerSchema);
  if (!body.ok) return body.response;
  const input = body.data;

  // The Super Admin can read every role row (RLS), so this confirms the target is a manager in this school.
  const { data: role } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("user_id", userId)
    .eq("role", "centre_manager")
    .maybeSingle();
  if (!role) return jsonError(404, "Centre Manager not found.");

  if (input.is_active === false && userId === viewer.id) {
    return jsonError(422, "You can't deactivate your own account.");
  }

  if (input.title) {
    const { error } = await supabase.from("staff_profiles").update({ title: input.title }).eq("user_id", userId);
    if (error) return databaseErrorResponse(error);
  }

  if (input.centre_ids) {
    const { error } = await supabase.rpc("set_manager_centres", { p_user_id: userId, p_centre_ids: input.centre_ids });
    if (error) return databaseErrorResponse(error);
  }

  if (input.is_active !== undefined) {
    // profiles.is_active is not writable by signed-in users (a deactivated user could otherwise
    // reactivate themselves), so the secret-key client changes it after the role check above.
    const admin = createAdminClient();
    const { error: profileError } = await admin.from("profiles").update({ is_active: input.is_active }).eq("id", userId);
    if (profileError) return databaseErrorResponse(profileError);

    // Access ends immediately through RLS (is_active); the ban also stops session refreshes.
    const { error: banError } = await admin.auth.admin.updateUserById(userId, {
      ban_duration: input.is_active ? "none" : BAN_INDEFINITELY,
    });
    if (banError) {
      console.error("Ban update failed", { code: banError.code });
      return jsonError(502, "The account was updated, but signing them out failed. Try again.");
    }

    await admin.from("audit_logs").insert({
      organization_id: viewer.organizationId,
      actor_id: viewer.id,
      action: input.is_active ? "staff.reactivated" : "staff.deactivated",
      entity_type: "profiles",
      entity_id: userId,
    });
  }

  return Response.json({ id: userId });
}
