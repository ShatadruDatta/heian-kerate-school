import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES: EmailOtpType[] = ["invite", "recovery", "email", "email_change"];

/**
 * GET /auth/confirm?token_hash=...&type=invite|recovery&next=/staff/set-password
 * Target of the staff invitation and password-reset emails. Exchanges the one-time token for a
 * session cookie, then continues to `next` (same-site paths only).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin, host } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const target = URL.parse(searchParams.get("next") ?? "/admin", origin);
  const next =
    target && ["http:", "https:"].includes(target.protocol) && target.host === host && !target.pathname.startsWith("//")
      ? `${target.pathname}${target.search}`
      : "/admin";

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) redirect(next);
  }

  redirect("/auth/error?reason=link");
}
