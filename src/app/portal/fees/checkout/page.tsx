import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { EmptyState, PageSkeleton, Section, SummaryRows } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { requireActiveStudent, studentRef } from "@/lib/data/portal";
import { monthLabel } from "@/lib/dates";
import { ledgerFor } from "@/lib/demo/finance";
import { formatINR, formatPhone } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = { title: "Pay fees" };

async function Checkout() {
  const { student, today } = await requireActiveStudent();
  const ledger = ledgerFor(studentRef(student), today);
  const back = { href: "/portal/fees", label: "Fees and payments" };

  if (ledger.outstanding === 0) {
    return (
      <>
        <PageHead eyebrow="Student portal" title="Pay fees" back={back} />
        <Section>
          <EmptyState title="Nothing to pay" action={<ButtonLink href="/portal/payments" variant="outline">Payment history</ButtonLink>}>
            Every invoice for {student.name} is paid. The next invoice is issued on the 1st.
          </EmptyState>
        </Section>
      </>
    );
  }

  if (ledger.frozen) {
    return (
      <>
        <PageHead eyebrow="Student portal" title="Pay fees" back={back} />
        <Alert variant="destructive">
          <AlertDescription>
            Online payment is paused because three months are unpaid. Please pay {formatINR(ledger.outstanding)} at the office
            ({formatPhone(SCHOOL.phone)}) or to your Centre Manager. Online payment opens again once the account is up to date.
          </AlertDescription>
        </Alert>
        <div className="mt-4">
          <ButtonLink href="/portal/fees/overdue" variant="outline">
            See what’s owed
          </ButtonLink>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHead eyebrow="Student portal" title="Pay fees" sub={`${student.name} · ${student.code}`} back={back} sample />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <Section title="You’re paying for">
          <SummaryRows
            rows={ledger.unpaid.flatMap((invoice) => [
              { label: `${monthLabel(invoice.period)} training`, value: formatINR(invoice.trainingFee) },
              ...(invoice.penalty ? [{ label: "Late fee", value: formatINR(invoice.penalty) }] : []),
            ])}
            total={{ label: "Total", value: formatINR(ledger.outstanding) }}
          />
        </Section>
        <Section title="Payment method" description="Payments go through Razorpay. The school never sees your card or bank details.">
          <DemoForm
            columns={1}
            submitLabel={`Pay ${formatINR(ledger.outstanding)}`}
            secondary={back}
            fields={[
              {
                kind: "radio",
                name: "method",
                label: "Pay with",
                required: true,
                defaultValue: "upi",
                options: [
                  { value: "upi", label: "UPI (Google Pay, PhonePe, Paytm, BHIM)" },
                  { value: "card", label: "Debit or credit card" },
                  { value: "netbanking", label: "Net banking" },
                ],
              },
              { kind: "checkbox", name: "terms", label: "I agree to the fee and refund policy", required: true },
            ]}
            success={{
              title: "Payment received",
              body: "This is the sample portal, so no money moved. In the live portal Razorpay opens here, and the receipt appears under Payment history as soon as the payment is confirmed.",
              links: [
                { href: "/portal/payments", label: "Payment history" },
                { href: "/portal", label: "Back to dashboard" },
              ],
            }}
          />
        </Section>
      </div>
    </>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={4} />}>
      <Checkout />
    </Suspense>
  );
}
