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

const STATUSES: ApplicationStatus[] = ["Submitted", "Payment pending", "Documents pending", "Approved", "Rejected"];

async function Queue({ searchParams }: { searchParams: PageProps<"/admin/admissions">["searchParams"] }) {
  const query = await searchParams;
  const status = typeof query.status === "string" ? (query.status as ApplicationStatus) : undefined;
  const rows = APPLICATIONS.filter((a) => !status || a.status === status);
  const count = (s: ApplicationStatus) => APPLICATIONS.filter((a) => a.status === s).length;
  return (
    <>
      <StatGrid>
        <Stat label="Ready to approve" value={String(count("Submitted"))} tone={count("Submitted") ? "warn" : "good"} note="Paid, documents in" href="/admin/admissions?status=Submitted" />
        <Stat label="Waiting on family" value={String(count("Payment pending") + count("Documents pending"))} note="Payment or documents" />
        <Stat label="Approved this month" value={String(count("Approved"))} tone="good" note="Student IDs issued" />
      </StatGrid>
      <FilterBar action="/admin/admissions" className="mt-5">
        <FilterSelect name="status" label="Status" allLabel="All applications" value={status} options={STATUSES.map((s) => ({ value: s, label: s }))} />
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
