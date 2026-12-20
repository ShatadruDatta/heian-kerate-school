import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { dateLabel } from "@/lib/dates";
import { APPLICATIONS, applicationTone, type ApplicationStatus } from "@/lib/demo/admissions";

export const metadata: Metadata = { title: "Admissions" };

/** The status menu and the tiles above it share these filters. "waiting" is both kinds of waiting on the family. */
const FILTERS: { value: string; label: string; statuses: ApplicationStatus[] }[] = [
  { value: "Submitted", label: "Submitted", statuses: ["Submitted"] },
  { value: "waiting", label: "Waiting on family", statuses: ["Payment pending", "Documents pending"] },
  { value: "Payment pending", label: "Payment pending", statuses: ["Payment pending"] },
  { value: "Documents pending", label: "Documents pending", statuses: ["Documents pending"] },
  { value: "Approved", label: "Approved", statuses: ["Approved"] },
  { value: "Rejected", label: "Rejected", statuses: ["Rejected"] },
];

async function Queue({ searchParams }: { searchParams: PageProps<"/admin/admissions">["searchParams"] }) {
  const query = await searchParams;
  const filter = FILTERS.find((f) => f.value === query.status);
  const rows = APPLICATIONS.filter((a) => !filter || filter.statuses.includes(a.status));
  const count = (value: string) => {
    const statuses = FILTERS.find((f) => f.value === value)?.statuses ?? [];
    return APPLICATIONS.filter((a) => statuses.includes(a.status)).length;
  };
  const tile = (value: string) => ({ href: `/admin/admissions?status=${encodeURIComponent(value)}`, active: filter?.value === value });
  return (
    <>
      <StatGrid>
        <Stat label="Ready to approve" value={String(count("Submitted"))} tone={count("Submitted") ? "warn" : "good"} note="Paid, documents in" {...tile("Submitted")} />
        <Stat label="Waiting on family" value={String(count("waiting"))} note="Payment or documents" {...tile("waiting")} />
        <Stat label="Approved this month" value={String(count("Approved"))} tone="good" note="Student IDs issued" {...tile("Approved")} />
      </StatGrid>
      <FilterBar action="/admin/admissions" className="mt-5">
        <FilterSelect name="status" label="Status" allLabel="All applications" value={filter?.value} options={FILTERS} />
      </FilterBar>
      <Section flush className="pt-1">
        <DataTable
          rows={rows}
          rowKey={(a) => a.id}
          columns={[
            {
              header: "Application",
              cell: (a) => (
                <Link href={`/admin/admissions/${a.id}`} className="block hover:text-vermilion">
                  {a.applicant}
                  <span className="block text-xs font-normal text-warm">{a.id}</span>
                </Link>
              ),
            },
            { header: "Centre and batch", cell: (a) => `${a.centre} · ${a.batch}`, hide: "sm" },
            { header: "Guardian", cell: (a) => a.guardian, hide: "lg" },
            { header: "Submitted", cell: (a) => dateLabel(a.submittedOn), hide: "md" },
            { header: "Fee", cell: (a) => <Pill tone={a.payment === "Verified" ? "good" : a.payment === "Failed" ? "bad" : "warn"}>{a.payment}</Pill>, hide: "md" },
            { header: "Status", cell: (a) => <Pill tone={applicationTone(a.status)}>{a.status}</Pill> },
          ]}
        />
      </Section>
    </>
  );
}

export default function AdmissionsPage({ searchParams }: PageProps<"/admin/admissions">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Admissions" sub="Online applications. Approve once the fee is verified and the documents are checked." sample />
      <Suspense fallback={<PageSkeleton tiles={3} rows={8} />}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </>
  );
}
