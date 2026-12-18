import type { Metadata } from "next";
import { AdmissionOutcome } from "@/components/admissions/outcome";
import { ButtonLink } from "@/components/dojo/actions";
import { Facts, Section } from "@/components/dojo/blocks";
import { ADMISSION_FEE } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Application received · Admissions" };

const NEXT = [
  { title: "The office checks the application", body: "Usually within two working days. We may call if a document is unclear." },
  { title: "You get the student ID by SMS", body: "Once approved, the student ID (for example HKS-2026-00100) is issued and the parent portal opens." },
  { title: "Training starts", body: "Come to the next class of the chosen batch, 10 minutes early. A gi can be bought at the centre." },
];

export default function ConfirmedPage() {
  return (
    <AdmissionOutcome
      tone="good"
      eyebrow="Admission application"
      title="Application received"
      sub="Thank you. The payment went through and the application is with the school office."
    >
      <Section title="Summary">
        <Facts
          items={[
            { label: "Application", value: "A-2026-0119" },
            { label: "Status", value: "Pending approval" },
            { label: "Paid", value: `${formatINR(ADMISSION_FEE)} by UPI` },
            { label: "Receipt", value: "HKS-RCP-2026-12100" },
          ]}
        />
      </Section>
      <Section title="What happens next">
        <ol className="grid gap-4">
          {NEXT.map((step, i) => (
            <li key={step.title} className="flex gap-3.5">
              <span className="type-display grid size-8 shrink-0 place-items-center rounded-full bg-ink text-ivory">{i + 1}</span>
              <span>
                <span className="block font-bold">{step.title}</span>
                <span className="block text-warm">{step.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </Section>
      <div className="flex flex-wrap gap-2.5">
        <ButtonLink href="/">Back to the website</ButtonLink>
        <ButtonLink href="/login" variant="outline">
          Parent portal
        </ButtonLink>
      </div>
    </AdmissionOutcome>
  );
}
