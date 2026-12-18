import type { Metadata } from "next";
import { AdmissionOutcome } from "@/components/admissions/outcome";
import { ButtonLink } from "@/components/dojo/actions";
import { Section } from "@/components/dojo/blocks";

export const metadata: Metadata = { title: "Payment unsuccessful · Admissions" };

export default function UnsuccessfulPage() {
  return (
    <AdmissionOutcome
      tone="bad"
      eyebrow="Admission application"
      title="Payment unsuccessful"
      sub="The payment was declined or cancelled, so the application hasn’t been submitted. Your answers are still saved in this tab."
    >
      <Section title="Try again">
        <ul className="grid list-disc gap-2 pl-5 text-warm">
          <li>Check the UPI app or card has enough balance and online payments turned on.</li>
          <li>Try a different method: UPI, card or net banking.</li>
          <li>If money left your account, the bank returns it within 5–7 working days.</li>
        </ul>
      </Section>
      <div className="flex flex-wrap gap-2.5">
        <ButtonLink href="/admissions/review">Try the payment again</ButtonLink>
        <ButtonLink href="/contact" variant="outline">
          Contact the office
        </ButtonLink>
      </div>
    </AdmissionOutcome>
  );
}
