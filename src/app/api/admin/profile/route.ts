import { guardAdminMutation } from "@/lib/auth/api";
import { databaseErrorResponse, readJson } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateProfileSchema } from "@/lib/validation/admin";

/**
 * PATCH /api/admin/profile: the signed-in Super Admin changes their own name and mobile number.
 * Body: {"full_name", "phone"}, both required.
 *
 * Only ever the caller's own row. Signed-in users may change only their name themselves (a guardian's
 * phone is how they sign in, so the column isn't open to them), so the server writes this one row
 * and the audit log records who changed what. The password is changed on the page itself, through
 * Supabase Auth, and never comes here.
 */
export async function PATCH(request: Request) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;
  const { viewer } = guard.ctx;

  const body = await readJson(request, updateProfileSchema);
  if (!body.ok) return body.response;
  const next = { full_name: body.data.full_name, phone: body.data.phone };

  const admin = createAdminClient();
  const { error } = await admin.from("profiles").update(next).eq("id", viewer.id);
  if (error) return databaseErrorResponse(error);

  await admin.from("audit_logs").insert({
    organization_id: viewer.organizationId,
    actor_id: viewer.id,
    action: "profile.updated",
    entity_type: "profiles",
    entity_id: viewer.id,
    old_data: { full_name: viewer.fullName, phone: viewer.phone },
    new_data: next,
  });

  return Response.json({ id: viewer.id });
}
