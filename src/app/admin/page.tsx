import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pill, SampleData } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { getAdminScope, listAttendance, listEnrolmentSpans, listLedgers, listSchoolBatches, listSchoolStudents } from "@/lib/data/school";
import { addDays, dayLabel, daysBetween, lastDayOfMonth, monthLabel, monthName, monthsOfYear } from "@/lib/dates";
import { APPLICATIONS } from "@/lib/demo/admissions";
import { pendingOfflinePayments } from "@/lib/demo/finance";
import { formatINR, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Overview" };

async function Overview({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const query = await searchParams;
  const { today } = await getAdminScope();
  // January to December of this year; the current month unless another is chosen.
  const current = today.slice(0, 7);
  const months = monthsOfYear(today.slice(0, 4));
  const month = months.find((m) => m === query.month) ?? current;
  const past = month < current;
  // Payments and registers are those within the month. Students and dues are as they stood on its
  // last day, which for this month means today.
  const asOf = past ? lastDayOfMonth(month) : today;
  const asOfLabel = `${Number(asOf.slice(8))} ${monthName(month).slice(0, 3)}`; // "30 Nov"
  const [students, enrolments, ledgers, { centres, batches }, attendance] = await Promise.all([
    listSchoolStudents(),
    listEnrolmentSpans(),
    listLedgers(),
    listSchoolBatches(),
    // From the 1st of the month, and at least the fortnight "Registers not saved" looks back over.
    listAttendance({ days: Math.max(14, daysBetween(`${month}-01`, today) + 1) }),
  ]);
  // This month: students active now, as on the Students page. Earlier months: who was enrolled on
  // the last day, keyed by student so a transfer that day doesn't count twice.
  const enrolled = new Map(
    past
      ? enrolments.filter((e) => e.start <= asOf && (!e.end || e.end >= asOf)).map((e) => [e.studentId, e.centreId])
      : students.flatMap((s) => (s.status === "active" && s.centre ? [[s.id, s.centre.id] as const] : [])),
  );
  const enrolledAt = (centreId: string) => [...enrolled.values()].filter((id) => id === centreId).length;
  const invoices = ledgers.flatMap((l) => l.invoices.map((i) => ({ ...i, centreCode: l.student.centreCode })));
  const collected = invoices.filter((i) => i.paidOn?.startsWith(month));
  // Unpaid on `asOf`: issued by then and not yet paid by then. For this month, every open invoice.
  const open = invoices.filter((i) => i.issuedOn <= asOf && !(i.paidOn && i.paidOn <= asOf));
  const sessions = attendance.sessions.filter((s) => s.date.startsWith(month));
  const sum = (list: typeof invoices) => list.reduce((n, i) => n + i.total, 0);
  const frozen = ledgers.filter((l) => l.frozen);
  const offline = pendingOfflinePayments(ledgers, today);
  const pendingApps = APPLICATIONS.filter((a) => a.status === "Submitted" || a.status === "Documents pending");
  const missing = attendance.missing.filter((m) => m.date >= addDays(today, -7));

  const rows = centres.map((c) => {
    const centreSessions = sessions.filter((s) => s.batch.centre.id === c.id);
    return {
      centre: c,
      batches: batches.filter((b) => b.centre.id === c.id && b.status === "active").length,
      students: enrolledAt(c.id),
      attendance: attendanceRate(centreSessions),
      collected: sum(collected.filter((i) => i.centreCode === c.code)),
      outstanding: sum(open.filter((i) => i.centreCode === c.code)),
    };
  });

  const attention = [
    { label: "Admissions to review", count: pendingApps.length, href: "/admin/admissions", tone: "warn" as const },
    { label: "Cash and UPI payments to confirm", count: offline.length, href: "/admin/collections", tone: "warn" as const },
    { label: "Frozen accounts (3 months unpaid)", count: frozen.length, href: "/admin/overdue?missed=frozen", tone: "bad" as const },
    { label: "Registers not saved (last 7 days)", count: missing.length, href: "/admin/attendance", tone: "bad" as const },
  ];

  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Overview"
        sub={`Across all training centres · ${monthLabel(month)}`}
        actions={
          <FilterBar action="/admin" className="mb-0">
            <FilterSelect name="month" label="Month" value={month} options={months.map((m) => ({ value: m, label: monthLabel(m) }))} />
          </FilterBar>
        }
      />
      <StatGrid>
        <Stat
          label="Active students"
          value={String(enrolled.size)}
          note={past ? `On ${asOfLabel}, across ${centres.length} centres` : `Across ${centres.length} centres`}
          href="/admin/students"
        />
        <Stat
          label={`Collected in ${monthName(month)}`}
          value={formatINR(sum(collected))}
          note={`${collected.length} payments · sample`}
          href={month === current ? "/admin/collections" : `/admin/collections?month=${month}`}
        />
        <Stat
          label={past ? `Outstanding on ${asOfLabel}` : "Outstanding"}
          value={formatINR(sum(open))}
          tone="warn"
          note={`${open.length} open invoices · sample`}
          href="/admin/overdue"
        />
        <Stat
          label={`Attendance in ${monthName(month)}`}
          value={attendanceRate(sessions)}
          note={sessions.length ? `${sessions.length} registers saved` : "No registers saved"}
          href="/admin/attendance"
        />
      </StatGrid>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Section title="Centre summary" actions={<SampleData label="Fee columns are sample data" />} flush>
          <DataTable
            rows={rows}
            rowKey={(r) => r.centre.id}
            columns={[
              {
                header: "Centre",
                cell: (r) => (
                  <Link href={`/admin/students?centre=${r.centre.code.toLowerCase()}`} className="hover:text-vermilion hover:underline">
                    {r.centre.name}
                  </Link>
                ),
              },
              { header: "Batches", cell: (r) => r.batches, align: "right", hide: "md" },
              { header: "Students", cell: (r) => r.students, align: "right" },
              { header: "Attendance", cell: (r) => r.attendance, align: "right", hide: "sm" },
              { header: "Collected", cell: (r) => formatINR(r.collected), align: "right", hide: "sm" },
              { header: "Outstanding", cell: (r) => formatINR(r.outstanding), align: "right" },
            ]}
          />
        </Section>
        <Section title="Needs attention" description={month === current ? undefined : `These are for today, not ${monthLabel(month)}.`}>
          <ul className="divide-y divide-washi">
            {attention.map((a) => (
              <li key={a.label}>
                <Link href={a.href} className="flex items-center justify-between gap-3 py-3 font-semibold hover:text-vermilion">
                  {a.label}
                  <Pill tone={a.count ? a.tone : "good"}>{a.count}</Pill>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      {missing.length ? (
        <Section title="Registers not saved" description="Classes in the last week with no attendance saved." className="mt-5" flush>
          <DataTable
            rows={missing}
            rowKey={(m) => `${m.batch.id}-${m.date}-${m.start}`}
            columns={[
              { header: "Class", cell: (m) => `${dayLabel(m.date)} · ${m.start}` },
              { header: "Batch", cell: (m) => m.batch.name },
              { header: "Centre", cell: (m) => m.batch.centre.name, hide: "sm" },
            ]}
          />
        </Section>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2.5">
        <ButtonLink href="/admin/payments/record">Record offline payment</ButtonLink>
        <ButtonLink href="/admin/overdue" variant="outline">
          Review dues
        </ButtonLink>
        <ButtonLink href="/admin/notifications/compose" variant="outline">
          Send a notice
        </ButtonLink>
      </div>
    </>
  );
}

function attendanceRate(sessions: { present: number; absent: number }[]) {
  return percent(
    sessions.reduce((n, s) => n + s.present, 0),
    sessions.reduce((n, s) => n + s.present + s.absent, 0),
  );
}

export default function OverviewPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={4} rows={5} />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}
