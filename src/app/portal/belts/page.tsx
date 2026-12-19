import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { BeltSwatch } from "@/components/dojo/belt";
import { Facts, PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { attendanceRate, getStudentAttendance, requireActiveStudent, studentRef } from "@/lib/data/portal";
import { dateLabel, longDateLabel } from "@/lib/dates";
import { BELTS, gradingHistory, nextGrading } from "@/lib/demo/belts";
import { upcomingEvents } from "@/lib/demo/events";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Belt progression" };

async function Belts() {
  const { student, today } = await requireActiveStudent();
  const ref = studentRef(student);
  const attendance = await getStudentAttendance(student.id);
  const rate = attendanceRate(attendance).rate;
  const history = gradingHistory(ref);
  const { current, next, eligibleFrom, attendanceOk } = nextGrading(ref, rate);
  const currentIndex = BELTS.indexOf(current);
  const gradedOn = new Map(history.map((record) => [record.belt.key, record.date]));
  const grading = upcomingEvents(today).find((event) => event.kind === "Grading");
  const eligible = eligibleFrom <= (grading?.date ?? today) && attendanceOk;

  return (
    <>
      <PageHead eyebrow="Student portal" title="Belt progression" sub={`${student.name} · ${student.code}`} sample />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Section title="Current grade">
          <div className="flex items-center gap-4">
            <BeltSwatch belt={current} className="h-5 w-20" />
            <div>
              <p className="type-display text-4xl">{current.name} belt</p>
              <p className="text-warm">
                {current.kyu}
                {history[0] ? ` · graded ${dateLabel(history[0].date)}` : " · starting grade"}
              </p>
            </div>
          </div>
          <Facts
            className="mt-5"
            items={[
              { label: "Working towards", value: `${next.name} belt (${next.kyu})` },
              { label: "Eligible from", value: dateLabel(eligibleFrom) },
              {
                label: "Attendance",
                value: rate === null ? "No registers yet" : `${Math.round(rate * 100)}% (75% needed)`,
              },
              {
                label: "Next school grading",
                value: grading ? longDateLabel(grading.date) : "To be announced",
              },
            ]}
          />
          {grading ? (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {eligible ? (
                <ButtonLink href={`/portal/events/${grading.slug}/register`}>Register for {grading.title.toLowerCase()}</ButtonLink>
              ) : (
                <p className="text-sm text-warm">
                  {attendanceOk
                    ? `${student.name.split(" ")[0]} can grade from ${dateLabel(eligibleFrom)}.`
                    : "Attendance needs to reach 75% before the next grading."}{" "}
                  The Centre Manager recommends students for each grading.
                </p>
              )}
            </div>
          ) : null}
        </Section>

        <Section title="Grades">
          <ol className="grid gap-1">
            {BELTS.map((belt, index) => {
              const state = index < currentIndex ? "done" : index === currentIndex ? "current" : index === currentIndex + 1 ? "next" : "later";
              return (
                <li
                  key={belt.key}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2.5",
                    state === "current" && "bg-ink text-ivory",
                    state === "later" && "text-warm",
                  )}
                >
                  <BeltSwatch belt={belt} className={cn(state === "current" && belt.key === "black" && "ring-1 ring-ivory")} />
                  <span className="font-bold">{belt.name}</span>
                  <span className={cn("text-sm", state === "current" ? "text-washi" : "text-warm")}>{belt.kyu}</span>
                  <span className="ml-auto text-sm">
                    {state === "done" ? (
                      gradedOn.get(belt.key) ? dateLabel(gradedOn.get(belt.key)!) : "Starting grade"
                    ) : state === "current" ? (
                      "Current"
                    ) : state === "next" ? (
                      <Pill tone="warn">Next</Pill>
                    ) : (
                      `${belt.minMonths} months`
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm text-warm">Months shown are the minimum time at the previous grade.</p>
        </Section>
      </div>

      <Section title="Grading history" className="mt-5" flush>
        <DataTable
          rows={history}
          rowKey={(row) => row.belt.key}
          empty={<p className="pb-3 text-warm">No gradings yet. Most students take their first grading after four months.</p>}
          columns={[
            {
              header: "Grade",
              cell: (row) => (
                <span className="flex items-center gap-2.5">
                  <BeltSwatch belt={row.belt} className="w-7" />
                  {row.belt.name} ({row.belt.kyu})
                </span>
              ),
            },
            { header: "Date", cell: (row) => dateLabel(row.date) },
            { header: "Result", cell: (row) => <Pill tone="good">{row.result}</Pill>, hide: "sm" },
            { header: "Examiner", cell: (row) => row.examiner, hide: "lg" },
            { header: "Venue", cell: (row) => row.venue, hide: "md" },
          ]}
        />
      </Section>
    </>
  );
}

export default function BeltsPage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
      <Belts />
    </Suspense>
  );
}
