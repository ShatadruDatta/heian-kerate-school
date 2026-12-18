import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { SampleData } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { getAdminScope, listAttendance, listLedgers, listSchoolBatches, listSchoolStudents } from "@/lib/data/school";
import { addMonths, shortMonthLabel } from "@/lib/dates";
import { formatINR, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Reports" };

function Bars({ rows, format }: { rows: { label: string; value: number; note?: string }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[88px_1fr_auto] items-center gap-3 text-sm">
          <span className="font-semibold">{r.label}</span>
          <span className="h-4 overflow-hidden rounded-sm bg-sand" aria-hidden>
            <span className="block h-full bg-ink" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="text-right tabular-nums">
            {format(r.value)}
            {r.note ? <span className="text-warm"> · {r.note}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

async function Reports() {
  const { today } = await getAdminScope();
  const [students, ledgers, { centres }, attendance] = await Promise.all([listSchoolStudents(), listLedgers(), listSchoolBatches(), listAttendance({ days: 56 })]);
  const months = [5, 4, 3, 2, 1, 0].map((n) => addMonths(`${today.slice(0, 7)}-01`, -n).slice(0, 7));
  const invoices = ledgers.flatMap((l) => l.invoices);
  const collections = months.map((m) => {
    const issued = invoices.filter((i) => i.period === m);
    const paid = issued.filter((i) => i.status === "paid");
    return { label: shortMonthLabel(m), value: paid.reduce((n, i) => n + i.total, 0), note: percent(paid.length, issued.length) + " paid" };
  });
  const admissions = months.map((m) => ({ label: shortMonthLabel(m), value: students.filter((s) => s.admittedOn?.startsWith(m)).length }));
  const byCentre = centres.map((c) => {
    const sessions = attendance.sessions.filter((s) => s.batch.centre.id === c.id);
    const present = sessions.reduce((n, s) => n + s.present, 0);
    const marked = sessions.reduce((n, s) => n + s.present + s.absent, 0);
    return {
      centre: c.name,
      students: students.filter((s) => s.status === "active" && s.centre?.id === c.id).length,
      registers: sessions.length,
      attendance: percent(present, marked),
      rate: marked ? present / marked : 0,
    };
  });

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Section title="Attendance by centre" description="Last eight weeks, from saved registers." flush>
        <DataTable
          rows={byCentre}
          rowKey={(r) => r.centre}
          columns={[
            { header: "Centre", cell: (r) => r.centre },
            { header: "Students", cell: (r) => r.students, align: "right" },
            { header: "Registers", cell: (r) => r.registers, align: "right", hide: "sm" },
            { header: "Attendance", cell: (r) => r.attendance, align: "right" },
          ]}
        />
      </Section>
      <Section title="New students by month" description="From admission dates on student records.">
        <Bars rows={admissions} format={(n) => String(n)} />
      </Section>
      <Section title="Fees collected by month" actions={<SampleData />}>
        <Bars rows={collections} format={formatINR} />
      </Section>
      <Section title="Exports" description="Downloads open as spreadsheets (CSV).">
        <ul className="grid gap-2 text-sm">
          {["Student list with guardians", "Attendance by student, last 8 weeks", "Invoices and payments, this financial year", "Grading results"].map((label) => (
            <li key={label} className="flex items-center justify-between gap-3 rounded-md border border-washi bg-field px-3 py-2.5">
              <span className="font-semibold">{label}</span>
              <span className="text-warm">Available in the live system</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Reports" sub="Students, attendance and fees across the school." />
      <Suspense fallback={<PageSkeleton tiles={0} rows={10} />}>
        <Reports />
      </Suspense>
    </>
  );
}
