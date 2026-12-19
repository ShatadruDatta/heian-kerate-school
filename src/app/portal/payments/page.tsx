import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { DataTable } from "@/components/dojo/table";
import { getFamily, studentRef } from "@/lib/data/portal";
import { dateLabel, shortMonthLabel } from "@/lib/dates";
import { ledgerFor, paymentsFor } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Payment history" };

async function Payments() {
  const { students, today } = await getFamily();
  const payments = paymentsFor(students.map((s) => ledgerFor(studentRef(s), today)));
  const year = today.slice(0, 4);
  const thisYear = payments.filter((p) => p.paidOn?.startsWith(year));
  const several = students.length > 1;

  return (
    <>
      <PageHead
        eyebrow="Student portal"
        title="Payment history"
        sub={several ? `All payments for ${students.map((s) => s.name.split(" ")[0]).join(" and ")}` : undefined}
        sample
      />
      <StatGrid>
        <Stat label={`Paid in ${year}`} value={formatINR(thisYear.reduce((sum, p) => sum + p.total, 0))} note={`${thisYear.length} payments`} />
        <Stat label="Last payment" value={payments[0] ? formatINR(payments[0].total) : "—"} note={payments[0]?.paidOn ? dateLabel(payments[0].paidOn) : "No payments yet"} />
        <Stat
          label="Late fees paid"
          value={formatINR(thisYear.reduce((sum, p) => sum + p.penalty, 0))}
          note={`In ${year}`}
        />
      </StatGrid>
      <Section title="Receipts" className="mt-5" flush>
        <DataTable
          rows={payments}
          rowKey={(row) => row.receipt ?? row.number}
          empty={<p className="pb-3 text-warm">No payments yet.</p>}
          columns={[
            {
              header: "Receipt",
              cell: (row) => (
                <Link href={`/portal/payments/${row.receipt}`} className="font-semibold text-vermilion tabular-nums hover:underline">
                  {row.receipt}
                </Link>
              ),
            },
            ...(several ? [{ header: "Student", cell: (row: (typeof payments)[number]) => row.student.name }] : []),
            { header: "For", cell: (row) => shortMonthLabel(row.period), hide: "sm" as const },
            { header: "Paid on", cell: (row) => (row.paidOn ? dateLabel(row.paidOn) : "—"), hide: "md" as const },
            { header: "Method", cell: (row) => row.channel ?? "—", hide: "lg" as const },
            { header: "Amount", cell: (row) => <strong>{formatINR(row.total)}</strong>, align: "right" as const },
          ]}
        />
      </Section>
    </>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={3} />}>
      <Payments />
    </Suspense>
  );
}
