import { revalidateTag } from "next/cache";
import { guardAdminMutation } from "@/lib/auth/api";
import { GALLERY_BUCKET } from "@/lib/gallery";
import { databaseErrorResponse, jsonError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { uuid } from "@/lib/validation/common";

/**
 * DELETE /api/admin/gallery/:id: take a photo or video off the website and delete the file
 * (Super Admin), for example when a family withdraws photo consent.
 */
export async function DELETE(request: Request, ctx: RouteContext<"/api/admin/gallery/[id]">) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;

  const id = uuid.safeParse((await ctx.params).id);
  if (!id.success) return jsonError(404, "That item isn't in the gallery.");

  const { data, error } = await guard.ctx.supabase
    .from("gallery_items")
    .delete()
    .eq("id", id.data)
    .select("storage_path")
    .maybeSingle();
  if (error) return databaseErrorResponse(error);
  if (!data) return jsonError(404, "That item isn't in the gallery any more.");

  const { error: removeError } = await createAdminClient().storage.from(GALLERY_BUCKET).remove([data.storage_path]);
  if (removeError) console.error("Gallery file not removed", data.storage_path, removeError.message);

  // Expire now, not stale-while-revalidate: a removed photo (consent withdrawn) must not be shown again.
  revalidateTag("gallery", { expire: 0 });
  return new Response(null, { status: 204 });
}
