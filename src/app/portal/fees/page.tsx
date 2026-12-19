import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink, TextLink } from "@/components/dojo/actions";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getFamily, requireActiveStudent, studentRef } from "@/lib/data/portal";
import { dayLabel, monthLabel } from "@/lib/dates";
import { ledgerFor, PENALTY_SLABS, statusLabel, statusTone } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Fees and payments" };

async function Fees() {
  const { student, today } = await requireActiveStudent();
  const { students } = await getFamily();
  const ledger = ledgerFor(studentRef(student), today);
  const siblings = students
    .filter((s) => s.id !== student.id && s.status === "active")
    .map((s) => ({ student: s, ledger: ledgerFor(studentRef(s), today) }));
  const open = ledger.unpaid;

  return (
    <>
      <PageHead
        eyebrow="Student portal"
        title="Fees and payments"
        sub={`${student.name} · ${student.enrolment?.batch.name ?? "No batch"} · ${formatINR(ledger.monthlyFee)} a month`}
        sample
      />

      {ledger.frozen ? (
        <Alert variant="destructive" className="mb-5">
          <AlertDescription>
            Three months are unpaid, so online payment is paused. Please pay at the office or your centre.{" "}
            <TextLink href="/portal/fees/overdue">See what’s owed</TextLink>
          </AlertDescription>
        </Alert>
      ) : ledger.missedMonths > 0 ? (
        <Alert variant="warning" className="mb-5">
          <AlertDescription>
            {ledger.missedMonths === 1 ? "One month is" : `${ledger.missedMonths} months are`} overdue, so a late fee of{" "}
            {formatINR(ledger.penalty)} applies. Pay before the next due date to stop it rising.
          </AlertDescription>
        </Alert>
      ) : null}

      <StatGrid>
        <Stat
          label="To pay now"
          value={ledger.outstanding ? formatINR(ledger.outstanding) : "Nothing"}
          tone={ledger.outstanding === 0 ? "good" : ledger.missedMonths ? "bad" : "warn"}
          note={open.length ? `${open.length} open ${open.length === 1 ? "invoice" : "invoices"}` : "All invoices paid"}
        />
        <Stat label="Monthly training fee" value={formatINR(ledger.monthlyFee)} note={`Due by the 15th · ${student.enrolment?.batch.name ?? "—"}`} />
        <Stat
          label="Late fee"
          value={formatINR(ledger.penalty)}
          tone={ledger.penalty ? "bad" : undefined}
          note={ledger.missedMonths ? `${ledger.missedMonths} missed ${ledger.missedMonths === 1 ? "month" : "months"}` : "None this month"}
        />
        <Stat
          label="Online payment"
          value={ledger.frozen ? "Paused" : "Open"}
          tone={ledger.frozen ? "bad" : "good"}
          note={ledger.frozen ? "Pay at the office" : "UPI, card or net banking"}
        />
      </StatGrid>

      <div className="mt-4 flex flex-wrap gap-2.5">
        {ledger.outstanding > 0 && !ledger.frozen ? (
          <ButtonLink href="/portal/fees/checkout">Pay {formatINR(ledger.outstanding)}</ButtonLink>
        ) : null}
        {ledger.missedMonths > 0 ? (
          <ButtonLink href="/portal/fees/overdue" variant="outline">
            Overdue details
          </ButtonLink>
        ) : null}
        <ButtonLink href="/portal/payments" variant="outline">
          Payment history
        </ButtonLink>
      </div>

      <Section title="Invoices" description="A new invoice is issued on the 1st of each month." className="mt-5" flush>
        <DataTable
          rows={ledger.invoices}
          rowKey={(row) => row.number}
          columns={[
            { header: "Month", cell: (row) => monthLabel(row.period) },
            { header: "Invoice", cell: (row) => <span className="tabular-nums">{row.number}</span>, hide: "md" },
            { header: "Training", cell: (row) => formatINR(row.trainingFee), align: "right", hide: "sm" },
            { header: "Late fee", cell: (row) => (row.penalty ? formatINR(row.penalty) : "—"), align: "right", hide: "sm" },
            { header: "Total", cell: (row) => <strong>{formatINR(row.total)}</strong>, align: "right" },
            { header: "Due", cell: (row) => dayLabel(row.dueOn), hide: "lg" },
            { header: "Status", cell: (row) => <Pill tone={statusTone(row.status)}>{statusLabel(row.status)}</Pill> },
            {
              header: <span className="sr-only">Receipt</span>,
              cell: (row) =>
                row.receipt ? (
                  <Link href={`/portal/payments/${row.receipt}`} className="font-semibold text-vermilion hover:underline">
                    Receipt
                  </Link>
                ) : null,
              hide: "sm",
            },
          ]}
        />
      </Section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Section title="Late fees" description="Late fees replace each other. They don’t add up month on month." flush>
          <DataTable
            rows={[...PENALTY_SLABS]}
            rowKey={(row) => String(row.missed)}
            columns={[
              {
                header: "Situation",
                cell: (row) => (
                  <span className={cn(row.missed === Math.min(ledger.missedMonths, 3) && "font-bold text-vermilion")}>
                    {row.label}
                    {row.missed === Math.min(ledger.missedMonths, 3) ? " (now)" : ""}
                  </span>
                ),
              },
              { header: "Late fee", cell: (row) => formatINR(row.penalty), align: "right" },
              { header: "Online payment", cell: (row) => row.online, hide: "sm" },
            ]}
          />
        </Section>
        {siblings.length ? (
          <Section title="Other children">
            <ul className="divide-y divide-washi">
              {siblings.map(({ student: s, ledger: l }) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                  <div>
                    <p className="font-bold">{s.name}</p>
                    <p className="text-sm text-warm">{s.enrolment?.batch.name ?? "No batch"}</p>
                  </div>
                  <Pill tone={l.outstanding === 0 ? "good" : l.missedMonths ? "bad" : "warn"}>
                    {l.outstanding === 0 ? "Paid" : `${formatINR(l.outstanding)} to pay`}
                  </Pill>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-warm">
              To pay for another child, <TextLink href="/portal/choose-student">switch child</TextLink> first.
            </p>
          </Section>
        ) : (
          <Section title="Paying at the centre">
            <p className="text-warm">
              You can pay cash or UPI to your Centre Manager. The receipt appears here once the office confirms the payment,
              usually within one working day.
            </p>
          </Section>
        )}
      </div>
    </>
  );
}

export default function FeesPage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={4} />}>
      <Fees />
    </Suspense>
  );
}
