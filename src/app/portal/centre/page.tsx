import type { Metadata } from "next";
import { Suspense } from "react";
import { TextLink } from "@/components/dojo/actions";
import { EmptyState, Facts, PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { DataTable } from "@/components/dojo/table";
import { requireActiveStudent } from "@/lib/data/portal";
import { dayLabel, nowTimeIST } from "@/lib/dates";
import { formatPhone, formatTimeRange, summarizeSchedule } from "@/lib/format";
import { upcomingOccurrences } from "@/lib/schedule";
import { weekdayNames } from "@/lib/validation/admin";

export const metadata: Metadata = { title: "Centre and batch" };

async function CentreAndBatch() {
  const { student, today } = await requireActiveStudent();
  const enrolment = student.enrolment;
  if (!enrolment) {
    return (
      <>
        <PageHead eyebrow="Student portal" title="Centre and batch" sub={student.name} />
        <Section>
          <EmptyState title="Not enrolled in a batch">
            {student.name} isn’t in a batch at the moment. The office can help: see Help and support.
          </EmptyState>
        </Section>
      </>
    );
  }
  const { centre, batch } = enrolment;
  const upcoming = upcomingOccurrences(batch.slots, today, 6, nowTimeIST());

  return (
    <>
      <PageHead eyebrow="Student portal" title="Centre and batch" sub={`${centre.name} · ${batch.name}`} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title={`${centre.name} centre`}>
          <Facts
            columns={1}
            items={[
              { label: "Address", value: [centre.address, centre.city, centre.pincode].filter(Boolean).join(", ") },
              { label: "Centre phone", value: formatPhone(centre.phone) },
              { label: "Email", value: centre.email ?? "—" },
              {
                label: "Directions",
                value: centre.mapUrl ? (
                  <TextLink href={centre.mapUrl} target="_blank" rel="noreferrer">
                    Open in Google Maps
                  </TextLink>
                ) : (
                  "—"
                ),
              },
            ]}
          />
        </Section>
        <Section title={batch.name}>
          <Facts
            items={[
              { label: "Class times", value: summarizeSchedule(batch.slots) },
              { label: "Instructor", value: batch.instructor ?? "—" },
              { label: "Ages", value: batch.ageGroup ?? "—" },
              { label: "Level", value: batch.skillLevel ?? "—" },
            ]}
          />
        </Section>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Section title="Weekly timetable" flush>
          <DataTable
            rows={batch.slots}
            rowKey={(slot) => `${slot.weekday}-${slot.start_time}`}
            columns={[
              { header: "Day", cell: (slot) => weekdayNames[slot.weekday - 1] },
              { header: "Time", cell: (slot) => formatTimeRange(slot.start_time, slot.end_time) },
            ]}
          />
        </Section>
        <Section title="Next classes">
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {upcoming.map((o) => (
              <li key={`${o.date}-${o.start}`} className="rounded-md border border-washi bg-field p-3">
                <p className="font-bold">{o.date === today ? "Today" : dayLabel(o.date)}</p>
                <p className="text-sm text-warm tabular-nums">{formatTimeRange(o.start, o.end)}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-warm">Holiday closures are posted under Notices.</p>
        </Section>
      </div>
    </>
  );
}

export default function CentrePage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={5} />}>
      <CentreAndBatch />
    </Suspense>
  );
}
