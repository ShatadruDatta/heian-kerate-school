import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { FilterBar, FilterSearch } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pager, pageOf } from "@/components/dojo/pager";
import { DataTable } from "@/components/dojo/table";
import { listLedgers } from "@/lib/data/school";
import { dateLabel, shortMonthLabel } from "@/lib/dates";
import { paymentsFor } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Receipts" };

async function Receipts({ searchParams }: { searchParams: PageProps<"/admin/receipts">["searchParams"] }) {
  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q.trim().toLowerCase() : "";
  const payments = paymentsFor(await listLedgers()).filter(
    (p) => !q || (p.receipt ?? "").toLowerCase().includes(q) || p.student.name.toLowerCase().includes(q) || (p.student.code ?? "").toLowerCase().includes(q),
  );
  const paging = pageOf(query, payments.length, 30);
  return (
    <>
      <FilterBar action="/admin/receipts">
        <FilterSearch label="Search receipts" value={q || undefined} placeholder="Receipt number, student name or ID" />
      </FilterBar>
      <Section flush className="pt-1">
        <p className="px-4 pb-2 text-sm text-warm sm:px-[22px]">{payments.length} receipts, newest first</p>
        <DataTable
          rows={payments.slice(paging.start, paging.end)}
          rowKey={(p) => p.receipt ?? p.number}
          columns={[
            { header: "Receipt", cell: (p) => <Link href={`/admin/invoices/${p.number}`} className="tabular-nums hover:text-vermilion hover:underline">{p.receipt}</Link>, className: "whitespace-nowrap" },
            { header: "Student", cell: (p) => p.student.name },
            { header: "For", cell: (p) => shortMonthLabel(p.period), hide: "sm" },
            { header: "Paid", cell: (p) => (p.paidOn ? dateLabel(p.paidOn) : "—"), hide: "md" },
            { header: "Method", cell: (p) => p.channel, hide: "lg" },
            { header: "Amount", cell: (p) => formatINR(p.total), align: "right" },
          ]}
        />
        <Pager path="/admin/receipts" query={query} total={payments.length} noun="Receipt" {...paging} />
      </Section>
    </>
  );
}

export default function ReceiptsPage({ searchParams }: PageProps<"/admin/receipts">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Receipts" sub="Every receipt issued. Receipts are never deleted; corrections are reversals." sample />
      <Suspense fallback={<PageSkeleton tiles={0} rows={10} />}>
        <Receipts searchParams={searchParams} />
      </Suspense>
    </>
  );
}
