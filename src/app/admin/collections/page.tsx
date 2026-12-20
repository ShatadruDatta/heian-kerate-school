import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { DataTable } from "@/components/dojo/table";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { getAdminScope, listLedgers, listSchoolBatches } from "@/lib/data/school";
import { dateLabel, monthLabel, shortMonthLabel } from "@/lib/dates";
import { isOnline, paymentsFor, pendingOfflinePayments } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Collections" };

async function Collections({ searchParams }: { searchParams: PageProps<"/admin/collections">["searchParams"] }) {
  const query = await searchParams;
  const pick = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : undefined);
  const [{ today }, all, { centres, batches }] = await Promise.all([getAdminScope(), listLedgers(), listSchoolBatches()]);
  const { centre, batch, batchOptions } = centreAndBatch(batches, pick("centre"), pick("batch"));
  const ledgers = all.filter(
    (l) => (!centre || l.student.centreCode?.toLowerCase() === centre) && (!batch || l.student.batchId === batch.id),
  );
  // January to December of this year; the current month unless another is chosen.
  const year = today.slice(0, 4);
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
  const month = months.find((m) => m === pick("month")) ?? today.slice(0, 7);
  const payments = paymentsFor(ledgers);
  const thisMonth = payments.filter((p) => p.paidOn?.startsWith(month));
  const online = thisMonth.filter((p) => isOnline(p.channel));
  const pending = pendingOfflinePayments(ledgers, today);
  const sum = (list: { total: number }[]) => list.reduce((n, p) => n + p.total, 0);

  return (
    <>
      <FilterBar action="/admin/collections">
        <FilterSelect name="centre" label="Centre" allLabel="All centres" value={centre} options={centres.map((c) => ({ value: c.code.toLowerCase(), label: c.name }))} />
        <FilterSelect name="batch" label="Batch" allLabel="All batches" value={batch?.id} options={batchOptions} />
        <FilterSelect name="month" label="Month" value={month} options={months.map((m) => ({ value: m, label: monthLabel(m) }))} />
      </FilterBar>
      <StatGrid>
        <Stat label={`Collected, ${monthLabel(month)}`} value={formatINR(sum(thisMonth))} note={`${thisMonth.length} payments`} />
        <Stat label="Online (Razorpay)" value={formatINR(sum(online))} note={`${online.length} payments · settles in 2 days`} />
        <Stat label="Cash and UPI at centres" value={formatINR(sum(thisMonth) - sum(online))} note={`${thisMonth.length - online.length} payments`} />
        <Stat label="Waiting for you" value={String(pending.length)} tone={pending.length ? "warn" : "good"} note="Offline payments to confirm" />
      </StatGrid>

      <Section
        title="Offline payments to confirm"
        description="Recorded by Centre Managers. The receipt is issued once you confirm the money arrived."
        className="mt-5"
        flush
      >
        <DataTable
          rows={pending}
          rowKey={(p) => p.reference}
          empty={<p className="pb-3 text-warm">Nothing to confirm.</p>}
          columns={[
            { header: "Reference", cell: (p) => p.reference, className: "whitespace-nowrap tabular-nums" },
            { header: "Student", cell: (p) => p.student.name },
            { header: "Recorded", cell: (p) => `${dateLabel(p.recordedOn)} · ${p.recordedBy}`, hide: "md" },
            { header: "Method", cell: (p) => p.method, hide: "lg" },
            { header: "Amount", cell: (p) => formatINR(p.amount), align: "right" },
            {
              header: <span className="sr-only">Action</span>,
              cell: (p) => (
                <ButtonLink href={`/admin/payments/confirm?ref=${p.reference}`} size="sm" variant="outline">
                  Review
                </ButtonLink>
              ),
            },
          ]}
        />
      </Section>

      <Section
        title={`Payments in ${monthLabel(month)}`}
        className="mt-5"
        flush
        actions={<ButtonLink href="/admin/payments/record" size="sm">Record offline payment</ButtonLink>}
      >
        <DataTable
          rows={thisMonth.slice(0, 12)}
          rowKey={(p) => p.receipt ?? p.number}
          empty={<p className="pb-3 text-warm">No payments in {monthLabel(month)}.</p>}
          columns={[
            {
              header: "Receipt",
              cell: (p) => (
                <Link href={`/admin/invoices/${p.number}`} className="tabular-nums hover:text-vermilion hover:underline">
                  {p.receipt}
                </Link>
              ),
              className: "whitespace-nowrap",
            },
            { header: "Student", cell: (p) => p.student.name },
            { header: "Centre", cell: (p) => p.student.centre, hide: "lg" },
            { header: "For", cell: (p) => shortMonthLabel(p.period), hide: "md" },
            { header: "Paid", cell: (p) => (p.paidOn ? dateLabel(p.paidOn) : "—"), hide: "sm" },
            { header: "Method", cell: (p) => p.channel, hide: "lg" },
            { header: "Amount", cell: (p) => formatINR(p.total), align: "right" },
          ]}
        />
        {thisMonth.length > 12 ? (
          <p className="border-t border-washi px-4 pt-4 text-sm sm:px-[22px]">
            Showing the latest 12 of {thisMonth.length}.{" "}
            <Link href="/admin/receipts" className="font-bold text-vermilion hover:underline">
              All receipts
            </Link>
          </p>
        ) : null}
      </Section>
    </>
  );
}

export default function CollectionsPage({ searchParams }: PageProps<"/admin/collections">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Collections" sub="Payments received online and at the centres." sample />
      <Suspense fallback={<PageSkeleton tiles={4} rows={8} />}>
        <Collections searchParams={searchParams} />
      </Suspense>
    </>
  );
}
