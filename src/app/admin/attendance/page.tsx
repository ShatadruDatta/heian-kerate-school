import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pager, pageOf } from "@/components/dojo/pager";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { getAdminScope, listAttendance, listSchoolBatches } from "@/lib/data/school";
import { addDays, dateLabel, dayLabel, daysBetween, monthsBefore, timestampLabel } from "@/lib/dates";
import { formatTimeRange, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Attendance" };

/** Each period ends today and counts back: "1m" on 21 Dec covers 22 Nov to 21 Dec. */
const PERIODS = [
  { value: "7d", label: "Last 7 days", days: 7, months: 0 },
  { value: "1m", label: "Last 1 month", days: 0, months: 1 },
  { value: "2m", label: "Last 2 months", days: 0, months: 2 },
  { value: "3m", label: "Last 3 months", days: 0, months: 3 },
];
const DEFAULT_PERIOD = "1m";

async function Attendance({ searchParams }: { searchParams: PageProps<"/admin/attendance">["searchParams"] }) {
  const query = await searchParams;
  const pick = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : undefined);
  const [{ today }, { batches }] = await Promise.all([getAdminScope(), listSchoolBatches()]);
  const { centre, batch, batchOptions } = centreAndBatch(batches, pick("centre"), pick("batch"));
  const period = PERIODS.find((p) => p.value === pick("period")) ?? PERIODS.find((p) => p.value === DEFAULT_PERIOD)!;
  const from = period.months ? addDays(monthsBefore(today, period.months), 1) : addDays(today, -period.days + 1);
  const days = daysBetween(from, today) + 1;
  const { centres, sessions, missing } = await listAttendance({ centre, batch: batch?.id, days });
  const paging = pageOf(query, sessions.length, 30);
  const present = sessions.reduce((n, s) => n + s.present, 0);
  const marked = sessions.reduce((n, s) => n + s.present + s.absent, 0);

  const byBatch = Array.from(
    sessions.reduce((map, s) => {
      const row = map.get(s.batch.id) ?? { batch: s.batch, present: 0, marked: 0, registers: 0 };
      row.present += s.present;
      row.marked += s.present + s.absent;
      row.registers += 1;
      return map.set(s.batch.id, row);
    }, new Map<string, { batch: (typeof sessions)[number]["batch"]; present: number; marked: number; registers: number }>()).values(),
  ).sort((a, b) => a.present / a.marked - b.present / b.marked);

  return (
    <>
      <FilterBar action="/admin/attendance">
        <FilterSelect name="centre" label="Centre" allLabel="All centres" value={centre} options={centres.map((c) => ({ value: c.code.toLowerCase(), label: c.name }))} />
        <FilterSelect name="batch" label="Batch" allLabel="All batches" value={batch?.id} options={batchOptions} />
        <FilterSelect name="period" label="Period" value={period.value} options={PERIODS} />
      </FilterBar>
      <StatGrid>
        <Stat label="Attendance" value={percent(present, marked)} note={`${present} of ${marked} student-classes`} />
        <Stat label="Registers saved" value={String(sessions.length)} note={`Since ${dateLabel(from)}`} />
        <Stat
          label="Registers missing"
          value={String(missing.length)}
          tone={missing.length ? "bad" : "good"}
          note={`Last ${Math.min(days, 14)} days, excluding today`}
        />
      </StatGrid>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Section title="By batch" flush>
          <DataTable
            rows={byBatch}
            rowKey={(r) => r.batch.id}
            empty={<p className="pb-3 text-warm">No registers saved in this period.</p>}
            columns={[
              { header: "Batch", cell: (r) => `${r.batch.centre.name} · ${r.batch.name}` },
              { header: "Registers", cell: (r) => r.registers, align: "right", hide: "sm" },
              { header: "Attendance", cell: (r) => <Pill tone={r.present / r.marked >= 0.8 ? "good" : "warn"}>{percent(r.present, r.marked)}</Pill>, align: "right" },
            ]}
          />
        </Section>
        <Section title="Missing registers" description="Remind the Centre Manager, or save the register yourself." flush>
          <DataTable
            rows={missing}
            rowKey={(m) => `${m.batch.id}-${m.date}-${m.start}`}
            empty={<p className="pb-3 text-warm">Every class has a saved register.</p>}
            columns={[
              { header: "Class", cell: (m) => `${dayLabel(m.date)} · ${m.start}` },
              { header: "Batch", cell: (m) => `${m.batch.centre.name} · ${m.batch.name}` },
            ]}
          />
        </Section>
      </div>

      <Section title="Saved registers" className="mt-5" flush>
        <DataTable
          rows={sessions.slice(paging.start, paging.end)}
          rowKey={(s) => s.id}
          empty={<p className="pb-3 text-warm">No registers saved in this period.</p>}
          columns={[
            {
              header: "Class",
              cell: (s) => (
                <Link href={`/admin/attendance/${s.id}`} className="hover:text-vermilion hover:underline">
                  {dayLabel(s.date)} · {s.batch.name}
                </Link>
              ),
            },
            { header: "Centre", cell: (s) => s.batch.centre.name, hide: "sm" },
            { header: "Time", cell: (s) => formatTimeRange(s.start, s.end), hide: "md" },
            { header: "Present", cell: (s) => `${s.present}/${s.present + s.absent}`, align: "right" },
            { header: "Saved", cell: (s) => timestampLabel(s.savedAt), hide: "lg" },
          ]}
        />
        <Pager path="/admin/attendance" query={query} total={sessions.length} noun="Register" {...paging} />
      </Section>
    </>
  );
}

export default function AttendancePage({ searchParams }: PageProps<"/admin/attendance">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Attendance" sub="Registers saved by Centre Managers at every centre." />
      <Suspense fallback={<PageSkeleton tiles={3} rows={8} />}>
        <Attendance searchParams={searchParams} />
      </Suspense>
    </>
  );
}
