import "server-only";
import { getViewer, isStaff, isSuperAdmin, type Viewer } from "@/lib/auth/dal";
import { jsonError, rejectCrossSite } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

type Gate = "staff" | "super_admin";

export type ApiContext = {
  viewer: Viewer;
  supabase: Awaited<ReturnType<typeof createClient>>;
};

/**
 * Start of every mutating admin Route Handler: same-site JSON check, then role check.
 * The database still enforces row-level security on whatever the handler does next.
 */
export async function guardAdminMutation(
  request: Request,
  gate: Gate,
): Promise<{ ok: true; ctx: ApiContext } | { ok: false; response: Response }> {
  const crossSite = rejectCrossSite(request);
  if (crossSite) return { ok: false, response: crossSite };

  const viewer = await getViewer();
  if (!viewer) return { ok: false, response: jsonError(401, "Your session has ended. Sign in again.") };

  const allowed = gate === "super_admin" ? isSuperAdmin(viewer) : isStaff(viewer);
  if (!allowed) {
    return {
      ok: false,
      response: jsonError(403, gate === "super_admin" ? "Only the Super Admin can do this." : "Staff access only."),
    };
  }

  return { ok: true, ctx: { viewer, supabase: await createClient() } };
}
