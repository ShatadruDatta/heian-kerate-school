import type { SignOutTo } from "@/components/sign-out-button";
import { rejectCrossSite } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

/** Each portal's sign-in page: "staff" is the Admin portal. */
const SIGN_IN: Record<SignOutTo, string> = {
  staff: "/staff/login",
  attendance: "/attendance/login",
  family: "/login",
};

/**
 * POST /auth/signout: ends the session on this device. Body: {"to": "staff" | "attendance" | "family"}.
 * Returns where to go next; the client navigates there (fetch can't follow a redirect into a page).
 */
export async function POST(request: Request) {
  const crossSite = rejectCrossSite(request);
  if (crossSite) return crossSite;

  const { to } = (await request.json().catch(() => ({}))) as { to?: string };
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });

  const signIn = to && Object.hasOwn(SIGN_IN, to) ? SIGN_IN[to as SignOutTo] : SIGN_IN.family;
  return Response.json({ redirectTo: `${signIn}?signed_out=1` });
}
