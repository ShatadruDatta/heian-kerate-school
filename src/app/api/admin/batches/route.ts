import { revalidateTag } from "next/cache";
import { guardAdminMutation } from "@/lib/auth/api";
import { readJson } from "@/lib/http";
import { batchSchema } from "@/lib/validation/admin";
import { saveBatch } from "./save-batch";

/** POST /api/admin/batches: create a batch with its weekly schedule (Super Admin or the centre's manager). */
export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "staff");
  if (!guard.ok) return guard.response;

  const body = await readJson(request, batchSchema);
  if (!body.ok) return body.response;

  const saved = await saveBatch(guard.ctx, null, body.data);
  if (!saved.ok) return saved.response;
  revalidateTag("website", "max");
  return Response.json({ id: saved.id }, { status: 201 });
}
