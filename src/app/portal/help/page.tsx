import type { Metadata } from "next";
import { Suspense } from "react";
import { ChevronDown } from "lucide-react";
import { Facts, Section, Skeleton } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { getFamily } from "@/lib/data/portal";
import { FAQS } from "@/lib/demo/content";
import { formatPhone } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = { title: "Help and support" };

async function Contacts() {
  const { active } = await getFamily();
  const centre = active?.enrolment?.centre;
  return (
    <Facts
      columns={1}
      items={[
        { label: "School office", value: `${formatPhone(SCHOOL.phone)} · ${SCHOOL.email}` },
        { label: "Office hours", value: SCHOOL.officeHours },
        ...(centre
          ? [{ label: `${centre.name} centre`, value: `${formatPhone(centre.phone)}${active?.enrolment?.batch.instructor ? ` · ${active.enrolment.batch.instructor}` : ""}` }]
          : []),
      ]}
    />
  );
}

export default function HelpPage() {
  return (
    <>
      <PageHead eyebrow="Student portal" title="Help and support" sub="Answers to common questions, and how to reach the school" />
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Section title="Common questions">
          <div className="divide-y divide-washi">
            {FAQS.map((faq) => (
              <details key={faq.q} className="group py-3 first:pt-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <ChevronDown aria-hidden className="size-4 shrink-0 text-warm transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 max-w-prose text-warm">{faq.a}</p>
              </details>
            ))}
          </div>
        </Section>
        <div className="grid content-start gap-5">
          <Section title="Contact">
            <Suspense fallback={<Skeleton className="h-28" />}>
              <Contacts />
            </Suspense>
          </Section>
          <Section title="Ask the office">
            <DemoForm
              columns={1}
              submitLabel="Send question"
              fields={[
                { kind: "select", name: "topic", label: "Topic", required: true, options: ["Fees and receipts", "Classes and timings", "Gradings and events", "Signing in", "Something else"] },
                { kind: "textarea", name: "message", label: "Your question", required: true, rows: 4 },
              ]}
              success={{ title: "Question sent", body: "The office replies within one working day, here under Notices and by SMS." }}
            />
          </Section>
        </div>
      </div>
    </>
  );
}
