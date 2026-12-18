import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { listLedgers } from "@/lib/data/school";

export const metadata: Metadata = { title: "New fee adjustment" };

async function Adjustment({ searchParams }: { searchParams: PageProps<"/admin/adjustments/new">["searchParams"] }) {
  const query = await searchParams;
  const ledgers = await listLedgers();
  const invoices = ledgers.flatMap((l) => l.invoices.slice(0, 2).map((i) => ({ value: i.number, label: `${i.number} · ${l.student.name}` })));
  return (
    <Section>
      <DemoForm
        submitLabel="Save adjustment"
        secondary={{ href: "/admin/billing", label: "Cancel" }}
        fields={[
          { kind: "select", name: "invoice", label: "Invoice", required: true, span: 2, options: invoices, defaultValue: typeof query.invoice === "string" ? query.invoice : undefined },
          {
            kind: "radio",
            name: "type",
            label: "Type",
            required: true,
            options: ["Waive late fee", "Sibling discount", "Scholarship", "Extra charge", "Unfreeze account"],
          },
          { kind: "number", name: "amount", label: "Amount", required: true, prefix: "₹", inputMode: "numeric", hint: "For a discount, enter the amount to take off." },
          { kind: "textarea", name: "reason", label: "Reason", required: true, rows: 3, hint: "Shown in the audit history and on the family’s invoice." },
        ]}
        success={{ title: "Adjustment saved", body: "Sample data: nothing was stored.", links: [{ href: "/admin/billing", label: "Billing and penalties" }] }}
      />
    </Section>
  );
}

export default function AdjustmentPage({ searchParams }: PageProps<"/admin/adjustments/new">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="New fee adjustment" back={{ href: "/admin/billing", label: "Billing and penalties" }} sample />
      <Suspense fallback={<PageSkeleton tiles={0} rows={5} />}>
        <Adjustment searchParams={searchParams} />
      </Suspense>
    </>
  );
}
