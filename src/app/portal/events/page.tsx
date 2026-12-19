import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, TextLink } from "@/components/dojo/actions";
import { Card, PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { requireActiveStudent, studentRef } from "@/lib/data/portal";
import { dateLabel, longDateLabel } from "@/lib/dates";
import { BELTS, beltFor } from "@/lib/demo/belts";
import { EVENT_KIND_TONE, KUMITE_CUP_RESULTS, pastEvents, upcomingEvents, type SchoolEvent } from "@/lib/demo/events";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "My events" };

/** Sample rule for the demo: students past white belt are already entered in the winter grading. */
function isEntered(event: SchoolEvent, beltIndex: number) {
  return event.kind === "Grading" && beltIndex >= 1;
}

function when(event: SchoolEvent) {
  return event.endDate ? `${dateLabel(event.date)} to ${dateLabel(event.endDate)}` : longDateLabel(event.date);
}

async function Events() {
  const { student, today } = await requireActiveStudent();
  const beltIndex = BELTS.indexOf(beltFor(studentRef(student)));
  const upcoming = upcomingEvents(today);
  const entered = upcoming.filter((event) => isEntered(event, beltIndex));
  const past = pastEvents(today);
  const first = student.name.split(" ")[0];

  return (
    <>
      <PageHead eyebrow="Student portal" title="My events" sub={`Gradings, tournaments and seminars for ${first}`} sample />

      {entered.length ? (
        <Section title={`${first} is registered for`} className="mb-5">
          <ul className="divide-y divide-washi">
            {entered.map((event) => (
              <li key={event.slug} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
                <div>
                  <p className="font-bold">{event.title}</p>
                  <p className="text-sm text-warm">
                    {when(event)} · {event.time} · {event.venue}
                  </p>
                </div>
                <Pill tone="good">Entry confirmed · {formatINR(event.fee)} paid</Pill>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <h2 className="type-display mb-3 text-2xl">Coming up</h2>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {upcoming.map((event) => {
          const open = event.closesOn >= today;
          const full = event.entries >= event.capacity;
          const done = isEntered(event, beltIndex);
          return (
            <Card key={event.slug} as="li" stripe className="flex flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <Pill tone={EVENT_KIND_TONE[event.kind]}>{event.kind}</Pill>
                <span className="text-sm text-warm">{event.fee ? formatINR(event.fee) : "Free"}</span>
              </div>
              <h3 className="type-display mt-3 text-2xl">{event.title}</h3>
              <p className="mt-1 text-sm font-semibold">
                {when(event)} · {event.time}
              </p>
              <p className="text-sm text-warm">{event.venue}</p>
              <p className="mt-3 text-sm">{event.summary}</p>
              <p className="mt-3 text-sm text-warm">{event.eligibility}</p>
              <div className="mt-auto pt-4">
                {done ? (
                  <Pill tone="good">Registered</Pill>
                ) : !open ? (
                  <p className="text-sm font-semibold text-warm">Entries closed {dateLabel(event.closesOn)}</p>
                ) : full ? (
                  <p className="text-sm font-semibold text-warm">Event full</p>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <ButtonLink href={`/portal/events/${event.slug}/register`} size="sm">
                      Register {first}
                    </ButtonLink>
                    <span className="text-sm text-warm">Closes {dateLabel(event.closesOn)}</span>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </ul>

      <Section title="Past events" className="mt-6" flush>
        <DataTable
          rows={past}
          rowKey={(row) => row.slug}
          columns={[
            { header: "Event", cell: (row) => row.title },
            { header: "Date", cell: (row) => dateLabel(row.date) },
            { header: "Venue", cell: (row) => row.venue, hide: "md" },
            {
              header: "Results",
              cell: (row) =>
                row.slug === "district-kumite-cup-2026" ? (
                  <TextLink href={`/events/${row.slug}`}>{KUMITE_CUP_RESULTS.length} medals</TextLink>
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

export default function EventsPage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={3} />}>
      <Events />
    </Suspense>
  );
}
