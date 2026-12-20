import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, Facts, PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { GradingSheet, type GradingRow } from "@/components/manager/grading-sheet";
import { listAssignedStudents } from "@/lib/data/manager";
import { longDateLabel } from "@/lib/dates";
import { BELTS, beltFor } from "@/lib/demo/belts";
import { upcomingEvents } from "@/lib/demo/events";
import { percent } from "@/lib/format";

export const metadata: Metadata = { title: "Record grading" };

async function Grading() {
  const { students, today } = await listAssignedStudents({});
  const grading = upcomingEvents(today).find((e) => e.kind === "Grading");
  if (!grading) {
    return (
      <Section>
        <EmptyState title="No grading scheduled">The Super Admin sets up each grading under Examinations.</EmptyState>
      </Section>
    );
  }
  // Sample: students past white belt are the ones entered for this grading.
  const rows: GradingRow[] = students
    .map((s) => ({ s, belt: beltFor({ code: s.code, batch: s.batch.name }) }))
    .filter(({ belt }) => belt.key !== "white" && belt.key !== "black")
    .map(({ s, belt }) => {
      const next = BELTS[BELTS.indexOf(belt) + 1];
      const rate = s.attendance.total ? s.attendance.present / s.attendance.total : 1;
      return {
        id: s.id,
        name: s.name,
        code: s.code,
        from: { name: belt.name, color: belt.color },
        to: { name: next.name, color: next.color },
        attendance: percent(s.attendance.present, s.attendance.total),
        ready: rate >= 0.75,
      };
    });

  return (
    <div className="grid gap-5">
      <Section title={grading.title}>
        <Facts
          items={[
            { label: "Date", value: `${longDateLabel(grading.date)} · ${grading.time}` },
            { label: "Venue", value: grading.venue },
            { label: "Your entrants", value: String(rows.length) },
            { label: "Examiner", value: "Sensei R. Chatterjee (5th dan)" },
          ]}
        />
      </Section>
      {rows.length ? (
        <GradingSheet rows={rows} eventTitle={grading.title} />
      ) : (
        <Section>
          <EmptyState title="No entrants from your centres" />
        </Section>
      )}
    </div>
  );
}

export default function GradingPage() {
  return (
    <>
      <PageHead
        eyebrow="Attendance portal"
        title="Record grading"
        sub="Enter each student’s result on the day. The Super Admin approves results before belts change."
        sample
      />
      <Suspense fallback={<PageSkeleton tiles={0} rows={8} />}>
        <Grading />
      </Suspense>
    </>
  );
}
