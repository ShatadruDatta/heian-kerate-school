import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, TextLink } from "@/components/dojo/actions";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill, SampleData } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { attendanceRate, getStudentAttendance, requireActiveStudent, studentRef } from "@/lib/data/portal";
import { dateLabel, dayLabel, monthName, nowTimeIST, shortMonthLabel } from "@/lib/dates";
import { beltFor } from "@/lib/demo/belts";
import { FAMILY_NOTICES } from "@/lib/demo/content";
import { ledgerFor, statusLabel, statusTone } from "@/lib/demo/finance";
import { formatINR, formatTimeRange } from "@/lib/format";
import { upcomingOccurrences } from "@/lib/schedule";

export const metadata: Metadata = { title: "Dashboard" };

async function Dashboard() {
  const { student, today } = await requireActiveStudent();
  const ref = studentRef(student);
  const [attendance] = await Promise.all([getStudentAttendance(student.id)]);
  const ledger = ledgerFor(ref, today);
  const belt = beltFor(ref);
  const next = student.enrolment ? upcomingOccurrences(student.enrolment.batch.slots, today, 1, nowTimeIST())[0] : undefined;
  const thisMonth = attendanceRate(attendance.filter((a) => a.date.startsWith(today.slice(0, 7))));
  const recent = attendanceRate(attendance.slice(0, 16));
  const currentInvoice = ledger.invoices[0];

  return (
    <>
      <PageHead eyebrow="Student portal" title="Dashboard" sub={`${student.name} · ${student.code ?? "ID pending"}`} />

      {ledger.frozen ? (
        <Alert variant="destructive" className="mb-5">
          <AlertDescription>
            Online payment is paused after three missed months. Please contact the office to settle{" "}
            {formatINR(ledger.outstanding)}. <TextLink href="/portal/fees/overdue">See what’s owed</TextLink>
          </AlertDescription>
        </Alert>
      ) : ledger.missedMonths > 0 ? (
        <Alert variant="warning" className="mb-5">
          <AlertDescription>
            {ledger.missedMonths === 1 ? "One month’s fee is" : `${ledger.missedMonths} months’ fees are`} overdue. A late fee
            of {formatINR(ledger.penalty)} has been added.
          </AlertDescription>
        </Alert>
      ) : null}

      <StatGrid>
        <Stat
          label={`${monthName(today.slice(0, 7))} dues`}
          value={ledger.outstanding > 0 ? formatINR(ledger.outstanding) : "Paid"}
          tone={ledger.outstanding === 0 ? "good" : ledger.missedMonths > 0 ? "bad" : "warn"}
          note={ledger.outstanding > 0 ? `Due by ${dayLabel(currentInvoice.dueOn)}` : "Monthly training"}
          href="/portal/fees"
        />
        <Stat
          label="Next class"
          value={next ? next.start : "—"}
          note={
            next && student.enrolment
              ? `${next.date === today ? "Today" : dayLabel(next.date)} · ${student.enrolment.centre.name} · ${student.enrolment.batch.name}`
              : "No class times yet"
          }
          href="/portal/centre"
        />
        <Stat label="Current belt" value={belt.name} note={`${belt.kyu} · View progression`} href="/portal/belts" />
        <Stat
          label="Attendance"
          value={recent.rate === null ? "—" : `${Math.round(recent.rate * 100)}%`}
          note={thisMonth.total ? `${thisMonth.present} of ${thisMonth.total} classes this month` : "No registers this month yet"}
          href="/portal/attendance"
        />
      </StatGrid>

      <div className="mt-4 flex flex-wrap gap-2.5">
        {ledger.outstanding > 0 && !ledger.frozen ? (
          <ButtonLink href="/portal/fees/checkout">Pay {formatINR(ledger.outstanding)}</ButtonLink>
        ) : null}
        <ButtonLink href="/portal/centre" variant="outline">
          View schedule
        </ButtonLink>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Section
          title="Payment history"
          actions={<SampleData />}
          flush
        >
          <DataTable
            rows={ledger.invoices.slice(0, 4)}
            rowKey={(row) => row.number}
            columns={[
              { header: "Period", cell: (row) => shortMonthLabel(row.period) },
              { header: "Amount", cell: (row) => formatINR(row.total), align: "right" },
              { header: "Channel", cell: (row) => row.channel ?? "—", hide: "sm" },
              { header: "Status", cell: (row) => <Pill tone={statusTone(row.status)}>{statusLabel(row.status)}</Pill> },
              {
                header: "Receipt",
                cell: (row) =>
                  row.receipt ? (
                    <Link href={`/portal/payments/${row.receipt}`} className="font-semibold text-vermilion hover:underline">
                      {row.receipt}
                    </Link>
                  ) : (
                    "—"
                  ),
                hide: "sm",
              },
            ]}
          />
          <p className="px-4 pt-3 pb-3 text-sm sm:px-[22px]">
            <TextLink href="/portal/payments">All payments and receipts</TextLink>
          </p>
        </Section>

        <Section title="Notices" actions={<TextLink href="/portal/notices" className="text-sm">Inbox</TextLink>}>
          <ul className="divide-y divide-washi">
            {FAMILY_NOTICES.slice(0, 3).map((notice) => (
              <li key={notice.id} className="py-3 first:pt-0">
                <p className="flex items-center gap-2 text-xs font-semibold text-warm">
                  {notice.unread ? <span className="size-2 rounded-full bg-vermilion" aria-label="Unread" /> : null}
                  {notice.channel} · {dateLabel(notice.date)}
                </p>
                <p className="mt-0.5 font-bold">{notice.subject}</p>
                <p className="mt-0.5 line-clamp-2 text-sm text-warm">{notice.body}</p>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {student.enrolment ? (
        <Section title="Coming up" className="mt-5">
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingOccurrences(student.enrolment.batch.slots, today, 4, nowTimeIST()).map((o) => (
              <li key={`${o.date}-${o.start}`} className="rounded-md border border-washi bg-field p-3">
                <p className="font-bold">{o.date === today ? "Today" : dayLabel(o.date)}</p>
                <p className="text-sm text-warm tabular-nums">
                  {formatTimeRange(o.start, o.end)} · {student.enrolment!.batch.name}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={4} />}>
      <Dashboard />
    </Suspense>
  );
}
