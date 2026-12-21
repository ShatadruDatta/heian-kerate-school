import { guardAdminMutation } from "@/lib/auth/api";
import { GALLERY_BUCKET, galleryPath } from "@/lib/gallery";
import { jsonError, readJson } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { galleryUploadSchema } from "@/lib/validation/admin";

/**
 * POST /api/admin/gallery/uploads: a one-off link to upload one gallery file (Super Admin).
 * The browser sends the file straight to Storage, so large videos never pass through this server.
 * The server picks the path; POST /api/admin/gallery then checks the stored file and lists it.
 */
export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;

  const body = await readJson(request, galleryUploadSchema);
  if (!body.ok) return body.response;

  const path = galleryPath(guard.ctx.viewer.organizationId, crypto.randomUUID(), body.data.content_type);
  const { data, error } = await createAdminClient().storage.from(GALLERY_BUCKET).createSignedUploadUrl(path);
  if (error) {
    console.error("Gallery upload link failed", error.message);
    return jsonError(503, "Uploads aren't available right now. Try again in a minute.");
  }
  return Response.json({ path: data.path, token: data.token }, { status: 201 });
}
