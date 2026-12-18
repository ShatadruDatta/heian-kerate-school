import type { Metadata } from "next";
import { AdmissionOutcome } from "@/components/admissions/outcome";
import { ButtonLink } from "@/components/dojo/actions";
import { Section } from "@/components/dojo/blocks";
import { formatPhone } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = { title: "Payment pending · Admissions" };

export default function PendingPage() {
  return (
    <AdmissionOutcome
      tone="warn"
      eyebrow="Admission application"
      title="Payment pending"
      sub="Your bank hasn’t confirmed the payment yet. The application is saved."
    >
      <Section title="What to do">
        <ul className="grid list-disc gap-2 pl-5 text-warm">
          <li>Don’t pay again. Most pending payments are confirmed within 30 minutes.</li>
          <li>We’ll send an SMS as soon as the payment is confirmed.</li>
          <li>If money left your account but the payment fails, the bank returns it within 5–7 working days.</li>
          <li>
            Still pending tomorrow? Call the office on {formatPhone(SCHOOL.phone)} and quote application A-2026-0119.
          </li>
        </ul>
      </Section>
      <div>
        <ButtonLink href="/" variant="outline">
          Back to the website
        </ButtonLink>
      </div>
    </AdmissionOutcome>
  );
}
