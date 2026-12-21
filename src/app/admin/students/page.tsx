import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExportMenu } from "@/components/admin/export-menu";
import { ButtonLink } from "@/components/dojo/actions";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { FilterBar, FilterSearch, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pager, pageOf } from "@/components/dojo/pager";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { centreAndBatch } from "@/lib/centre-batch-filter";
import { getAdminScope, listSchoolBatches, listSchoolStudents } from "@/lib/data/school";
import { ageOn, dateLabel } from "@/lib/dates";
import { formatPhone } from "@/lib/format";
import { filterStudents, STUDENT_STATUS_FILTERS, statusWord, studentStatus } from "@/lib/reports/students";

export const metadata: Metadata = { title: "Students" };

const statusTone = { active: "good", inactive: "neutral", suspended: "bad", pending: "warn" } as const;

async function Students({ searchParams }: { searchParams: PageProps<"/admin/students">["searchParams"] }) {
  const query = await searchParams;
  const pick = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : undefined);
  // Active students by default; "all" shows every status.
  const status = studentStatus(pick("status"));
  const [{ today }, all, { centres, batches }] = await Promise.all([getAdminScope(), listSchoolStudents(), listSchoolBatches()]);
  const { centre, batch, batchOptions } = centreAndBatch(batches, pick("centre"), pick("batch"));
  const rows = filterStudents(all, { status, centre, batchId: batch?.id, search: pick("q"), today });
  const paging = pageOf(query, rows.length, 25);
  // The export lists every student below, on all pages: same search, centre, batch and status.
  const exportParams = Object.fromEntries(
    Object.entries({ q: pick("q")?.trim(), centre, batch: batch?.id, status }).filter((e): e is [string, string] => Boolean(e[1])),
  );

  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Students"
        sub="Every student at every centre. Open a record to edit it, transfer the student or see their attendance."
        actions={
          <>
            <ButtonLink href="/admin/admissions" variant="outline">Admissions</ButtonLink>
            <ExportMenu
              href="/admin/students/export"
              what={rows.length === 1 ? "This student" : `These ${rows.length} students`}
              params={exportParams}
              disabled={!rows.length}
            />
          </>
        }
      />
      <FilterBar action="/admin/students">
        <FilterSearch label="Search students" value={pick("q")} placeholder="Name, ID, age, centre, batch or guardian" />
        <FilterSelect name="centre" label="Centre" allLabel="All centres" value={centre} options={centres.map((c) => ({ value: c.code.toLowerCase(), label: c.name }))} />
        <FilterSelect name="batch" label="Batch" allLabel="All batches" value={batch?.id} options={batchOptions} />
        <FilterSelect
          name="status"
          label="Status"
          allLabel="Any status"
          allValue="all"
          value={status}
          options={STUDENT_STATUS_FILTERS}
        />
      </FilterBar>
      <Section flush className="pt-1">
        <p role="status" className="px-4 pb-2 text-sm text-warm sm:px-[22px]">
          {rows.length} {rows.length === 1 ? "student" : "students"}
        </p>
        <DataTable
          rows={rows.slice(paging.start, paging.end)}
          rowKey={(s) => s.id}
          empty={<p className="py-4 text-warm">No students match these filters.</p>}
          columns={[
            {
              header: "Student",
              cell: (s) => (
                <Link href={`/admin/students/${s.id}`} className="block hover:text-vermilion">
                  {s.name}
                  <span className="block text-xs font-normal text-warm tabular-nums">{s.code}</span>
                </Link>
              ),
            },
            { header: "Age", cell: (s) => ageOn(s.dob, today), align: "right", hide: "md" },
            { header: "Centre", cell: (s) => s.centre?.name ?? "—", hide: "sm" },
            { header: "Batch", cell: (s) => s.batch?.name ?? "—", hide: "md" },
            { header: "Guardian", cell: (s) => (s.guardian ? `${s.guardian.name} · ${formatPhone(s.guardian.phone)}` : "—"), hide: "lg" },
            { header: "Admitted", cell: (s) => (s.admittedOn ? dateLabel(s.admittedOn) : "—"), hide: "lg" },
            {
              header: "Status",
              cell: (s) => (
                <Pill tone={statusTone[s.status as keyof typeof statusTone] ?? "neutral"}>
                  {statusWord(s.status)}
                </Pill>
              ),
            },
          ]}
        />
        <Pager path="/admin/students" query={query} total={rows.length} noun="Student" {...paging} />
      </Section>
    </>
  );
}

export default function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={10} />}>
      <Students searchParams={searchParams} />
    </Suspense>
  );
}
