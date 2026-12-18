import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, Facts, PageSkeleton, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { getAdminScope, listLedgers } from "@/lib/data/school";
import { dateLabel, monthLabel } from "@/lib/dates";
import { pendingOfflinePayments } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Confirm offline payment" };

async function Confirm({ searchParams }: { searchParams: PageProps<"/admin/payments/confirm">["searchParams"] }) {
  const query = await searchParams;
  const [{ today }, ledgers] = await Promise.all([getAdminScope(), listLedgers()]);
  const payment = pendingOfflinePayments(ledgers, today).find((p) => p.reference === query.ref);
  if (!payment) {
    return (
      <Section>
        <EmptyState title="Payment not found">It may already have been confirmed. Check Collections.</EmptyState>
      </Section>
    );
  }
  const back = { href: "/admin/collections", label: "Collections" };
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Section title={`${formatINR(payment.amount)} from ${payment.student.name}`}>
        <Facts
          columns={1}
          items={[
            { label: "Reference", value: payment.reference },
            { label: "Student", value: `${payment.student.name} (${payment.student.code}) · ${payment.student.centre}` },
            { label: "For", value: monthLabel(payment.period) },
            { label: "Method", value: payment.method },
            { label: "Recorded", value: `${dateLabel(payment.recordedOn)} by ${payment.recordedBy}` },
          ]}
        />
      </Section>
      <Section title="Your check">
        <DemoForm
          columns={1}
          submitLabel="Confirm and issue receipt"
          secondary={back}
          fields={[
            {
              kind: "checkbox",
              name: "received",
              label: payment.method === "Cash" ? "The cash has been handed to the office" : "The UPI credit appears in the bank statement",
              required: true,
            },
            { kind: "text", name: "bankRef", label: "Bank or UPI reference", required: payment.method !== "Cash" },
            { kind: "textarea", name: "note", label: "Note", rows: 2 },
          ]}
          success={{
            title: "Payment confirmed",
            body: "Sample data: nothing was stored. In the live system the receipt is issued and the family is notified.",
            links: [back],
          }}
        />
      </Section>
    </div>
  );
}

export default function ConfirmPage({ searchParams }: PageProps<"/admin/payments/confirm">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Confirm offline payment" back={{ href: "/admin/collections", label: "Collections" }} sample />
      <Suspense fallback={<PageSkeleton tiles={0} rows={5} />}>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </>
  );
}
