import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Facts, PageSkeleton, SummaryRows } from "@/components/dojo/blocks";
import { LogoMark } from "@/components/dojo/logo";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { PrintButton } from "@/components/dojo/print-button";
import { getFamily, studentRef } from "@/lib/data/portal";
import { dateLabel, monthLabel } from "@/lib/dates";
import { invoiceNumber, ledgerFor, paymentsFor } from "@/lib/demo/finance";
import { formatINR, formatPhone } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = { title: "Receipt" };

async function Receipt({ params }: { params: PageProps<"/portal/payments/[receipt]">["params"] }) {
  const { receipt } = await params;
  const { students, today, displayName } = await getFamily();
  const payment = paymentsFor(students.map((s) => ledgerFor(studentRef(s), today))).find((p) => p.receipt === receipt);
  if (!payment) notFound();
  const student = students.find((s) => s.id === payment.student.id)!;

  return (
    <>
      <PageHead
        eyebrow="Student portal"
        title="Receipt"
        back={{ href: "/portal/payments", label: "Payment history" }}
        actions={<PrintButton />}
        className="print:hidden"
      />
      <article className="relative max-w-3xl rounded-xl border border-washi bg-ivory p-5 sm:p-8 print:border-0 print:p-0">
        <span aria-hidden className="absolute -top-px left-5 h-[3px] w-14 bg-vermilion sm:left-8" />
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-washi pb-5">
          <div className="flex items-center gap-3">
            <LogoMark className="text-ink" />
            <div className="leading-tight">
              <p className="type-display text-xl">{SCHOOL.name}</p>
              <p className="text-sm text-warm">{SCHOOL.address}</p>
              <p className="text-sm text-warm">
                {formatPhone(SCHOOL.phone)} · {SCHOOL.email}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="type-eyebrow text-warm">Payment receipt</p>
            <p className="type-display text-2xl tabular-nums">{payment.receipt}</p>
            <Pill tone="good" className="mt-1">
              Paid
            </Pill>
          </div>
        </header>
        <Facts
          className="py-5"
          items={[
            { label: "Received from", value: displayName },
            { label: "Student", value: `${payment.student.name} · ${payment.student.code}` },
            { label: "Centre and batch", value: `${student.enrolment?.centre.name ?? payment.student.centre ?? "—"} · ${payment.student.batch ?? "—"}` },
            { label: "Invoice", value: invoiceNumber(payment.period, payment.student.code) },
            { label: "Paid on", value: payment.paidOn ? dateLabel(payment.paidOn) : "—" },
            { label: "Method", value: payment.channel ?? "—" },
          ]}
        />
        <SummaryRows
          rows={[
            { label: `Training fee: ${monthLabel(payment.period)}`, value: formatINR(payment.trainingFee) },
            ...(payment.penalty ? [{ label: "Late fee", value: formatINR(payment.penalty) }] : []),
          ]}
          total={{ label: "Amount received", value: formatINR(payment.total) }}
        />
        <p className="mt-5 text-sm text-warm">
          Computer-generated receipt; no signature needed. Sample receipt from the demonstration dataset.
        </p>
      </article>
    </>
  );
}

export default function ReceiptPage({ params }: PageProps<"/portal/payments/[receipt]">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
      <Receipt params={params} />
    </Suspense>
  );
}
