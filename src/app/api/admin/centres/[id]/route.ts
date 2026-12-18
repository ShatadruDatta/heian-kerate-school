import { revalidateTag } from "next/cache";
import { guardAdminMutation } from "@/lib/auth/api";
import { databaseErrorResponse, jsonError, readJson } from "@/lib/http";
import { centreSchema } from "@/lib/validation/admin";
import { uuid } from "@/lib/validation/common";

/** PATCH /api/admin/centres/:id: update a centre, including closing it (status inactive). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/admin/centres/[id]">) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;

  const id = uuid.safeParse((await ctx.params).id);
  if (!id.success) return jsonError(404, "Centre not found.");

  const body = await readJson(request, centreSchema);
  if (!body.ok) return body.response;

  const { data, error } = await guard.ctx.supabase
    .from("centres")
    .update(body.data)
    .eq("id", id.data)
    .select("id")
    .maybeSingle();
  if (error) return databaseErrorResponse(error, { duplicate: `Centre ID ${body.data.code} is already in use.` });
  if (!data) return jsonError(404, "Centre not found.");

  revalidateTag("website", "max");
  return Response.json({ id: data.id });
}
