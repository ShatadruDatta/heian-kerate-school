import "server-only";
import type { ApiContext } from "@/lib/auth/api";
import { databaseErrorResponse } from "@/lib/http";
import type { BatchValues } from "@/lib/validation/admin";

/** Saves a batch and its schedule in one transaction through save_batch() (RLS applies). */
export async function saveBatch(ctx: ApiContext, batchId: string | null, batch: BatchValues) {
  const { data, error } = await ctx.supabase.rpc("save_batch", {
    p_batch_id: batchId as string,
    p_centre_id: batch.centre_id,
    p_name: batch.name,
    p_mentor_id: batch.mentor_id as string,
    p_age_group: batch.age_group as string,
    p_skill_level: batch.skill_level as string,
    p_capacity: batch.capacity as number,
    p_status: batch.status,
    p_schedules: batch.schedules,
  });

  if (error) {
    return {
      ok: false as const,
      response: databaseErrorResponse(error, { duplicate: `This centre already has a batch called "${batch.name}".` }),
    };
  }
  return { ok: true as const, id: data };
}
