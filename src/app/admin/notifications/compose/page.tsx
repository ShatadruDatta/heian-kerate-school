import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { listSchoolBatches } from "@/lib/data/school";

export const metadata: Metadata = { title: "Compose notice" };

const TEMPLATES: Record<string, { subject: string; body: string; audience: string }> = {
  overdue: {
    subject: "Training fee overdue",
    body: "Dear parent, the training fee for {student} is overdue. Please pay {amount} in the Student portal or at your centre. Thank you, HEIAN Karate School.",
    audience: "overdue",
  },
};

async function Compose({ searchParams }: { searchParams: PageProps<"/admin/notifications/compose">["searchParams"] }) {
  const query = await searchParams;
  const template = typeof query.template === "string" ? TEMPLATES[query.template] : undefined;
  const { centres, batches } = await listSchoolBatches();
  const back = { href: "/admin/notifications", label: "Notifications" };
  return (
    <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <Section>
        <DemoForm
          submitLabel="Send notice"
          secondary={back}
          fields={[
            {
              kind: "select",
              name: "audience",
              label: "Send to",
              required: true,
              span: 2,
              defaultValue: template?.audience,
              options: [
                { value: "all", label: "All families" },
                { value: "overdue", label: "Families with overdue fees" },
                ...centres.map((c) => ({ value: `centre:${c.id}`, label: `Families at ${c.name}` })),
                ...batches.map((b) => ({ value: `batch:${b.id}`, label: `${b.centre.name} · ${b.name}` })),
                { value: "staff", label: "Centre Managers" },
              ],
            },
            {
              kind: "radio",
              name: "channel",
              label: "Channel",
              required: true,
              defaultValue: "portal",
              options: [
                { value: "portal", label: "Portal notice" },
                { value: "email", label: "Email" },
                { value: "whatsapp", label: "WhatsApp (approved template)" },
                { value: "sms", label: "SMS (160 characters)" },
              ],
            },
            { kind: "text", name: "subject", label: "Subject", required: true, span: 2, defaultValue: template?.subject },
            { kind: "textarea", name: "body", label: "Message", required: true, rows: 6, defaultValue: template?.body, hint: "{student} and {amount} are filled in for each family." },
            { kind: "date", name: "sendOn", label: "Send on", hint: "Leave blank to send now." },
            { kind: "time", name: "sendAt", label: "At" },
          ]}
          success={{ title: "Notice queued", body: "Sample data: nothing was sent. In the live system messages go out through the notification queue, with delivery shown in the log.", links: [back] }}
        />
      </Section>
      <Section title="Good to know">
        <ul className="grid list-disc gap-2 pl-5 text-warm">
          <li>Families who opted out of WhatsApp get an SMS instead.</li>
          <li>Fee reminders on the 10th, 14th and 16th are sent automatically.</li>
          <li>Quiet hours: nothing is sent between 21:00 and 08:00.</li>
        </ul>
      </Section>
    </div>
  );
}

export default function ComposePage({ searchParams }: PageProps<"/admin/notifications/compose">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Compose notice" back={{ href: "/admin/notifications", label: "Notifications" }} sample />
      <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
        <Compose searchParams={searchParams} />
      </Suspense>
    </>
  );
}
