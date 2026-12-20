import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { Card, PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { getSchedule } from "@/lib/data/manager";
import { addDays, dayLabel } from "@/lib/dates";
import { formatTimeRange, summarizeSchedule } from "@/lib/format";
import { occurrencesOn } from "@/lib/schedule";

export const metadata: Metadata = { title: "Batch schedule" };

async function Schedule() {
  const { batches, counts, today, centres } = await getSchedule();
  const showCentre = centres.length > 1;
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((date) => ({
    date,
    classes: batches
      .filter((b) => b.status === "active")
      .flatMap((b) => occurrencesOn(b.slots, date).map((o) => ({ ...o, batch: b })))
      .sort((a, b) => a.start.localeCompare(b.start)),
  }));

  return (
    <>
      <PageHead eyebrow="Attendance portal" title="Batch schedule" sub="Weekly class times at your centres. Changes show on the website within minutes." />
      <ul className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {batches.map((b) => {
          const enrolled = counts.get(b.id) ?? 0;
          return (
            <Card key={b.id} as="li" stripe className="flex flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-warm">{showCentre ? b.centre.name : b.ageGroup ?? ""}</p>
                {b.status === "active" ? null : <Pill tone="neutral">Inactive</Pill>}
              </div>
              <h2 className="type-display mt-1 text-[28px]">{b.name}</h2>
              <p className="font-semibold tabular-nums">{summarizeSchedule(b.slots)}</p>
              <p className="mt-1 text-sm text-warm">
                {enrolled}
                {b.capacity ? ` of ${b.capacity}` : ""} places taken{b.skillLevel ? ` · ${b.skillLevel}` : ""}
              </p>
              {b.capacity ? (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand" aria-hidden>
                  <div className="h-full bg-ink" style={{ width: `${Math.min(100, (enrolled / b.capacity) * 100)}%` }} />
                </div>
              ) : null}
              <div className="mt-auto pt-4">
                <ButtonLink href={`/manager/schedule/${b.id}/edit`} variant="outline" size="sm">
                  Edit times
                </ButtonLink>
              </div>
            </Card>
          );
        })}
      </ul>

      <Section title="Next seven days" className="mt-6">
        <ol className="grid gap-3">
          {week.map((day) => (
            <li key={day.date} className="grid gap-1 border-b border-washi pb-3 last:border-0 sm:grid-cols-[140px_1fr]">
              <p className="font-bold">{day.date === today ? "Today" : dayLabel(day.date)}</p>
              {day.classes.length ? (
                <ul className="flex flex-wrap gap-2">
                  {day.classes.map((c) => (
                    <li key={`${c.batch.id}-${c.start}`} className="rounded-md border border-washi bg-field px-2.5 py-1 text-sm">
                      <span className="font-semibold tabular-nums">{formatTimeRange(c.start, c.end)}</span> {c.batch.name}
                      {showCentre ? <span className="text-warm"> · {c.batch.centre.name}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-warm">No classes</p>
              )}
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}

export default function SchedulePage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={3} rows={6} />}>
      <Schedule />
    </Suspense>
  );
}
