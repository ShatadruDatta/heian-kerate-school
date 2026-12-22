import { revalidateTag } from "next/cache";
import { guardAdminMutation } from "@/lib/auth/api";
import { jsonError, readJson } from "@/lib/http";
import { batchSchema } from "@/lib/validation/admin";
import { uuid } from "@/lib/validation/common";
import { saveBatch } from "../save-batch";

/** PATCH /api/admin/batches/:id: update a batch and replace its weekly schedule (Super Admin). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/batches/[id]">) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;

  const id = uuid.safeParse((await ctx.params).id);
  if (!id.success) return jsonError(404, "Batch not found.");

  const body = await readJson(request, batchSchema);
  if (!body.ok) return body.response;

  const saved = await saveBatch(guard.ctx, id.data, body.data);
  if (!saved.ok) return saved.response;
  revalidateTag("website", "max");
  return Response.json({ id: saved.id });
}
