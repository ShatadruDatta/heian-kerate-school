import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill, SampleData } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { getAdminScope, listAttendance, listLedgers, listSchoolBatches, listSchoolStudents } from "@/lib/data/school";
import { addDays, dayLabel, monthLabel } from "@/lib/dates";
import { APPLICATIONS } from "@/lib/demo/admissions";
import { pendingOfflinePayments } from "@/lib/demo/finance";
import { formatINR, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Overview" };

async function Overview() {
  const { today } = await getAdminScope();
  const [students, ledgers, { centres, batches }, attendance] = await Promise.all([
    listSchoolStudents(),
    listLedgers(),
    listSchoolBatches(),
    listAttendance({ days: 28 }),
  ]);
  const month = today.slice(0, 7);
  const active = students.filter((s) => s.status === "active" && s.centre);
  const collected = ledgers.flatMap((l) => l.invoices).filter((i) => i.paidOn?.startsWith(month));
  const open = ledgers.flatMap((l) => l.unpaid);
  const frozen = ledgers.filter((l) => l.frozen);
  const offline = pendingOfflinePayments(ledgers, today);
  const pendingApps = APPLICATIONS.filter((a) => a.status === "Submitted" || a.status === "Documents pending");
  const missing = attendance.missing.filter((m) => m.date >= addDays(today, -7));

  const rows = centres.map((c) => {
    const centreStudents = active.filter((s) => s.centre?.id === c.id);
    const centreLedgers = ledgers.filter((l) => l.student.centreCode === c.code);
    const sessions = attendance.sessions.filter((s) => s.batch.centre.id === c.id);
    const present = sessions.reduce((n, s) => n + s.present, 0);
    const marked = sessions.reduce((n, s) => n + s.present + s.absent, 0);
    return {
      centre: c,
      batches: batches.filter((b) => b.centre.id === c.id && b.status === "active").length,
      students: centreStudents.length,
      attendance: percent(present, marked),
      collected: centreLedgers.flatMap((l) => l.invoices).filter((i) => i.paidOn?.startsWith(month)).reduce((n, i) => n + i.total, 0),
      outstanding: centreLedgers.reduce((n, l) => n + l.outstanding, 0),
    };
  });

  const attention = [
    { label: "Admissions to review", count: pendingApps.length, href: "/admin/admissions", tone: "warn" as const },
    { label: "Cash and UPI payments to confirm", count: offline.length, href: "/admin/collections", tone: "warn" as const },
    { label: "Frozen accounts (3 months unpaid)", count: frozen.length, href: "/admin/overdue", tone: "bad" as const },
    { label: "Registers not saved (last 7 days)", count: missing.length, href: "/admin/attendance", tone: "bad" as const },
  ];

  return (
    <>
      <PageHead eyebrow="Super Admin" title="Overview" sub={`Across all training centres · ${monthLabel(month)}`} />
      <StatGrid>
        <Stat label="Active students" value={String(active.length)} note={`Across ${centres.length} centres`} href="/admin/students" />
        <Stat label={`Collected in ${monthLabel(month).split(" ")[0]}`} value={formatINR(collected.reduce((n, i) => n + i.total, 0))} note={`${collected.length} payments · sample`} href="/admin/collections" />
        <Stat
          label="Outstanding"
          value={formatINR(open.reduce((n, i) => n + i.total, 0))}
          tone="warn"
          note={`${open.length} open invoices · sample`}
          href="/admin/overdue"
        />
        <Stat
          label="Attendance, 4 weeks"
          value={percent(
            attendance.sessions.reduce((n, s) => n + s.present, 0),
            attendance.sessions.reduce((n, s) => n + s.present + s.absent, 0),
          )}
          note={`${attendance.sessions.length} registers saved`}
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
        <Section title="Needs attention">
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

export default function OverviewPage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={4} rows={5} />}>
      <Overview />
    </Suspense>
  );
}
