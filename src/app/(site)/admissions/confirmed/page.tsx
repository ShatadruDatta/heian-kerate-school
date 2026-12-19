import type { Metadata } from "next";
import { AdmissionOutcome } from "@/components/admissions/outcome";
import { ButtonLink } from "@/components/dojo/actions";
import { Facts, Section } from "@/components/dojo/blocks";
import { ADMISSION_FEE } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Application received · Admissions" };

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
      <Section title="Important notice">
        <p className="max-w-prose">
          We’ll send your application via WhatsApp. If you’ve provided an email address, we’ll also send a copy by email.
        </p>
      </Section>
      <div className="flex flex-wrap gap-2.5">
        <ButtonLink href="/">Back to the website</ButtonLink>
        <ButtonLink href="/login" variant="outline">
          Student portal
        </ButtonLink>
      </div>
    </AdmissionOutcome>
  );
}
