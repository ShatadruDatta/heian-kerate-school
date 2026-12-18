import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Facts, PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { listSchoolStudents, toRef } from "@/lib/data/school";
import { dateLabel, longDateLabel } from "@/lib/dates";
import { BELTS, beltFor } from "@/lib/demo/belts";
import { hash } from "@/lib/demo/core";
import { eventBySlug, KUMITE_CUP_RESULTS } from "@/lib/demo/events";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Event entries" };

async function Entries({ params }: { params: PageProps<"/admin/events/[slug]">["params"] }) {
  const { slug } = await params;
  const event = eventBySlug(slug);
  if (!event) notFound();
  const students = (await listSchoolStudents()).filter((s) => s.status === "active" && s.batch);
  const entrants = students
    .filter((s) => (event.kind === "Grading" ? BELTS.indexOf(beltFor(toRef(s))) >= 1 : hash(`${slug}:${s.code}`) % 3 === 0))
    .slice(0, event.entries)
    .map((s) => ({ ...s, paid: hash(`paid:${slug}:${s.code}`) % 6 !== 0 }));
  const paid = entrants.filter((e) => e.paid).length;

  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title={event.title}
        sub={`${event.kind} · ${longDateLabel(event.date)} · ${event.venue}`}
        back={{ href: "/admin/events", label: "Events" }}
        actions={<Pill tone={event.published ? "good" : "neutral"}>{event.published ? "Published" : "Draft"}</Pill>}
        sample
      />
      <StatGrid>
        <Stat label="Entries" value={`${entrants.length}`} note={`${event.capacity} places`} />
        <Stat label="Fees paid" value={formatINR(paid * event.fee)} note={`${paid} of ${entrants.length}`} />
        <Stat label="Entries close" value={dateLabel(event.closesOn)} note={event.time} />
      </StatGrid>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.5fr]">
        <Section title="Details">
          <Facts
            columns={1}
            items={[
              { label: "Who can enter", value: event.eligibility },
              { label: "Fee", value: event.fee ? formatINR(event.fee) : "Free" },
              { label: "Address", value: event.address },
              { label: "Summary", value: event.summary },
            ]}
          />
        </Section>
        {slug === "district-kumite-cup-2026" ? (
          <Section title="Results" flush>
            <DataTable
              rows={KUMITE_CUP_RESULTS}
              rowKey={(r) => r.category}
              columns={[
                { header: "Medal", cell: (r) => <Pill tone={r.place === "Gold" ? "warn" : "neutral"}>{r.place}</Pill> },
                { header: "Category", cell: (r) => r.category },
                { header: "Student", cell: (r) => r.name },
                { header: "Centre", cell: (r) => r.centre, hide: "sm" },
              ]}
            />
          </Section>
        ) : (
          <Section title="Entries" flush>
            <DataTable
              rows={entrants}
              rowKey={(e) => e.id}
              empty={<p className="pb-3 text-warm">No entries yet.</p>}
              columns={[
                { header: "Student", cell: (e) => e.name },
                { header: "Centre", cell: (e) => e.centre?.name ?? "—", hide: "sm" },
                { header: "Belt", cell: (e) => beltFor(toRef(e)).name, hide: "md" },
                { header: "Fee", cell: (e) => <Pill tone={e.paid ? "good" : "warn"}>{e.paid ? "Paid" : "Unpaid"}</Pill> },
              ]}
            />
          </Section>
        )}
      </div>
    </>
  );
}

export default function EventEntriesPage({ params }: PageProps<"/admin/events/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={3} rows={8} />}>
      <Entries params={params} />
    </Suspense>
  );
}
