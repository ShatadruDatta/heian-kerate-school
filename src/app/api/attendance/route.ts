import { guardAdminMutation } from "@/lib/auth/api";
import { databaseErrorResponse, jsonError, readJson } from "@/lib/http";
import { saveAttendanceSchema } from "@/lib/validation/attendance";

/**
 * POST /api/attendance: save one class's register (Centre Manager for their own centres, or the
 * Super Admin). save_attendance() checks the centre, the correction window and every enrolment.
 */
export async function POST(request: Request) {
  const guard = await guardAdminMutation(request, "staff");
  if (!guard.ok) return guard.response;

  const body = await readJson(request, saveAttendanceSchema);
  if (!body.ok) return body.response;
  const { batchId, date, start, records } = body.data;

  const { data, error } = await guard.ctx.supabase.rpc("save_attendance", {
    p_batch_id: batchId,
    p_session_date: date,
    p_start_time: start,
    p_records: records.map((r) => ({ student_id: r.studentId, status: r.status })),
  });
  if (error) {
    // save_attendance raises its own plain-language refusals (closed register, other centre).
    if (error.code === "42501" && !error.message.startsWith("permission denied")) return jsonError(403, error.message);
    return databaseErrorResponse(error);
  }
  return Response.json({ sessionId: data }, { status: 200 });
}
