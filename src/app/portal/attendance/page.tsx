import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { attendanceRate, getStudentAttendance, requireActiveStudent, type AttendanceEntry } from "@/lib/data/portal";
import { addDays, dayLabel, monthLabel } from "@/lib/dates";
import { formatTimeRange } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Attendance history" };

function rateText(entries: AttendanceEntry[]) {
  const { rate } = attendanceRate(entries);
  return rate === null ? "—" : `${Math.round(rate * 100)}%`;
}

async function Attendance() {
  const { student, today } = await requireActiveStudent();
  const entries = await getStudentAttendance(student.id);

  if (!entries.length) {
    return (
      <>
        <PageHead eyebrow="Student portal" title="Attendance history" sub={student.name} />
        <Section>
          <EmptyState title="No registers yet">
            Attendance appears here once the Centre Manager saves the register after {student.name.split(" ")[0]}’s first class.
          </EmptyState>
        </Section>
      </>
    );
  }

  const month = today.slice(0, 7);
  const thisMonth = entries.filter((e) => e.date.startsWith(month));
  const last28 = entries.filter((e) => e.date > addDays(today, -28));
  const run = entries.findIndex((e) => e.status === "absent");
  const streak = run === -1 ? entries.length : run;
  const months = Array.from(new Set(entries.map((e) => e.date.slice(0, 7))));

  return (
    <>
      <PageHead
        eyebrow="Student portal"
        title="Attendance history"
        sub={`${student.name} · from the registers saved by the Centre Manager`}
      />
      <StatGrid>
        <Stat
          label={`${monthLabel(month).split(" ")[0]} so far`}
          value={rateText(thisMonth)}
          note={`${attendanceRate(thisMonth).present} of ${thisMonth.length} classes`}
        />
        <Stat label="Last four weeks" value={rateText(last28)} note={`${attendanceRate(last28).present} of ${last28.length} classes`} />
        <Stat label="Classes in a row" value={String(streak)} note={streak === entries.length ? "No absences on record" : "Since the last absence"} />
        <Stat
          label="All records"
          value={rateText(entries)}
          note={`${attendanceRate(entries).present} of ${entries.length} classes`}
          tone={(attendanceRate(entries).rate ?? 1) < 0.75 ? "warn" : undefined}
        />
      </StatGrid>

      <Section title="By month" className="mt-5">
        <div className="grid gap-5">
          {months.map((m) => {
            const list = entries.filter((e) => e.date.startsWith(m)).reverse();
            return (
              <div key={m}>
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-bold">{monthLabel(m)}</span>
                  <span className="text-sm text-warm tabular-nums">
                    {attendanceRate(list).present} of {list.length} · {rateText(list)}
                  </span>
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {list.map((e) => (
                    <li
                      key={`${e.date}-${e.start}`}
                      title={`${dayLabel(e.date)}: ${e.status === "present" ? "Present" : "Absent"}`}
                      className={cn(
                        "grid size-10 place-items-center rounded-md border text-sm font-bold tabular-nums",
                        e.status === "present" ? "border-pine/30 bg-pine-wash text-pine" : "border-vermilion/40 bg-ivory text-vermilion line-through",
                      )}
                    >
                      <span className="sr-only">
                        {dayLabel(e.date)} {e.status}
                      </span>
                      <span aria-hidden>{Number(e.date.slice(8))}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="mt-4 flex flex-wrap gap-4 text-sm text-warm">
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm bg-pine-wash ring-1 ring-pine/30" /> Present
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm bg-ivory ring-1 ring-vermilion/40" /> Absent
          </span>
        </p>
      </Section>

      <Section title="Every class" className="mt-5" flush>
        <DataTable
          rows={entries}
          rowKey={(row) => `${row.date}-${row.start}`}
          columns={[
            { header: "Date", cell: (row) => dayLabel(row.date) },
            { header: "Time", cell: (row) => formatTimeRange(row.start, row.end), hide: "sm" },
            { header: "Batch", cell: (row) => row.batch, hide: "md" },
            { header: "Centre", cell: (row) => row.centre, hide: "lg" },
            {
              header: "Status",
              cell: (row) => <Pill tone={row.status === "present" ? "good" : "bad"}>{row.status === "present" ? "Present" : "Absent"}</Pill>,
            },
          ]}
        />
      </Section>
    </>
  );
}

export default function AttendancePage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={4} />}>
      <Attendance />
    </Suspense>
  );
}
