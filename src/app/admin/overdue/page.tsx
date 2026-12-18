import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { listLedgers, listSchoolBatches, listSchoolStudents } from "@/lib/data/school";
import { formatINR, formatPhone } from "@/lib/format";

export const metadata: Metadata = { title: "Overdue accounts" };

async function Overdue({ searchParams }: { searchParams: PageProps<"/admin/overdue">["searchParams"] }) {
  const query = await searchParams;
  const centre = typeof query.centre === "string" ? query.centre : undefined;
  const [ledgers, students, { centres }] = await Promise.all([listLedgers(), listSchoolStudents(), listSchoolBatches()]);
  const phone = new Map(students.map((s) => [s.id, s.guardian]));
  const rows = ledgers
    .filter((l) => l.missedMonths > 0 && (!centre || l.student.centreCode?.toLowerCase() === centre))
    .sort((a, b) => b.missedMonths - a.missedMonths || b.outstanding - a.outstanding);
  const band = (n: number) => rows.filter((l) => Math.min(l.missedMonths, 3) === n);

  return (
    <>
      <FilterBar action="/admin/overdue">
        <FilterSelect name="centre" label="Centre" allLabel="All centres" value={centre} options={centres.map((c) => ({ value: c.code.toLowerCase(), label: c.name }))} />
      </FilterBar>
      <StatGrid>
        <Stat label="Overdue accounts" value={String(rows.length)} tone={rows.length ? "warn" : "good"} note={formatINR(rows.reduce((n, l) => n + l.outstanding, 0))} />
        <Stat label="1 month missed" value={String(band(1).length)} note="₹10 late fee" />
        <Stat label="2 months missed" value={String(band(2).length)} note="₹50 late fee" tone={band(2).length ? "warn" : undefined} />
        <Stat label="Frozen" value={String(band(3).length)} note="3 months: online payment paused" tone={band(3).length ? "bad" : undefined} />
      </StatGrid>
      <Section title="Accounts" className="mt-5" flush actions={<ButtonLink href="/admin/notifications/compose?template=overdue" size="sm" variant="outline">Send reminders</ButtonLink>}>
        <DataTable
          rows={rows}
          rowKey={(l) => l.student.id}
          empty={<p className="pb-3 text-warm">No overdue accounts.</p>}
          columns={[
            {
              header: "Student",
              cell: (l) => (
                <Link href={`/admin/students/${l.student.id}`} className="block hover:text-vermilion">
                  {l.student.name}
                  <span className="block text-xs font-normal text-warm">{l.student.centre} · {l.student.batch}</span>
                </Link>
              ),
            },
            { header: "Missed", cell: (l) => <Pill tone={l.frozen ? "bad" : "warn"}>{l.frozen ? "Frozen" : `${l.missedMonths} month${l.missedMonths > 1 ? "s" : ""}`}</Pill> },
            { header: "Late fee", cell: (l) => formatINR(l.penalty), align: "right", hide: "sm" },
            { header: "Outstanding", cell: (l) => <strong>{formatINR(l.outstanding)}</strong>, align: "right" },
            {
              header: "Guardian",
              cell: (l) => {
                const g = phone.get(l.student.id);
                return g ? `${g.name} · ${formatPhone(g.phone)}` : "—";
              },
              hide: "lg",
            },
            {
              header: <span className="sr-only">Action</span>,
              cell: (l) => (
                <ButtonLink href={`/admin/payments/record?invoice=${l.unpaid[0].number}`} size="sm" variant="outline">
                  Record payment
                </ButtonLink>
              ),
              hide: "md",
            },
          ]}
        />
      </Section>
    </>
  );
}

export default function OverduePage({ searchParams }: PageProps<"/admin/overdue">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Overdue accounts" sub="Families with unpaid invoices past the 15th." sample />
      <Suspense fallback={<PageSkeleton tiles={4} rows={8} />}>
        <Overdue searchParams={searchParams} />
      </Suspense>
    </>
  );
}
