import { cookies } from "next/headers";
import { z } from "zod";
import { getViewer, isFamily } from "@/lib/auth/dal";
import { STUDENT_COOKIE } from "@/lib/data/portal";
import { jsonError, readJson, rejectCrossSite } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  studentId: z.uuid("Choose a child."),
  dateOfBirth: z.iso.date("Enter the date of birth as day, month and year."),
});

/**
 * POST /api/portal/student: choose which child the portal shows. The date of birth is a second
 * check on top of the OTP sign-in (client rule L1); row-level security already limits the lookup
 * to the family's own children. Supabase Auth rate-limits the sign-ins this depends on.
 */
export async function POST(request: Request) {
  const crossSite = rejectCrossSite(request);
  if (crossSite) return crossSite;

  const viewer = await getViewer();
  if (!viewer) return jsonError(401, "Your session has ended. Sign in again.");
  if (!isFamily(viewer)) return jsonError(403, "The family portal is for parents and students.");

  const body = await readJson(request, schema);
  if (!body.ok) return body.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("students")
    .select("id, date_of_birth")
    .eq("id", body.data.studentId)
    .maybeSingle();
  if (error) return jsonError(500, "Something went wrong on our side. Try again in a minute.");
  if (!data || data.date_of_birth !== body.data.dateOfBirth) {
    return jsonError(422, "That date of birth doesn’t match our records.", {
      dateOfBirth: ["That date of birth doesn’t match our records."],
    });
  }

  (await cookies()).set(STUDENT_COOKIE, data.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return Response.json({ ok: true });
}
