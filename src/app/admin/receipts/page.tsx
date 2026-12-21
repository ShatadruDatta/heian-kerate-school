import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExportMenu } from "@/components/admin/export-menu";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { FilterBar, FilterSearch, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pager, pageOf } from "@/components/dojo/pager";
import { DataTable } from "@/components/dojo/table";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { getAdminScope, listLedgers, listSchoolBatches } from "@/lib/data/school";
import { dateLabel, monthLabel, shortMonthLabel } from "@/lib/dates";
import { formatINR } from "@/lib/format";
import { filterReceipts, receiptMonth, receiptMonths } from "@/lib/reports/receipts";

export const metadata: Metadata = { title: "Receipts" };

async function Receipts({ searchParams }: { searchParams: PageProps<"/admin/receipts">["searchParams"] }) {
  const query = await searchParams;
  const pick = (k: string) => (typeof query[k] === "string" ? (query[k] as string) : undefined);
  const q = pick("q")?.trim() ?? "";
  const [{ today }, ledgers, { centres, batches }] = await Promise.all([getAdminScope(), listLedgers(), listSchoolBatches()]);
  const { centre, batch, batchOptions } = centreAndBatch(batches, pick("centre"), pick("batch"));
  // Every month unless one is chosen, so a receipt number can be found whenever it was issued.
  // A receipt belongs to the month it was paid in, as on Collections.
  const months = receiptMonths(today);
  const month = receiptMonth(pick("month"), today);
  const payments = filterReceipts(ledgers, { centre, batchId: batch?.id, month, search: q });
  const filtered = Boolean(q || centre || batch || month);
  const paging = pageOf(query, payments.length, 30);
  // The export lists every receipt below, on all pages: same search, centre, batch and month.
  const exportParams = Object.fromEntries(
    Object.entries({ q, centre, batch: batch?.id, month }).filter((e): e is [string, string] => Boolean(e[1])),
  );
  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Receipts"
        sub="Every receipt issued. Receipts are never deleted; corrections are reversals."
        sample
        actions={
          <ExportMenu
            href="/admin/receipts/export"
            what={payments.length === 1 ? "This receipt" : `These ${payments.length} receipts`}
            params={exportParams}
            disabled={!payments.length}
          />
        }
      />
      <FilterBar action="/admin/receipts">
        <FilterSearch label="Search receipts" value={pick("q")} placeholder="Receipt number, student name or ID" />
        <FilterSelect name="centre" label="Centre" allLabel="All centres" value={centre} options={centres.map((c) => ({ value: c.code.toLowerCase(), label: c.name }))} />
        <FilterSelect name="batch" label="Batch" allLabel="All batches" value={batch?.id} options={batchOptions} />
        <FilterSelect name="month" label="Month paid" allLabel="All months" value={month} options={months.map((m) => ({ value: m, label: monthLabel(m) }))} />
      </FilterBar>
      <Section flush className="pt-1">
        <p role="status" className="px-4 pb-2 text-sm text-warm sm:px-[22px]">
          {payments.length} {payments.length === 1 ? "receipt" : "receipts"}
          {payments.length ? ` totalling ${formatINR(payments.reduce((n, p) => n + p.total, 0))}, newest first` : null}
        </p>
        <DataTable
          rows={payments.slice(paging.start, paging.end)}
          rowKey={(p) => p.receipt ?? p.number}
          empty={<p className="py-4 text-warm">{filtered ? "No receipts match these filters." : "No receipts yet."}</p>}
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
    <Suspense fallback={<PageSkeleton tiles={0} rows={10} />}>
      <Receipts searchParams={searchParams} />
    </Suspense>
  );
}
