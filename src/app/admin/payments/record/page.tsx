import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section, SummaryRows } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { getAdminScope, listLedgers } from "@/lib/data/school";
import { monthLabel } from "@/lib/dates";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Record offline payment" };

async function RecordPayment({ searchParams }: { searchParams: PageProps<"/admin/payments/record">["searchParams"] }) {
  const query = await searchParams;
  const [{ today }, ledgers] = await Promise.all([getAdminScope(), listLedgers()]);
  const number = typeof query.invoice === "string" ? query.invoice : undefined;
  const ledger = number ? ledgers.find((l) => l.unpaid.some((i) => i.number === number)) : undefined;
  const open = ledgers.filter((l) => l.unpaid.length).sort((a, b) => a.student.name.localeCompare(b.student.name));

  return (
    <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <Section title="Payment">
        <DemoForm
          submitLabel="Record payment"
          secondary={{ href: "/admin/collections", label: "Cancel" }}
          fields={[
            {
              kind: "search",
              name: "student",
              label: "Student name",
              required: true,
              span: 2,
              defaultValue: ledger?.student.id,
              placeholder: "Search by name, ID, centre or batch",
              emptyHint: "Only students with unpaid invoices are listed.",
              invalidText: "Choose a student from the list.",
              options: open.map((l) => ({
                value: l.student.id,
                label: l.student.name,
                detail: [l.student.code, [l.student.centre, l.student.batch].filter(Boolean).join(", "), `${formatINR(l.outstanding)} open`]
                  .filter(Boolean)
                  // A no-break space keeps each dot at the end of a line, not the start of the next.
                  .join("\u00a0· "),
              })),
            },
            { kind: "number", name: "amount", label: "Amount received", required: true, prefix: "₹", inputMode: "numeric", defaultValue: ledger ? String(ledger.outstanding) : undefined },
            { kind: "date", name: "received", label: "Received on", required: true, defaultValue: today },
            {
              kind: "radio",
              name: "method",
              label: "Method",
              required: true,
              defaultValue: "cash",
              options: [
                { value: "cash", label: "Cash" },
                { value: "upi", label: "UPI" },
              ],
            },
            { kind: "text", name: "reference", label: "UPI or bank reference ID", hint: "Needed for UPI payments." },
            { kind: "textarea", name: "note", label: "Note", rows: 2 },
          ]}
          success={{
            title: "Payment recorded",
            body: "Sample data: nothing was stored. In the live system the invoice is marked paid, a receipt is issued and the family gets an SMS.",
            links: [{ href: "/admin/collections", label: "Back to collections" }],
          }}
        />
      </Section>
      {ledger ? (
        <Section title={ledger.student.name}>
          <SummaryRows
            rows={ledger.unpaid.map((i) => ({ label: `${monthLabel(i.period)}${i.penalty ? " + late fee" : ""}`, value: formatINR(i.total) }))}
            total={{ label: "Outstanding", value: formatINR(ledger.outstanding) }}
          />
          {ledger.frozen ? <p className="mt-3 text-sm text-vermilion">Paying in full unfreezes online payment.</p> : null}
        </Section>
      ) : (
        <Section title="Before you record">
          <ul className="grid list-disc gap-2 pl-5 text-warm">
            <li>Only record money the school has actually received.</li>
            <li>Payments are applied to the oldest open invoice first.</li>
            <li>Records can’t be deleted. Use a reversal to correct a mistake.</li>
          </ul>
        </Section>
      )}
    </div>
  );
}

export default function RecordPaymentPage({ searchParams }: PageProps<"/admin/payments/record">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Record offline payment" back={{ href: "/admin/collections", label: "Collections" }} sample />
      <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
        <RecordPayment searchParams={searchParams} />
      </Suspense>
    </>
  );
}
