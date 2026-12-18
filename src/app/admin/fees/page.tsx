import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { DataTable } from "@/components/dojo/table";
import { listSchoolBatches } from "@/lib/data/school";
import { dateLabel } from "@/lib/dates";
import { feeStructures } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Fee structures" };

async function Fees() {
  const { batches } = await listSchoolBatches();
  const active = batches.filter((b) => b.status === "active");
  const rows = feeStructures(active.map((b) => ({ centre: b.centre.name, batch: b.name })));
  return (
    <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <Section title="Current fees" flush>
        <DataTable
          rows={rows}
          rowKey={(r) => `${r.centre}-${r.batch}`}
          columns={[
            { header: "Centre", cell: (r) => r.centre },
            { header: "Batch", cell: (r) => r.batch },
            { header: "Monthly", cell: (r) => formatINR(r.monthly), align: "right" },
            { header: "Admission", cell: (r) => formatINR(r.admission), align: "right", hide: "sm" },
            { header: "Grading", cell: (r) => formatINR(r.grading), align: "right", hide: "md" },
            { header: "From", cell: (r) => dateLabel(r.effectiveFrom), hide: "lg" },
          ]}
        />
      </Section>
      <Section title="Schedule a fee change" description="New amounts apply to invoices issued on or after the start date. Past invoices never change.">
        <DemoForm
          columns={1}
          submitLabel="Schedule change"
          fields={[
            { kind: "select", name: "batch", label: "Batch", required: true, options: active.map((b) => ({ value: b.id, label: `${b.centre.name} · ${b.name}` })) },
            { kind: "number", name: "monthly", label: "Monthly fee", required: true, prefix: "₹", inputMode: "numeric" },
            { kind: "number", name: "grading", label: "Grading fee", prefix: "₹", inputMode: "numeric" },
            { kind: "month", name: "from", label: "Starts with the invoice for", required: true },
            { kind: "checkbox", name: "notify", label: "Tell families a month before it starts", defaultChecked: true },
          ]}
          success={{ title: "Fee change scheduled", body: "Sample data: nothing was stored." }}
        />
      </Section>
    </div>
  );
}

export default function FeesPage() {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Fee structures" sub="Fees by centre and batch, with the date each one took effect." sample />
      <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
        <Fees />
      </Suspense>
    </>
  );
}
