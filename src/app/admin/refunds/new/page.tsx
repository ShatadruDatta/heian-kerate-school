import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";

export const metadata: Metadata = { title: "Refund or reversal" };

async function Refund({ searchParams }: { searchParams: PageProps<"/admin/refunds/new">["searchParams"] }) {
  const query = await searchParams;
  return (
    <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <Section>
        <DemoForm
          danger
          submitLabel="Send for refund"
          secondary={{ href: "/admin/billing", label: "Cancel" }}
          fields={[
            { kind: "text", name: "receipt", label: "Receipt number", required: true, defaultValue: typeof query.receipt === "string" ? query.receipt : undefined, placeholder: "HKS-RCP-2026-12017" },
            { kind: "number", name: "amount", label: "Amount", required: true, prefix: "₹", inputMode: "numeric" },
            {
              kind: "radio",
              name: "kind",
              label: "Type",
              required: true,
              options: [
                { value: "refund", label: "Refund: money goes back to the family" },
                { value: "reversal", label: "Reversal: the payment was recorded by mistake" },
              ],
            },
            { kind: "select", name: "method", label: "Refund to", options: ["Original Razorpay payment", "Cash at the office", "Bank transfer"] },
            { kind: "textarea", name: "reason", label: "Reason", required: true, rows: 3 },
          ]}
          success={{ title: "Refund requested", body: "Sample data: nothing was stored.", links: [{ href: "/admin/billing", label: "Billing and penalties" }] }}
        />
      </Section>
      <Section title="Rules">
        <ul className="grid list-disc gap-2 pl-5 text-warm">
          <li>Only the Super Admin can refund or reverse a payment.</li>
          <li>The original receipt stays. A reversal receipt is issued alongside it.</li>
          <li>Razorpay refunds reach the family in 5–7 working days.</li>
          <li>Rejected admissions are refunded in full.</li>
        </ul>
      </Section>
    </div>
  );
}

export default function RefundPage({ searchParams }: PageProps<"/admin/refunds/new">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Refund or reversal" back={{ href: "/admin/billing", label: "Billing and penalties" }} sample />
      <Suspense fallback={<PageSkeleton tiles={0} rows={5} />}>
        <Refund searchParams={searchParams} />
      </Suspense>
    </>
  );
}
