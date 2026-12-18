import "server-only";
import { z } from "zod";
import { parseOrExplain } from "@/lib/env";

const serverSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1),
  CRON_SECRET: z.string().min(32, "CRON_SECRET must be at least 32 characters"),
  // "live" by default: with no live provider configured, messages simply wait in the outbox.
  // Set "log" only for local development (it marks messages as sent without sending them).
  NOTIFICATIONS_DRIVER: z.enum(["log", "live"]).default("live"),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | undefined;

/** Server-only secrets. Importing this file from a Client Component fails the build. */
export function serverEnv(): ServerEnv {
  cached ??= parseOrExplain(serverSchema, {
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    CRON_SECRET: process.env.CRON_SECRET,
    NOTIFICATIONS_DRIVER: process.env.NOTIFICATIONS_DRIVER,
  });
  return cached;
}
