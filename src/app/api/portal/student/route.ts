import { cookies } from "next/headers";
import { z } from "zod";
import { getViewer, isFamily } from "@/lib/auth/dal";
import { STUDENT_COOKIE } from "@/lib/data/portal";
import { jsonError, readJson, rejectCrossSite } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  studentId: z.uuid("Choose a child."),
});

/**
 * POST /api/portal/student: choose which child the portal shows. The OTP sign-in is the only
 * check (client rule L1, decided 19 Dec 2026: no date-of-birth step). Row-level security limits
 * the lookup to the signed-in family's own children, so another child's ID finds nothing.
 */
export async function POST(request: Request) {
  const crossSite = rejectCrossSite(request);
  if (crossSite) return crossSite;

  const viewer = await getViewer();
  if (!viewer) return jsonError(401, "Your session has ended. Sign in again.");
  if (!isFamily(viewer)) return jsonError(403, "The Student portal is for parents and students.");

  const body = await readJson(request, schema);
  if (!body.ok) return body.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("students")
    .select("id")
    .eq("id", body.data.studentId)
    .maybeSingle();
  if (error) return jsonError(500, "Something went wrong on our side. Try again in a minute.");
  if (!data) return jsonError(404, "That student isn’t linked to your mobile number. Choose one of the children shown.");

  (await cookies()).set(STUDENT_COOKIE, data.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return Response.json({ ok: true });
}
