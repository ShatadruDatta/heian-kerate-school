import type { Metadata } from "next";
import { Suspense } from "react";
import { HeartPulse, Phone } from "lucide-react";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSearch, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { listAssignedStudents } from "@/lib/data/manager";
import { ageOn } from "@/lib/dates";
import { formatPhone, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Students Information" };

async function Students({ searchParams }: { searchParams: PageProps<"/manager/students">["searchParams"] }) {
  const query = await searchParams;
  const batch = typeof query.batch === "string" ? query.batch : undefined;
  const q = typeof query.q === "string" ? query.q : undefined;
  const { students, batches, centres, today } = await listAssignedStudents({ batch, q });
  const showCentre = centres.length > 1;
  const low = students.filter((s) => s.attendance.total >= 4 && s.attendance.present / s.attendance.total < 0.75);
  const medical = students.filter((s) => s.medical);

  return (
    <>
      <StatGrid>
        <Stat label="Students" value={String(students.length)} note={batch || q ? "Matching the filters" : "Enrolled now"} />
        <Stat label="Below 75%" value={String(low.length)} tone={low.length ? "warn" : "good"} note="Attendance, last four weeks" />
        <Stat label="Medical notes" value={String(medical.length)} note="Check before class" />
      </StatGrid>
      <FilterBar action="/manager/students" className="mt-5">
        <FilterSearch label="Search students" value={q} placeholder="Name or student ID" />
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
          rows={students}
          rowKey={(s) => s.id}
          empty={<p className="py-4 text-warm">No students match.</p>}
          columns={[
            {
              header: "Student",
              cell: (s) => (
                <span className="block">
                  <span className="flex items-center gap-1.5">
                    {s.name}
                    {s.medical ? <HeartPulse className="size-4 text-vermilion" aria-label={`Medical note: ${s.medical}`} /> : null}
                  </span>
                  <span className="block text-xs font-normal text-warm tabular-nums">
                    {s.code} · age {ageOn(s.dob, today)}
                  </span>
                </span>
              ),
            },
            { header: "Batch", cell: (s) => (showCentre ? `${s.batch.centre.name} · ${s.batch.name}` : s.batch.name), hide: "md" },
            {
              header: "Attendance",
              cell: (s) =>
                s.attendance.total ? (
                  <Pill tone={s.attendance.present / s.attendance.total >= 0.75 ? "good" : "warn"}>
                    {percent(s.attendance.present, s.attendance.total)}
                  </Pill>
                ) : (
                  <span className="text-warm">—</span>
                ),
            },
            { header: "Medical", cell: (s) => s.medical ?? "—", hide: "lg" },
            {
              header: "Guardian",
              cell: (s) =>
                s.guardian ? (
                  <a
                    href={`tel:${s.guardian.phone}`}
                    className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-vermilion hover:underline"
                  >
                    <Phone className="size-4" aria-hidden />
                    <span className="hidden sm:inline">{s.guardian.name}</span>
                    <span className="sm:hidden">Call</span>
                    <span className="sr-only">
                      {" "}
                      {s.guardian.name}, {formatPhone(s.guardian.phone)}
                    </span>
                  </a>
                ) : (
                  "—"
                ),
            },
          ]}
        />
      </Section>
    </>
  );
}

export default function StudentsPage({ searchParams }: PageProps<"/manager/students">) {
  return (
    <>
      <PageHead eyebrow="Attendance portal" title="Students Information" sub="Students enrolled at your centres. Attendance covers the last four weeks." />
      <Suspense fallback={<PageSkeleton tiles={3} rows={8} />}>
        <Students searchParams={searchParams} />
      </Suspense>
    </>
  );
}
