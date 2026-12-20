import type { NextRequest } from "next/server";
import { redirectWithCookies, updateSession } from "@/lib/supabase/proxy";

/**
 * Refreshes the session cookie and sends signed-out visitors to the right sign-in page.
 * This is an optimistic check only: every page, Route Handler and database policy checks
 * access again (see src/lib/auth/dal.ts and the RLS policies).
 */
export async function proxy(request: NextRequest) {
  const { response, hasSession } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  if (!hasSession && pathname.startsWith("/admin")) {
    return redirectWithCookies(request, response, "/staff/login", pathname + search);
  }
  // The Centre Manager pages are the Attendance portal, which has its own sign-in page.
  if (!hasSession && pathname.startsWith("/manager")) {
    return redirectWithCookies(request, response, "/attendance/login", pathname + search);
  }
  if (!hasSession && pathname.startsWith("/portal")) {
    return redirectWithCookies(request, response, "/login", pathname + search);
  }

  return response;
}

export const config = {
  matcher: [
    // Everything except static files, images and the dispatcher (which authenticates with its own secret).
    "/((?!_next/static|_next/image|favicon.ico|api/jobs|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)",
  ],
};
