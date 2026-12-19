import type { Metadata } from "next";
import Link from "next/link";
import { Card, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { SiteContainer } from "@/components/site/parts";
import { websiteToday } from "@/lib/data/public";
import { dateLabel } from "@/lib/dates";
import { EVENT_KIND_TONE, pastEvents, upcomingEvents } from "@/lib/demo/events";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = {
  title: "Events and tournaments",
  description: "Gradings, tournaments, camps and seminars at HEIAN Karate School.",
};

export default async function EventsPage() {
  const today = await websiteToday();
  const upcoming = upcomingEvents(today);
  const past = pastEvents(today);
  return (
    <SiteContainer>
      <PageHead eyebrow="Events" title="Events and tournaments" sub="Students register through the Student portal. Entries close about a week before each event." />
      <ul className="grid gap-4">
        {upcoming.map((event) => (
          <li key={event.slug}>
            <Link href={`/events/${event.slug}`} className="group block">
              <Card stripe className="grid gap-4 p-5 transition-colors group-hover:border-ink sm:grid-cols-[120px_1fr_auto] sm:items-center sm:p-6">
                <div className="flex items-baseline gap-2 sm:block">
                  <p className="type-display text-5xl leading-none">{Number(event.date.slice(8))}</p>
                  <p className="font-bold uppercase">{dateLabel(event.date).split(" ").slice(1).join(" ")}</p>
                </div>
                <div>
                  <Pill tone={EVENT_KIND_TONE[event.kind]}>{event.kind}</Pill>
                  <h2 className="type-display mt-2 text-3xl group-hover:text-vermilion">{event.title}</h2>
                  <p className="text-warm">
                    {event.venue} · {event.time}
                  </p>
                </div>
                <div className="text-sm sm:text-right">
                  <p className="font-bold">{event.fee ? formatINR(event.fee) : "Free"}</p>
                  <p className="text-warm">Entries close {dateLabel(event.closesOn)}</p>
                </div>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
      <Section title="Past events" className="mt-6" flush>
        <DataTable
          rows={past}
          rowKey={(e) => e.slug}
          columns={[
            {
              header: "Event",
              cell: (e) => (
                <Link href={`/events/${e.slug}`} className="hover:text-vermilion hover:underline">
                  {e.title}
                </Link>
              ),
            },
            { header: "Date", cell: (e) => dateLabel(e.date) },
            { header: "Venue", cell: (e) => e.venue, hide: "sm" },
          ]}
        />
      </Section>
    </SiteContainer>
  );
}
