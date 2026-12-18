import type { Metadata } from "next";
import Link from "next/link";
import { AdmissionReview } from "@/components/admissions/review";
import { AdmissionStep } from "@/components/admissions/steps";
import { Section, SummaryRows } from "@/components/dojo/blocks";
import { ADMISSION_FEE } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Review and pay · Admissions" };

export default function ReviewStep() {
  return (
    <AdmissionStep
      current="/admissions/review"
      title="Review and pay"
      sub="Check the details, then pay the admission fee to submit the application."
      aside={
        <>
          <Section title="Admission fee">
            <SummaryRows
              rows={[{ label: "Admission and first month’s training", value: formatINR(ADMISSION_FEE) }]}
              total={{ label: "To pay now", value: formatINR(ADMISSION_FEE) }}
            />
            <p className="mt-2 text-sm text-warm">
              Paid securely through Razorpay by UPI, card or net banking. Refunded in full if the school can’t offer a place.
            </p>
          </Section>
          <Section title="Sample outcomes">
            <p className="text-sm text-warm">The demo always succeeds. To see the other results:</p>
            <ul className="mt-2 grid gap-1.5 text-sm font-semibold">
              <li>
                <Link href="/admissions/pending" className="text-vermilion hover:underline">
                  Payment pending
                </Link>
              </li>
              <li>
                <Link href="/admissions/unsuccessful" className="text-vermilion hover:underline">
                  Payment unsuccessful
                </Link>
              </li>
            </ul>
          </Section>
        </>
      }
    >
      <AdmissionReview fee={formatINR(ADMISSION_FEE)} />
    </AdmissionStep>
  );
}
