import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSearch, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pager, filterHref, pageOf } from "@/components/dojo/pager";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { getAdminScope, listLedgers, listSchoolBatches } from "@/lib/data/school";
import { dayLabel, monthLabel, shortMonthLabel } from "@/lib/dates";
import { statusLabel, statusTone, type InvoiceStatus } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Invoices" };

/** The Status menu. "Open" is everything not yet paid, the same invoices the Open tile counts. */
const STATUS_FILTERS: { value: string; label: string; statuses: InvoiceStatus[] }[] = [
  { value: "paid", label: statusLabel("paid"), statuses: ["paid"] },
  { value: "open", label: "Open", statuses: ["due", "overdue", "frozen"] },
  ...(["due", "overdue", "frozen"] as const).map((s) => ({ value: s, label: statusLabel(s), statuses: [s] })),
];

async function Invoices({ searchParams }: { searchParams: PageProps<"/admin/invoices">["searchParams"] }) {
  const query = await searchParams;
  const pick = (k: string) => (typeof query[k] === "string" ? (query[k] as string) : undefined);
  const [{ today }, ledgers, { centres, batches }] = await Promise.all([getAdminScope(), listLedgers(), listSchoolBatches()]);
  const months = Array.from(new Set(ledgers.flatMap((l) => l.invoices.map((i) => i.period)))).sort().reverse();
  const month = pick("month") || today.slice(0, 7);
  const status = STATUS_FILTERS.find((f) => f.value === pick("status"));
  const { centre, batch, batchOptions } = centreAndBatch(batches, pick("centre"), pick("batch"));
  const q = pick("q")?.toLowerCase();
  // The tiles total the whole month for the chosen centre, batch and search; the Status filter narrows only the list.
  const inMonth = ledgers
    .filter((l) => !centre || l.student.centreCode?.toLowerCase() === centre)
    .filter((l) => !batch || l.student.batchId === batch.id)
    .filter((l) => !q || l.student.name.toLowerCase().includes(q) || (l.student.code ?? "").toLowerCase().includes(q))
    .flatMap((l) => l.invoices.filter((i) => i.period === month).map((i) => ({ ...i, student: l.student })))
    .sort((a, b) => a.number.localeCompare(b.number));
  const rows = status ? inMonth.filter((i) => status.statuses.includes(i.status)) : inMonth;
  const paid = inMonth.filter((i) => i.status === "paid");
  const open = inMonth.filter((i) => i.status !== "paid");
  const sum = (list: typeof inMonth) => list.reduce((n, i) => n + i.total, 0);
  const tile = (value?: string) => ({ href: filterHref("/admin/invoices", query, { status: value }), active: status?.value === value });
  const paging = pageOf(query, rows.length, 30);

  return (
    <>
      <FilterBar action="/admin/invoices">
        <FilterSearch label="Search invoices" value={pick("q")} placeholder="Student name or ID" />
        <FilterSelect name="month" label="Month" allLabel={monthLabel(today.slice(0, 7))} value={pick("month")} options={months.filter((m) => m !== today.slice(0, 7)).map((m) => ({ value: m, label: monthLabel(m) }))} />
        <FilterSelect name="centre" label="Centre" allLabel="All centres" value={centre} options={centres.map((c) => ({ value: c.code.toLowerCase(), label: c.name }))} />
        <FilterSelect name="batch" label="Batch" allLabel="All batches" value={batch?.id} options={batchOptions} />
        <FilterSelect name="status" label="Status" allLabel="Any status" value={status?.value} options={STATUS_FILTERS} />
      </FilterBar>
      <StatGrid>
        <Stat label="Invoiced" value={formatINR(sum(inMonth))} note={`${inMonth.length} invoices · ${shortMonthLabel(month)}`} {...tile()} />
        <Stat label="Paid" value={formatINR(sum(paid))} tone="good" note={`${paid.length} invoices`} {...tile("paid")} />
        <Stat label="Open" value={formatINR(sum(open))} tone="warn" note={`${open.length} invoices`} {...tile("open")} />
      </StatGrid>
      <Section className="mt-5 pt-1" flush>
        <DataTable
          rows={rows.slice(paging.start, paging.end)}
          rowKey={(i) => i.number}
          empty={<p className="py-4 text-warm">No invoices match.</p>}
          columns={[
            {
              header: "Invoice",
              cell: (i) => (
                <Link href={`/admin/invoices/${i.number}`} className="tabular-nums hover:text-vermilion hover:underline">
                  {i.number}
                </Link>
              ),
              className: "whitespace-nowrap",
            },
            { header: "Student", cell: (i) => i.student.name },
            { header: "Centre", cell: (i) => i.student.centre, hide: "md" },
            { header: "Due", cell: (i) => dayLabel(i.dueOn), hide: "lg" },
            { header: "Late fee", cell: (i) => (i.penalty ? formatINR(i.penalty) : "—"), align: "right", hide: "sm" },
            { header: "Total", cell: (i) => formatINR(i.total), align: "right" },
            { header: "Status", cell: (i) => <Pill tone={statusTone(i.status)}>{statusLabel(i.status)}</Pill> },
          ]}
        />
        <Pager path="/admin/invoices" query={query} total={rows.length} noun="Invoice" {...paging} />
      </Section>
    </>
  );
}

export default function InvoicesPage({ searchParams }: PageProps<"/admin/invoices">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Invoices" sub="Monthly training invoices, issued on the 1st and due by the 15th." sample />
      <Suspense fallback={<PageSkeleton tiles={3} rows={10} />}>
        <Invoices searchParams={searchParams} />
      </Suspense>
    </>
  );
}
