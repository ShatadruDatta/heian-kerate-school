import type { Metadata } from "next";
import Form from "next/form";
import { Suspense } from "react";
import { ExportMenu } from "@/components/admin/export-menu";
import { TextLink } from "@/components/dojo/actions";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { SampleData } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { Button } from "@/components/ui/button";
import { dateLabel } from "@/lib/dates";
import { formatINR, percent } from "@/lib/format";
import { buildReports } from "@/lib/reports/data";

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

const dateInput = "h-10 rounded-md border border-washi bg-field px-3 text-sm font-semibold text-ink hover:border-ink";

async function Reports({ searchParams }: { searchParams: PageProps<"/admin/reports">["searchParams"] }) {
  const query = await searchParams;
  const reports = await buildReports({ from: query.from, to: query.to });
  const { attendanceFrom: from, attendanceTo: to, attendanceCustom: custom, today } = reports;
  const collections = reports.collections.map((m) => ({ label: m.label, value: m.collected, note: `${percent(m.paid, m.issued)} paid` }));
  const admissions = reports.admissions.map((m) => ({ label: m.label, value: m.students }));

  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Reports"
        sub="Students, attendance and fees across the school."
        // Exports carry the chosen dates, so the file matches the screen.
        actions={<ExportMenu href="/admin/reports/export" what="All three reports" params={custom ? { from, to } : {}} />}
      />
      <div className="grid gap-5 xl:grid-cols-2">
        <Section
          title="Attendance by centre and batch"
          description={
            custom
              ? `${dateLabel(from)} to ${dateLabel(to)}, from saved registers. Student numbers are today’s.`
              : `Last eight weeks (${dateLabel(from)} to ${dateLabel(to)}), from saved registers.`
          }
          flush
        >
          {/* The dates change this report only. Keyed so the inputs show the dates in use after a
              reset or a swapped range, rather than what was last typed. */}
          <Form key={`${from}|${to}`} action="/admin/reports" scroll={false} className="flex flex-wrap items-end gap-2 px-4 pb-4 sm:px-[22px]">
            <label className="grid gap-1 text-xs font-semibold text-warm">
              From
              <input type="date" name="from" defaultValue={from} max={today} required className={dateInput} />
            </label>
            <label className="grid gap-1 text-xs font-semibold text-warm">
              To
              <input type="date" name="to" defaultValue={to} max={today} required className={dateInput} />
            </label>
            <Button type="submit" variant="outline" className="h-10">
              Show
            </Button>
            {custom ? (
              <TextLink href="/admin/reports" scroll={false} className="self-center px-1 text-sm">
                Back to last eight weeks
              </TextLink>
            ) : null}
          </Form>
          <DataTable
            rows={reports.attendance}
            rowKey={(r) => `${r.centre}|${r.batch ?? ""}`}
            rowClassName={(r) => (r.kind === "centre" ? "bg-paper/60 font-semibold" : undefined)}
            columns={[
              {
                header: "Centre and batch",
                cell: (r) =>
                  r.kind === "centre" ? (
                    r.centre
                  ) : (
                    // Batches sit under their centre, indented on a guide line.
                    <span className="ml-1.5 block border-l-2 border-washi pl-3 font-normal">
                      <span className="sr-only">{r.centre}, </span>
                      {r.batch}
                      {r.inactive ? <span className="text-warm"> (inactive)</span> : null}
                    </span>
                  ),
              },
              { header: "Students", cell: (r) => r.students, align: "right" },
              { header: "Registers", cell: (r) => r.registers, align: "right", hide: "sm" },
              { header: "Attendance", cell: (r) => percent(r.present, r.marked), align: "right" },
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
    </>
  );
}

export default function ReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={10} />}>
      <Reports searchParams={searchParams} />
    </Suspense>
  );
}
