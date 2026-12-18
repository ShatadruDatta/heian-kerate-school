import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env.server";
import { jsonError } from "@/lib/http";
import { availableSenders, type Channel } from "@/lib/notifications/senders";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * POST /api/jobs/dispatch-notifications
 * Called every minute by Supabase Cron (pg_net) with `Authorization: Bearer <CRON_SECRET>`.
 * Sends a small batch from the outbox and records each result. Safe to call concurrently.
 */
export async function POST(request: Request) {
  const env = serverEnv();
  if (!hasValidSecret(request.headers.get("authorization"), env.CRON_SECRET)) {
    return jsonError(401, "Unauthorized.");
  }

  const senders = availableSenders(env.NOTIFICATIONS_DRIVER);
  const channels = Object.keys(senders) as Channel[];
  if (channels.length === 0) {
    return Response.json({ claimed: 0, note: "No notification channels are configured yet." });
  }

  const admin = createAdminClient();
  const { data: batch, error } = await admin.rpc("claim_notifications", {
    p_channels: channels,
    p_limit: 20,
    p_lease_seconds: 120,
  });
  if (error) {
    console.error("Claiming notifications failed", { code: error.code });
    return jsonError(500, "Couldn't read the outbox.");
  }

  let sent = 0;
  let failed = 0;
  for (const message of batch ?? []) {
    const sender = senders[message.channel];
    const result = sender
      ? await sender.send(message).catch((e: unknown) => ({ ok: false as const, error: String(e) }))
      : { ok: false as const, error: `No sender for ${message.channel}` };

    await admin.rpc("complete_notification", {
      p_id: message.id,
      p_success: result.ok,
      p_provider_message_id: (result.ok ? result.providerMessageId : undefined) as string,
      p_error: (result.ok ? undefined : result.error) as string,
    });
    if (result.ok) sent++;
    else failed++;
  }

  return Response.json({ claimed: batch?.length ?? 0, sent, failed });
}

function hasValidSecret(header: string | null, secret: string) {
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header ?? "");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
