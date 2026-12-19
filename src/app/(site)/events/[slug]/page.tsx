import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { Facts, Section, PageSkeleton } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { SiteContainer, SplitFeature } from "@/components/site/parts";
import { websiteToday } from "@/lib/data/public";
import { dateLabel, longDateLabel } from "@/lib/dates";
import { EVENTS, eventBySlug, KUMITE_CUP_RESULTS } from "@/lib/demo/events";
import { formatINR } from "@/lib/format";

export function generateStaticParams() {
  return EVENTS.filter((e) => e.published).map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const event = eventBySlug((await params).slug);
  return event ? { title: event.title, description: event.summary } : { title: "Event" };
}

async function EventDetail({ params }: { params: PageProps<"/events/[slug]">["params"] }) {
  const event = eventBySlug((await params).slug);
  if (!event || !event.published) notFound();
  const today = await websiteToday();
  const past = (event.endDate ?? event.date) < today;
  const open = !past && event.closesOn >= today;
  const when = event.endDate ? `${dateLabel(event.date)} to ${dateLabel(event.endDate)}` : longDateLabel(event.date);

  return (
    <>
      <PageHead eyebrow={event.kind} title={event.title} sub={`${when} · ${event.venue}`} back={{ href: "/events", label: "All events" }} />
      <SplitFeature eyebrow={past ? "Event finished" : open ? "Entries open" : "Entries closed"} title={when} photoPosition="85% center">
        <p className="max-w-[52ch]">{event.summary}</p>
        <div className="flex flex-wrap gap-2.5">
          {open ? (
            <ButtonLink href={`/login?next=/portal/events/${event.slug}/register`}>Register in the Student portal</ButtonLink>
          ) : null}
          <ButtonLink href="/contact" variant="outline">
            Ask a question
          </ButtonLink>
        </div>
      </SplitFeature>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Section title="Details">
          <Facts
            columns={1}
            items={[
              { label: "Time", value: event.time },
              { label: "Venue", value: `${event.venue}, ${event.address}` },
              { label: "Entry fee", value: event.fee ? formatINR(event.fee) : "Free" },
              { label: "Entries close", value: dateLabel(event.closesOn) },
              { label: "Who can enter", value: event.eligibility },
            ]}
          />
        </Section>
        {event.slug === "district-kumite-cup-2026" ? (
          <Section title="Results" flush>
            <DataTable
              rows={KUMITE_CUP_RESULTS}
              rowKey={(r) => `${r.category}-${r.name}`}
              columns={[
                { header: "Medal", cell: (r) => <Pill tone={r.place === "Gold" ? "warn" : "neutral"}>{r.place}</Pill> },
                { header: "Category", cell: (r) => r.category },
                { header: "Student", cell: (r) => r.name },
                { header: "Centre", cell: (r) => r.centre, hide: "sm" },
              ]}
            />
          </Section>
        ) : (
          <Section title="On the day">
            <ul className="grid list-disc gap-2 pl-5 text-warm">
              {event.details.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </>
  );
}

export default function EventPage({ params }: PageProps<"/events/[slug]">) {
  return (
    <SiteContainer>
      <Suspense fallback={<PageSkeleton tiles={0} rows={4} />}>
        <EventDetail params={params} />
      </Suspense>
    </SiteContainer>
  );
}
