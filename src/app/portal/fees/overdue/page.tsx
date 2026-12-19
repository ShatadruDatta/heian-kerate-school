import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { EmptyState, Facts, PageSkeleton, Section, SummaryRows } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { requireActiveStudent, studentRef } from "@/lib/data/portal";
import { daysBetween, dayLabel, monthLabel } from "@/lib/dates";
import { ledgerFor } from "@/lib/demo/finance";
import { formatINR, formatPhone } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = { title: "Overdue fees" };

async function Overdue() {
  const { student, today } = await requireActiveStudent();
  const ledger = ledgerFor(studentRef(student), today);
  const back = { href: "/portal/fees", label: "Fees and payments" };
  const overdue = ledger.unpaid.filter((invoice) => invoice.status !== "due");

  if (!overdue.length) {
    return (
      <>
        <PageHead eyebrow="Student portal" title="Overdue fees" back={back} />
        <Section>
          <EmptyState title="Nothing overdue">{student.name}’s account is up to date.</EmptyState>
        </Section>
      </>
    );
  }

  const oldest = overdue[overdue.length - 1];

  return (
    <>
      <PageHead eyebrow="Student portal" title="Overdue fees" sub={`${student.name} · ${student.code}`} back={back} sample />
      <Alert variant={ledger.frozen ? "destructive" : "warning"} className="mb-5">
        <AlertDescription>
          {ledger.frozen
            ? "Three months are unpaid. Online payment is paused until the account is settled at the office or your centre. Training continues while you arrange payment."
            : `The oldest unpaid month is ${monthLabel(oldest.period)}, ${daysBetween(oldest.dueOn, today)} days past its due date.`}
        </AlertDescription>
      </Alert>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="What’s owed">
          <SummaryRows
            rows={ledger.unpaid.flatMap((invoice) => [
              { label: `${monthLabel(invoice.period)} (due ${dayLabel(invoice.dueOn)})`, value: formatINR(invoice.trainingFee) },
              ...(invoice.penalty ? [{ label: `Late fee: ${ledger.missedMonths} missed ${ledger.missedMonths === 1 ? "month" : "months"}`, value: formatINR(invoice.penalty) }] : []),
            ])}
            total={{ label: "Total to settle", value: formatINR(ledger.outstanding) }}
          />
          {!ledger.frozen ? (
            <ButtonLink href="/portal/fees/checkout" className="mt-4">
              Pay {formatINR(ledger.outstanding)}
            </ButtonLink>
          ) : null}
        </Section>
        <Section title={ledger.frozen ? "How to pay" : "Pay in person"}>
          <Facts
            columns={1}
            items={[
              { label: "School office", value: `${formatPhone(SCHOOL.phone)} · ${SCHOOL.officeHours}` },
              { label: "Office email", value: SCHOOL.email },
              {
                label: "Your centre",
                value: student.enrolment
                  ? `${student.enrolment.centre.name} · ${formatPhone(student.enrolment.centre.phone)}`
                  : "—",
              },
              { label: "Accepted at the centre", value: "Cash or UPI to the school account. Ask for a receipt number." },
            ]}
          />
        </Section>
      </div>
    </>
  );
}

export default function OverduePage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={4} />}>
      <Overdue />
    </Suspense>
  );
}
