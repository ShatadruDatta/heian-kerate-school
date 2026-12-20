import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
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

export const metadata: Metadata = { title: "Students" };

const statusTone = { active: "good", inactive: "neutral", suspended: "bad", pending: "warn" } as const;

async function Students({ searchParams }: { searchParams: PageProps<"/admin/students">["searchParams"] }) {
  const query = await searchParams;
  const pick = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : undefined);
  const q = pick("q")?.trim().toLowerCase();
  // Active students by default; "all" shows every status.
  const status = pick("status") || "active";
  const [{ today }, all, { centres, batches }] = await Promise.all([getAdminScope(), listSchoolStudents(), listSchoolBatches()]);
  const { centre, batch, batchOptions } = centreAndBatch(batches, pick("centre"), pick("batch"));

  const rows = all.filter(
    (s) =>
      (status === "all" || s.status === status) &&
      (!centre || s.centre?.code.toLowerCase() === centre) &&
      (!batch || s.batch?.id === batch.id) &&
      (!q || s.name.toLowerCase().includes(q) || (s.code ?? "").toLowerCase().includes(q) || (s.guardian?.phone ?? "").includes(q)),
  );
  const paging = pageOf(query, rows.length, 25);

  return (
    <>
      <FilterBar action="/admin/students">
        <FilterSearch label="Search students" value={pick("q")} placeholder="Name, student ID or guardian mobile" />
        <FilterSelect name="centre" label="Centre" allLabel="All centres" value={centre} options={centres.map((c) => ({ value: c.code.toLowerCase(), label: c.name }))} />
        <FilterSelect name="batch" label="Batch" allLabel="All batches" value={batch?.id} options={batchOptions} />
        <FilterSelect
          name="status"
          label="Status"
          allLabel="Any status"
          allValue="all"
          value={status}
          options={[
            { value: "active", label: "Active" },
            { value: "inactive", label: "Left the school" },
            { value: "suspended", label: "Suspended" },
          ]}
        />
      </FilterBar>
      <Section flush className="pt-1">
        <p className="px-4 pb-2 text-sm text-warm sm:px-[22px]">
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
                  {s.status === "inactive" ? "Left" : s.status[0].toUpperCase() + s.status.slice(1)}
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
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Students"
        sub="Every student at every centre. Open a record to edit it, transfer the student or see their attendance."
        actions={<ButtonLink href="/admin/admissions" variant="outline">Admissions</ButtonLink>}
      />
      <Suspense fallback={<PageSkeleton tiles={0} rows={10} />}>
        <Students searchParams={searchParams} />
      </Suspense>
    </>
  );
}
