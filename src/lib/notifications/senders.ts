import "server-only";
import type { Database } from "@/lib/supabase/database.types";

export type OutboxMessage = Database["public"]["Tables"]["notification_outbox"]["Row"];
export type Channel = Database["public"]["Enums"]["notification_channel"];

export type SendResult = { ok: true; providerMessageId?: string } | { ok: false; error: string };

export interface Sender {
  send(message: OutboxMessage): Promise<SendResult>;
}

/** Development driver: logs instead of sending, so flows can be tested without provider accounts. */
const logSender: Sender = {
  async send(message) {
    console.info(`[notifications:log] ${message.channel} ${message.template} -> ${message.recipient_address}`);
    return { ok: true, providerMessageId: `log-${message.id}` };
  },
};

/**
 * Which channels can be sent right now. Live providers are added in later phases:
 * Resend (email) in Phase 1B, Meta WhatsApp Cloud API in Phase 1D. Channels without a
 * sender are never claimed, so their messages wait in the outbox untouched.
 */
export function availableSenders(driver: "log" | "live"): Partial<Record<Channel, Sender>> {
  if (driver === "log") {
    return { email: logSender, whatsapp: logSender, sms: logSender };
  }
  return {};
}
