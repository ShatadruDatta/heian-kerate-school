import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/dojo/actions";
import { Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { dateLabel } from "@/lib/dates";
import { EVENT_KIND_TONE, EVENTS } from "@/lib/demo/events";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Events" };

export default function EventsPage() {
  const rows = [...EVENTS].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Events"
        sub="Gradings, tournaments, camps and seminars. Published events appear on the website and in the Student portal."
        actions={<ButtonLink href="/admin/events/new">New event</ButtonLink>}
        sample
      />
      <Section flush className="pt-1">
        <DataTable
          rows={rows}
          rowKey={(e) => e.slug}
          columns={[
            {
              header: "Event",
              cell: (e) => (
                <Link href={`/admin/events/${e.slug}`} className="hover:text-vermilion hover:underline">
                  {e.title}
                </Link>
              ),
            },
            { header: "Type", cell: (e) => <Pill tone={EVENT_KIND_TONE[e.kind]}>{e.kind}</Pill>, hide: "sm" },
            { header: "Date", cell: (e) => dateLabel(e.date) },
            { header: "Fee", cell: (e) => (e.fee ? formatINR(e.fee) : "Free"), align: "right", hide: "md" },
            { header: "Entries", cell: (e) => `${e.entries}/${e.capacity}`, align: "right", hide: "sm" },
            { header: "Status", cell: (e) => <Pill tone={e.published ? "good" : "neutral"}>{e.published ? "Published" : "Draft"}</Pill> },
          ]}
        />
      </Section>
    </>
  );
}
