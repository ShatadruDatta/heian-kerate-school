import type { Metadata } from "next";
import { ButtonLink } from "@/components/dojo/actions";
import { Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { timestampLabel } from "@/lib/dates";
import { MESSAGE_LOG, WHATSAPP_TEMPLATES } from "@/lib/demo/content";

export const metadata: Metadata = { title: "Notifications" };

const tone = { Delivered: "good", Published: "good", Sending: "warn", Scheduled: "neutral", "Partly failed": "bad" } as const;

export default function NotificationsPage() {
  const sent = MESSAGE_LOG.filter((m) => m.status !== "Scheduled");
  const delivered = sent.reduce((n, m) => n + m.delivered, 0);
  const failed = sent.reduce((n, m) => n + m.failed, 0);
  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Notifications"
        sub="Messages to families by portal, email, WhatsApp and SMS. Fee reminders go out automatically."
        actions={<ButtonLink href="/admin/notifications/compose">Compose notice</ButtonLink>}
        sample
      />
      <StatGrid>
        <Stat label="Sent this month" value={String(sent.length)} note={`${delivered} deliveries`} />
        <Stat label="Failed" value={String(failed)} tone={failed ? "warn" : "good"} note="Retried automatically up to 3 times" />
        <Stat label="Scheduled" value={String(MESSAGE_LOG.length - sent.length)} note="Waiting to send" />
      </StatGrid>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Section title="Message log" flush>
          <DataTable
            rows={MESSAGE_LOG}
            rowKey={(m) => m.id}
            columns={[
              { header: "Message", cell: (m) => <span className="block">{m.message}<span className="block text-xs font-normal text-warm">{m.audience}</span></span> },
              { header: "Channel", cell: (m) => m.channel, hide: "sm" },
              { header: "Sent", cell: (m) => timestampLabel(m.sentAt), hide: "lg" },
              { header: "Delivered", cell: (m) => `${m.delivered}/${m.recipients}`, align: "right", hide: "md" },
              { header: "Status", cell: (m) => <Pill tone={tone[m.status]}>{m.status}</Pill> },
            ]}
          />
        </Section>
        <Section title="WhatsApp templates" description="Meta must approve each template before it can be sent.">
          <ul className="divide-y divide-washi">
            {WHATSAPP_TEMPLATES.map((t) => {
              const [name, state] = t.replace(")", "").split(" (");
              return (
                <li key={t} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                  <code className="text-sm">{name}</code>
                  <Pill tone={state === "approved" ? "good" : "warn"}>{state[0].toUpperCase() + state.slice(1)}</Pill>
                </li>
              );
            })}
          </ul>
        </Section>
      </div>
    </>
  );
}
