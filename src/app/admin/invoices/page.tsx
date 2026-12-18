import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSearch, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pager, pageOf } from "@/components/dojo/pager";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { getAdminScope, listLedgers, listSchoolBatches } from "@/lib/data/school";
import { dayLabel, monthLabel, shortMonthLabel } from "@/lib/dates";
import { statusLabel, statusTone, type InvoiceStatus } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Invoices" };

async function Invoices({ searchParams }: { searchParams: PageProps<"/admin/invoices">["searchParams"] }) {
  const query = await searchParams;
  const pick = (k: string) => (typeof query[k] === "string" ? (query[k] as string) : undefined);
  const [{ today }, ledgers, { centres }] = await Promise.all([getAdminScope(), listLedgers(), listSchoolBatches()]);
  const months = Array.from(new Set(ledgers.flatMap((l) => l.invoices.map((i) => i.period)))).sort().reverse();
  const month = pick("month") || today.slice(0, 7);
  const status = pick("status") as InvoiceStatus | undefined;
  const centre = pick("centre");
  const q = pick("q")?.toLowerCase();
  const rows = ledgers
    .filter((l) => !centre || l.student.centreCode?.toLowerCase() === centre)
    .filter((l) => !q || l.student.name.toLowerCase().includes(q) || (l.student.code ?? "").toLowerCase().includes(q))
    .flatMap((l) => l.invoices.filter((i) => i.period === month).map((i) => ({ ...i, student: l.student })))
    .filter((i) => !status || i.status === status)
    .sort((a, b) => a.number.localeCompare(b.number));
  const issued = rows.reduce((n, i) => n + i.total, 0);
  const paid = rows.filter((i) => i.status === "paid");
  const paging = pageOf(query, rows.length, 30);

  return (
    <>
      <FilterBar action="/admin/invoices">
        <FilterSearch label="Search invoices" value={pick("q")} placeholder="Student name or ID" />
        <FilterSelect name="month" label="Month" allLabel={monthLabel(today.slice(0, 7))} value={pick("month")} options={months.filter((m) => m !== today.slice(0, 7)).map((m) => ({ value: m, label: monthLabel(m) }))} />
        <FilterSelect name="centre" label="Centre" allLabel="All centres" value={centre} options={centres.map((c) => ({ value: c.code.toLowerCase(), label: c.name }))} />
        <FilterSelect
          name="status"
          label="Status"
          allLabel="Any status"
          value={status}
          options={(["paid", "due", "overdue", "frozen"] as const).map((s) => ({ value: s, label: statusLabel(s) }))}
        />
      </FilterBar>
      <StatGrid>
        <Stat label="Invoiced" value={formatINR(issued)} note={`${rows.length} invoices · ${shortMonthLabel(month)}`} />
        <Stat label="Paid" value={formatINR(paid.reduce((n, i) => n + i.total, 0))} tone="good" note={`${paid.length} invoices`} />
        <Stat label="Open" value={formatINR(issued - paid.reduce((n, i) => n + i.total, 0))} tone="warn" note={`${rows.length - paid.length} invoices`} />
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
