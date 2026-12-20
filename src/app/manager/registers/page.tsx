import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { listSavedRegisters } from "@/lib/data/manager";
import { dayLabel, timestampLabel } from "@/lib/dates";
import { formatTimeRange, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Saved registers" };

async function Registers({ searchParams }: { searchParams: PageProps<"/manager/registers">["searchParams"] }) {
  const query = await searchParams;
  const batch = typeof query.batch === "string" ? query.batch : undefined;
  const { rows, batches, centres } = await listSavedRegisters({ batch, days: 28 });
  const showCentre = centres.length > 1;

  return (
    <>
      <FilterBar action="/manager/registers">
        <FilterSelect
          name="batch"
          label="Batch"
          allLabel="All batches"
          value={batch}
          options={batches.map((b) => ({ value: b.id, label: showCentre ? `${b.centre.name} · ${b.name}` : b.name }))}
        />
      </FilterBar>
      <Section flush className="pt-1">
        <DataTable
          rows={rows}
          rowKey={(r) => r.id}
          empty={<p className="py-4 text-warm">No registers saved in the last four weeks.</p>}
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
      </Section>
    </>
  );
}

export default function RegistersPage({ searchParams }: PageProps<"/manager/registers">) {
  return (
    <>
      <PageHead eyebrow="Attendance portal" title="Saved registers" sub="The last four weeks at your centres." />
      <Suspense fallback={<PageSkeleton tiles={0} rows={8} />}>
        <Registers searchParams={searchParams} />
      </Suspense>
    </>
  );
}
