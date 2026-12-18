import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { Facts, PageSkeleton, Section, SummaryRows } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { listLedgers } from "@/lib/data/school";
import { dateLabel, monthLabel } from "@/lib/dates";
import { statusLabel, statusTone } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Invoice" };

async function Invoice({ params }: { params: PageProps<"/admin/invoices/[number]">["params"] }) {
  const { number } = await params;
  const ledgers = await listLedgers();
  const ledger = ledgers.find((l) => l.invoices.some((i) => i.number === number));
  const invoice = ledger?.invoices.find((i) => i.number === number);
  if (!ledger || !invoice) notFound();
  const open = invoice.status !== "paid";

  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title={`Invoice ${invoice.number}`}
        sub={`${ledger.student.name} · ${monthLabel(invoice.period)}`}
        back={{ href: "/admin/invoices", label: "Invoices" }}
        sample
        actions={
          <>
            {open ? <ButtonLink href={`/admin/payments/record?invoice=${invoice.number}`}>Record payment</ButtonLink> : null}
            <ButtonLink href={`/admin/adjustments/new?invoice=${invoice.number}`} variant="outline">
              Adjust
            </ButtonLink>
            {!open ? (
              <ButtonLink href={`/admin/refunds/new?receipt=${invoice.receipt}`} variant="outline">
                Refund or reverse
              </ButtonLink>
            ) : null}
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Invoice" actions={<Pill tone={statusTone(invoice.status)}>{statusLabel(invoice.status)}</Pill>}>
          <SummaryRows
            rows={[
              { label: `Training fee, ${monthLabel(invoice.period)}`, value: formatINR(invoice.trainingFee) },
              { label: "Late fee", value: invoice.penalty ? formatINR(invoice.penalty) : "—" },
            ]}
            total={{ label: open ? "To pay" : "Paid", value: formatINR(invoice.total) }}
          />
          <Facts
            className="mt-4"
            items={[
              { label: "Issued", value: dateLabel(invoice.issuedOn) },
              { label: "Due", value: dateLabel(invoice.dueOn) },
              { label: "Paid on", value: invoice.paidOn ? dateLabel(invoice.paidOn) : "—" },
              { label: "Method", value: invoice.channel ?? "—" },
              { label: "Receipt", value: invoice.receipt ?? "—" },
            ]}
          />
        </Section>
        <Section title="Student account">
          <Facts
            columns={1}
            items={[
              { label: "Student", value: <Link href={`/admin/students/${ledger.student.id}`} className="font-bold text-vermilion hover:underline">{ledger.student.name} ({ledger.student.code})</Link> },
              { label: "Centre and batch", value: `${ledger.student.centre} · ${ledger.student.batch}` },
              { label: "Open invoices", value: String(ledger.unpaid.length) },
              { label: "Outstanding", value: formatINR(ledger.outstanding) },
              { label: "Online payment", value: ledger.frozen ? "Frozen after 3 missed months" : "Enabled" },
            ]}
          />
        </Section>
      </div>
    </>
  );
}

export default function InvoicePage({ params }: PageProps<"/admin/invoices/[number]">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
      <Invoice params={params} />
    </Suspense>
  );
}
