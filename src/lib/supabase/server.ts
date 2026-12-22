import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Supabase client acting as the signed-in user, so row-level security applies.
 * Reads cookies: with Cache Components, call it only inside a <Suspense> boundary,
 * a Route Handler, or a Server Function.
 */
export async function createClient() {
  return sessionClient(publicEnv().NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
}

/**
 * For signing someone in from the server (the Attendance portal's centre sign-in), and for nothing
 * else. It sends the visitor's IP in `sb-forwarded-for`, so Supabase Auth's sign-in limit counts each
 * visitor separately instead of everyone behind this server's one address; Supabase honours that
 * header only with the secret key, and only once "IP address forwarding" is on for the project.
 * The session it creates is stored in the visitor's cookies like createClient()'s.
 */
export async function createSignInClient(visitorIp: string | null) {
  return sessionClient(serverEnv().SUPABASE_SECRET_KEY, visitorIp ? { "sb-forwarded-for": visitorIp } : undefined);
}

async function sessionClient(key: string, headers?: Record<string, string>) {
  const cookieStore = await cookies();

  return createServerClient<Database>(publicEnv().NEXT_PUBLIC_SUPABASE_URL, key, {
    global: headers ? { headers } : undefined,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, which can't set cookies. proxy.ts refreshes sessions instead.
        }
      },
    },
  });
}
