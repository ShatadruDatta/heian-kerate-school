import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExportMenu } from "@/components/admin/export-menu";
import { ButtonLink } from "@/components/dojo/actions";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { filterHref } from "@/components/dojo/pager";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { listLedgers, listSchoolBatches, listSchoolStudents } from "@/lib/data/school";
import { formatINR, formatPhone } from "@/lib/format";
import { bandFor, inBand, missedLabel, OVERDUE_BANDS, overdueLedgers, type OverdueBand } from "@/lib/reports/overdue";

export const metadata: Metadata = { title: "Overdue accounts" };

async function Overdue({ searchParams }: { searchParams: PageProps<"/admin/overdue">["searchParams"] }) {
  const query = await searchParams;
  const pick = (k: string) => (typeof query[k] === "string" ? (query[k] as string) : undefined);
  const [ledgers, students, { centres, batches }] = await Promise.all([listLedgers(), listSchoolStudents(), listSchoolBatches()]);
  const { centre, batch, batchOptions } = centreAndBatch(batches, pick("centre"), pick("batch"));
  const chosen = bandFor(pick("missed"));
  const phone = new Map(students.map((s) => [s.id, s.guardian]));
  // The tiles count every overdue account at the chosen centre and batch; a tile or the Missed menu narrows only the list.
  const overdue = overdueLedgers(ledgers, centre, batch?.id);
  const rows = chosen ? inBand(overdue, chosen) : overdue;
  const tile = (band?: OverdueBand) => ({
    href: filterHref("/admin/overdue", query, { missed: band?.value }),
    active: chosen?.value === band?.value,
  });
  const [one, two, frozen] = OVERDUE_BANDS;
  // The export lists exactly the accounts below: same centre, batch and months missed.
  const exportParams = Object.fromEntries(
    Object.entries({ centre, batch: batch?.id, missed: chosen?.value }).filter((e): e is [string, string] => Boolean(e[1])),
  );

  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Overdue accounts"
        sub="Families with unpaid invoices past the 15th."
        sample
        actions={
          <ExportMenu
            href="/admin/overdue/export"
            what={rows.length === 1 ? "This account" : `These ${rows.length} accounts`}
            params={exportParams}
            disabled={!rows.length}
          />
        }
      />
      <FilterBar action="/admin/overdue">
        <FilterSelect name="centre" label="Centre" allLabel="All centres" value={centre} options={centres.map((c) => ({ value: c.code.toLowerCase(), label: c.name }))} />
        <FilterSelect name="batch" label="Batch" allLabel="All batches" value={batch?.id} options={batchOptions} />
        <FilterSelect name="missed" label="Months missed" allLabel="All overdue" value={chosen?.value} options={[...OVERDUE_BANDS]} />
      </FilterBar>
      <StatGrid>
        <Stat
          label="Overdue accounts"
          value={String(overdue.length)}
          tone={overdue.length ? "warn" : "good"}
          note={formatINR(overdue.reduce((n, l) => n + l.outstanding, 0))}
          {...tile()}
        />
        <Stat label={one.label} value={String(inBand(overdue, one).length)} note="₹10 late fee" {...tile(one)} />
        <Stat label={two.label} value={String(inBand(overdue, two).length)} note="₹50 late fee" tone={inBand(overdue, two).length ? "warn" : undefined} {...tile(two)} />
        <Stat
          label={frozen.label}
          value={String(inBand(overdue, frozen).length)}
          note="3 months: online payment paused"
          tone={inBand(overdue, frozen).length ? "bad" : undefined}
          {...tile(frozen)}
        />
      </StatGrid>
      <Section title="Accounts" className="mt-5" flush actions={<ButtonLink href="/admin/notifications/compose?template=overdue" size="sm" variant="outline">Send reminders</ButtonLink>}>
        <DataTable
          rows={rows}
          rowKey={(l) => l.student.id}
          empty={<p className="pb-3 text-warm">{centre || batch || chosen ? "No overdue accounts match these filters." : "No overdue accounts."}</p>}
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
            { header: "Missed", cell: (l) => <Pill tone={l.frozen ? "bad" : "warn"}>{missedLabel(l)}</Pill> },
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
    <Suspense fallback={<PageSkeleton tiles={4} rows={8} />}>
      <Overdue searchParams={searchParams} />
    </Suspense>
  );
}
