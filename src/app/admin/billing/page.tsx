import type { Metadata } from "next";
import { ButtonLink } from "@/components/dojo/actions";
import { Facts, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { dateLabel, shortMonthLabel } from "@/lib/dates";
import { ADJUSTMENTS, PENALTY_SLABS, REFUNDS } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Billing and penalties" };

const REMINDERS = [
  { day: "1st", what: "Invoice issued", channel: "Email and portal" },
  { day: "10th", what: "Fee reminder", channel: "Email" },
  { day: "14th", what: "Final reminder", channel: "WhatsApp" },
  { day: "16th", what: "Overdue notice, late fee added", channel: "SMS" },
];

export default function BillingPage() {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Billing and penalties" sub="How invoices, reminders and late fees run each month." sample />
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Late fees" description="Each slab replaces the one before. They never add up." flush>
          <DataTable
            rows={[...PENALTY_SLABS]}
            rowKey={(r) => String(r.missed)}
            columns={[
              { header: "Situation", cell: (r) => r.label },
              { header: "Late fee", cell: (r) => formatINR(r.penalty), align: "right" },
              { header: "Online payment", cell: (r) => r.online, hide: "sm" },
            ]}
          />
        </Section>
        <Section title="Monthly cycle">
          <Facts
            items={[
              { label: "Invoices issued", value: "1st of the month, 07:00" },
              { label: "Due date", value: "15th of the month" },
              { label: "Late fee applied", value: "16th, on the newest open invoice" },
              { label: "Account frozen", value: "After 3 missed months" },
            ]}
          />
          <ul className="mt-4 divide-y divide-washi border-t border-washi">
            {REMINDERS.map((r) => (
              <li key={r.day} className="flex items-center justify-between gap-3 py-2.5">
                <span>
                  <span className="font-bold">{r.day}</span> · {r.what}
                </span>
                <Pill tone="neutral">{r.channel}</Pill>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Section title="Adjustments" className="mt-5" flush actions={<ButtonLink href="/admin/adjustments/new" size="sm">New adjustment</ButtonLink>}>
        <DataTable
          rows={ADJUSTMENTS}
          rowKey={(a) => a.id}
          columns={[
            { header: "ID", cell: (a) => a.id },
            { header: "Student", cell: (a) => a.student },
            { header: "Type", cell: (a) => a.kind, hide: "sm" },
            { header: "Month", cell: (a) => shortMonthLabel(a.period), hide: "md" },
            { header: "Reason", cell: (a) => a.reason, hide: "lg" },
            { header: "Amount", cell: (a) => (a.amount < 0 ? `−${formatINR(-a.amount)}` : formatINR(a.amount)), align: "right" },
          ]}
        />
      </Section>

      <Section title="Refunds and reversals" className="mt-5" flush actions={<ButtonLink href="/admin/refunds/new" size="sm" variant="outline">New refund</ButtonLink>}>
        <DataTable
          rows={REFUNDS}
          rowKey={(r) => r.id}
          columns={[
            { header: "ID", cell: (r) => r.id },
            { header: "Student", cell: (r) => r.student },
            { header: "Receipt", cell: (r) => r.receipt, hide: "md" },
            { header: "Requested", cell: (r) => dateLabel(r.requestedOn), hide: "lg" },
            { header: "Amount", cell: (r) => formatINR(r.amount), align: "right" },
            { header: "Status", cell: (r) => <Pill tone={r.status === "Refunded" ? "good" : "warn"}>{r.status}</Pill> },
          ]}
        />
      </Section>
    </>
  );
}
