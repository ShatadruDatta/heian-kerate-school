import { revalidateTag } from "next/cache";
import { guardAdminMutation } from "@/lib/auth/api";
import { GALLERY_BUCKET, galleryFileProblem, isGalleryContentType, mediaFor } from "@/lib/gallery";
import { databaseErrorResponse, jsonError, readJson } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { galleryItemSchema } from "@/lib/validation/admin";

/**
 * POST /api/admin/gallery: list an uploaded file on the website gallery (Super Admin).
 * Trusts nothing the browser says about the file: it reads the stored file's type and size, and
 * removes the file if it doesn't qualify or the row can't be saved, so no unlisted files pile up.
 */
export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;
  const { viewer, supabase } = guard.ctx;

  const body = await readJson(request, galleryItemSchema);
  if (!body.ok) return body.response;
  const { path, title, caption, album } = body.data;
  if (!path.startsWith(`${viewer.organizationId}/`)) return jsonError(422, "Upload the file again.");

  const storage = createAdminClient().storage.from(GALLERY_BUCKET);
  const { data: stored, error: infoError } = await storage.info(path);
  if (infoError || !stored) return jsonError(422, "The file didn't finish uploading. Upload it again.");

  const discard = async () => {
    const { error } = await storage.remove([path]);
    if (error) console.error("Gallery file not removed", path, error.message);
  };

  const type = stored.contentType ?? "";
  const size = stored.size ?? 0;
  const problem = galleryFileProblem({ type, size });
  if (problem || !isGalleryContentType(type)) {
    await discard();
    return jsonError(422, problem ?? "Choose another file.");
  }

  const { data, error } = await supabase
    .from("gallery_items")
    .insert({
      title,
      caption,
      album,
      media: mediaFor(type),
      storage_path: path,
      content_type: type,
      size_bytes: size,
      consent_confirmed: true,
      created_by: viewer.id,
    })
    .select("id")
    .single();
  if (error) {
    if (error.code !== "23505") await discard();
    return databaseErrorResponse(error, { duplicate: "This file is already in the gallery." });
  }

  // Expire now, not stale-while-revalidate: the dialog tells the Super Admin it's on the page now.
  revalidateTag("gallery", { expire: 0 });
  return Response.json({ id: data.id }, { status: 201 });
}
