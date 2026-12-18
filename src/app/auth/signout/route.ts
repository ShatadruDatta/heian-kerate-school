import { rejectCrossSite } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /auth/signout: ends the session on this device. Body: {"to": "staff" | "family"}.
 * Returns where to go next; the client navigates there (fetch can't follow a redirect into a page).
 */
export async function POST(request: Request) {
  const crossSite = rejectCrossSite(request);
  if (crossSite) return crossSite;

  const { to } = (await request.json().catch(() => ({}))) as { to?: string };
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });

  return Response.json({ redirectTo: to === "staff" ? "/staff/login?signed_out=1" : "/login?signed_out=1" });
}
