import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/dojo/actions";
import { Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { dateLabel } from "@/lib/dates";
import { EVENTS } from "@/lib/demo/events";

export const metadata: Metadata = { title: "Examinations" };

const EXAMS = [
  ...EVENTS.filter((e) => e.kind === "Grading").map((e) => ({
    slug: e.slug,
    title: e.title,
    date: e.date,
    venue: e.venue,
    entrants: e.entries,
    status: "Entries open" as const,
    results: "Due 27 Dec",
  })),
  { slug: "summer-grading-2026", title: "Summer grading 2026", date: "2026-06-27", venue: "Salt Lake indoor court", entrants: 61, status: "Results approved" as const, results: "58 passed · 9 with merit" },
  { slug: "winter-grading-2025", title: "Winter grading 2025", date: "2025-12-20", venue: "Lake Town community hall", entrants: 47, status: "Results approved" as const, results: "45 passed · 6 with merit" },
];

export default function ExaminationsPage() {
  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Examinations"
        sub="Belt gradings, twice a year. Centre Managers record results on the day; you approve them."
        actions={<ButtonLink href="/admin/examinations/new">Set up examination</ButtonLink>}
        sample
      />
      <Section flush className="pt-1">
        <DataTable
          rows={EXAMS}
          rowKey={(e) => e.slug}
          columns={[
            {
              header: "Examination",
              cell: (e) =>
                e.status === "Entries open" ? (
                  <Link href={`/admin/events/${e.slug}`} className="hover:text-vermilion hover:underline">
                    {e.title}
                  </Link>
                ) : (
                  e.title
                ),
            },
            { header: "Date", cell: (e) => dateLabel(e.date) },
            { header: "Venue", cell: (e) => e.venue, hide: "md" },
            { header: "Entrants", cell: (e) => e.entrants, align: "right", hide: "sm" },
            { header: "Results", cell: (e) => e.results, hide: "lg" },
            { header: "Status", cell: (e) => <Pill tone={e.status === "Entries open" ? "warn" : "good"}>{e.status}</Pill> },
          ]}
        />
      </Section>
    </>
  );
}
