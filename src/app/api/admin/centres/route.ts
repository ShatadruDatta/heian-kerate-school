import { revalidateTag } from "next/cache";
import { guardAdminMutation } from "@/lib/auth/api";
import { databaseErrorResponse, readJson } from "@/lib/http";
import { centreSchema } from "@/lib/validation/admin";

/** POST /api/admin/centres: create a training centre (Super Admin). */
export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "super_admin");
  if (!guard.ok) return guard.response;

  const body = await readJson(request, centreSchema);
  if (!body.ok) return body.response;

  const { data, error } = await guard.ctx.supabase.from("centres").insert(body.data).select("id").single();
  if (error) return databaseErrorResponse(error, { duplicate: `Centre ID ${body.data.code} is already in use.` });

  revalidateTag("website", "max");
  return Response.json({ id: data.id }, { status: 201 });
}
