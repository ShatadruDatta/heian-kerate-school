import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pager, pageOf } from "@/components/dojo/pager";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { getManagerScope, listSavedRegisters } from "@/lib/data/manager";
import { LOOKBACK_PERIODS, lookbackRange } from "@/lib/date-range";
import { dateLabel, dayLabel, timestampLabel } from "@/lib/dates";
import { formatTimeRange, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Attendance Details" };

async function Registers({ searchParams }: { searchParams: PageProps<"/manager/registers">["searchParams"] }) {
  const query = await searchParams;
  const batch = typeof query.batch === "string" ? query.batch : undefined;
  // Today comes from the manager's scope (read after the session), not the clock during prerendering.
  const range = lookbackRange(query.period, (await getManagerScope()).today, "1m");
  const { rows, batches, centres } = await listSavedRegisters({ batch, from: range.from, to: range.to });
  const showCentre = centres.length > 1;
  const paging = pageOf(query, rows.length, 30);

  return (
    <>
      <FilterBar action="/manager/registers" className="mb-3">
        <FilterSelect
          name="batch"
          label="Batch"
          allLabel="All batches"
          value={batch}
          options={batches.map((b) => ({ value: b.id, label: showCentre ? `${b.centre.name} · ${b.name}` : b.name }))}
        />
        <FilterSelect name="period" label="Period" value={range.period} options={[...LOOKBACK_PERIODS]} />
      </FilterBar>
      <p className="mb-3 text-sm text-warm" role="status">
        {rows.length} {rows.length === 1 ? "register" : "registers"} from {dateLabel(range.from)} to {dateLabel(range.to)}
      </p>
      <Section flush className="pt-1">
        <DataTable
          rows={rows.slice(paging.start, paging.end)}
          rowKey={(r) => r.id}
          empty={<p className="py-4 text-warm">No registers were saved in this period. Try a longer one.</p>}
          columns={[
            {
              header: "Class",
              cell: (r) => (
                <Link href={`/manager/registers/${r.id}`} className="hover:text-vermilion hover:underline">
                  {dayLabel(r.date)} · {r.batch.name}
                </Link>
              ),
            },
            { header: "Time", cell: (r) => formatTimeRange(r.start, r.end), hide: "sm" },
            { header: "Centre", cell: (r) => r.batch.centre.name, hide: showCentre ? "md" : "lg" },
            {
              header: "Present",
              cell: (r) => (
                <Pill tone={r.present / Math.max(r.present + r.absent, 1) >= 0.75 ? "good" : "warn"}>
                  {r.present}/{r.present + r.absent} · {percent(r.present, r.present + r.absent)}
                </Pill>
              ),
            },
            { header: "Saved", cell: (r) => `${timestampLabel(r.savedAt)}${r.savedByMe ? "" : " (office)"}`, hide: "lg" },
          ]}
        />
        <Pager path="/manager/registers" query={query} {...paging} total={rows.length} noun="Registers" />
      </Section>
    </>
  );
}

export default function RegistersPage({ searchParams }: PageProps<"/manager/registers">) {
  return (
    <>
      <PageHead eyebrow="Attendance portal" title="Attendance Details" sub="Registers saved at your centres. Choose a longer period to see older ones." />
      <Suspense fallback={<PageSkeleton tiles={0} rows={8} />}>
        <Registers searchParams={searchParams} />
      </Suspense>
    </>
  );
}
