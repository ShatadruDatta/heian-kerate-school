import type { Metadata } from "next";
import { Facts, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { PENALTY_SLABS } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Billing and penalties" };

// The client removed the 1st (invoice issued) and 16th (overdue notice) messages on 23 Dec 2026.
const REMINDERS = [
  { day: "10th", what: "Fee reminder", channel: "Email & WhatsApp" },
  { day: "14th", what: "Final reminder", channel: "Email & WhatsApp" },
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
              { label: "Invoices issued", value: "1st of the month, 00:00 hrs" },
              { label: "Due date", value: "15th of the month, 23:59 hrs" },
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
    </>
  );
}
