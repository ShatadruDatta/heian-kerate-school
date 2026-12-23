import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { Card, EmptyState, PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { getTrainingDay, type ClassOnDay } from "@/lib/data/manager";
import { dayLabel, longDayLabel } from "@/lib/dates";
import { formatTimeRange } from "@/lib/format";
import { upcomingOccurrences } from "@/lib/schedule";

export const metadata: Metadata = { title: "Class Attendance" };

const registerHref = (c: ClassOnDay) => `/manager/register/${c.batch.id}?date=${c.date}&start=${c.start}`;

function ClassCard({ c, now, isToday, showCentre }: { c: ClassOnDay; now: string; isToday: boolean; showCentre: boolean }) {
  const started = !isToday || c.start <= now;
  const state = c.saved ? "saved" : started ? "due" : "later";
  return (
    <Card as="li" stripe className="flex flex-col p-4 sm:p-5">
      <p className="text-sm text-warm tabular-nums">
        {formatTimeRange(c.start, c.end)}
        {showCentre ? ` · ${c.batch.centre.name}` : ""}
      </p>
      <h3 className="type-display mt-1 text-[28px] leading-tight">{c.batch.name}</h3>
      <p className="text-sm text-warm">
        {c.enrolled} enrolled{c.batch.ageGroup ? ` · ${c.batch.ageGroup}` : ""}
      </p>
      <div className="mt-3">
        {state === "saved" ? (
          <Pill tone="good">
            Saved · {c.saved!.present} present, {c.saved!.absent} absent
          </Pill>
        ) : state === "due" ? (
          <Pill tone="bad">Attendance due</Pill>
        ) : (
          <Pill tone="neutral">Starts at {c.start}</Pill>
        )}
      </div>
      <div className="mt-auto pt-4">
        {c.saved ? (
          <ButtonLink href={`/manager/registers/${c.saved.sessionId}`} variant="outline" className="w-full sm:w-auto">
            View register
          </ButtonLink>
        ) : (
          <ButtonLink href={registerHref(c)} variant={state === "due" ? "default" : "outline"} className="w-full sm:w-auto">
            {state === "due" ? "Take attendance" : "Open register"}
          </ButtonLink>
        )}
      </div>
    </Card>
  );
}

async function TrainingDay() {
  const { centres, batches, today, now, todayClasses, yesterdayClasses, yesterday } = await getTrainingDay();
  const showCentre = centres.length > 1;
  const due = [...todayClasses.filter((c) => !c.saved && c.start <= now), ...yesterdayClasses.filter((c) => !c.saved)];
  const students = new Map<string, number>();
  for (const c of [...todayClasses, ...yesterdayClasses]) students.set(c.batch.id, c.enrolled);
  const next = batches
    .flatMap((b) => upcomingOccurrences(b.slots, today, 1, "23:59").map((o) => ({ ...o, batch: b })))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0];

  return (
    <>
      <PageHead
        eyebrow="Attendance portal"
        title="Class Attendance"
        sub={`${centres.map((c) => c.name).join(" and ") || "No centre assigned"} · ${longDayLabel(today)}`}
      />

      <StatGrid>
        <Stat label="Classes today" value={String(todayClasses.length)} note={todayClasses.length ? `${todayClasses.filter((c) => c.saved).length} saved` : "Rest day"} />
        <Stat
          label="Registers due"
          value={String(due.length)}
          tone={due.length ? "bad" : "good"}
          note={
            yesterdayClasses.some((c) => !c.saved)
              ? "Yesterday’s close at midnight tonight"
              : due.length
                ? "Save by midnight tomorrow"
                : "All caught up"
          }
        />
        <Stat label="Batches" value={String(batches.filter((b) => b.status === "active").length)} note="At your centres" href="/manager/schedule" />
      </StatGrid>

      <section aria-labelledby="today" className="mt-6">
        <h2 id="today" className="type-display mb-3 text-2xl">
          Today
        </h2>
        {todayClasses.length ? (
          <ul className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {todayClasses.map((c) => (
              <ClassCard key={`${c.batch.id}-${c.start}`} c={c} now={now} isToday showCentre={showCentre} />
            ))}
          </ul>
        ) : (
          <Section>
            <EmptyState title="No classes today">
              {next ? (
                <>
                  Next class: {next.batch.name}, {dayLabel(next.date)} at {next.start}.
                </>
              ) : (
                "No classes are scheduled at your centres."
              )}
            </EmptyState>
          </Section>
        )}
      </section>

      {yesterdayClasses.length ? (
        <section aria-labelledby="yesterday" className="mt-6">
          <h2 id="yesterday" className="type-display text-2xl">
            Yesterday, {dayLabel(yesterday)}
          </h2>
          <p className="mb-3 text-sm text-warm">You can still save or correct these registers until midnight tonight.</p>
          <ul className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {yesterdayClasses.map((c) => (
              <ClassCard key={`${c.batch.id}-${c.start}`} c={c} now={now} isToday={false} showCentre={showCentre} />
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-6 text-sm text-warm">
        Older registers are under <Link href="/manager/registers" className="font-semibold text-vermilion hover:underline">Attendance Details</Link>.
        Only the Super Admin can correct them.
      </p>
    </>
  );
}

export default function TrainingDayPage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={3} rows={3} />}>
      <TrainingDay />
    </Suspense>
  );
}
