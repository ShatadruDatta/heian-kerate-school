import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { getAdminScope, listLedgers } from "@/lib/data/school";
import { addDays, dateLabel } from "@/lib/dates";
import { isOnline, paymentsFor } from "@/lib/demo/finance";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Reconciliation" };

async function Reconciliation() {
  const [{ today }, ledgers] = await Promise.all([getAdminScope(), listLedgers()]);
  const online = paymentsFor(ledgers).filter((p) => isOnline(p.channel) && p.paidOn && p.paidOn >= addDays(today, -30));
  const byDay = Array.from(
    online.reduce((m, p) => m.set(p.paidOn!, [...(m.get(p.paidOn!) ?? []), p]), new Map<string, typeof online>()).entries(),
  )
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([day, list], i) => {
      const gross = list.reduce((n, p) => n + p.total, 0);
      const fee = Math.round(gross * 0.02);
      const gst = Math.round(fee * 0.18);
      const settles = addDays(day, 2);
      return {
        day,
        count: list.length,
        gross,
        fee: fee + gst,
        net: gross - fee - gst,
        settlement: settles <= today ? `setl_${day.replace(/-/g, "")}${String(i).padStart(2, "0")}` : null,
        settles,
      };
    });
  const pending = byDay.filter((d) => !d.settlement);
  const mismatches = [
    { id: "pay_Q8d2Lk1", amount: 800, note: "Captured by Razorpay, no matching invoice (paid twice?)", seen: addDays(today, -3) },
    { id: "pay_Q7xYt90", amount: 810, note: "Amount differs from invoice by ₹10 (late fee added after checkout)", seen: addDays(today, -6) },
  ];

  return (
    <>
      <StatGrid>
        <Stat label="Online payments, 30 days" value={formatINR(byDay.reduce((n, d) => n + d.gross, 0))} note={`${online.length} payments`} />
        <Stat label="Razorpay fees and GST" value={formatINR(byDay.reduce((n, d) => n + d.fee, 0))} note="2% + 18% GST" />
        <Stat label="Awaiting settlement" value={formatINR(pending.reduce((n, d) => n + d.net, 0))} note={`${pending.length} days`} />
        <Stat label="To investigate" value={String(mismatches.length)} tone="warn" note="Unmatched payments" />
      </StatGrid>
      <Section title="To investigate" className="mt-5" flush>
        <DataTable
          rows={mismatches}
          rowKey={(m) => m.id}
          columns={[
            { header: "Razorpay payment", cell: (m) => m.id },
            { header: "Seen", cell: (m) => dateLabel(m.seen), hide: "sm" },
            { header: "Issue", cell: (m) => m.note },
            { header: "Amount", cell: (m) => formatINR(m.amount), align: "right" },
          ]}
        />
      </Section>
      <Section title="Settlements by day" className="mt-5" flush>
        <DataTable
          rows={byDay}
          rowKey={(d) => d.day}
          columns={[
            { header: "Payments on", cell: (d) => dateLabel(d.day) },
            { header: "Count", cell: (d) => d.count, align: "right", hide: "sm" },
            { header: "Gross", cell: (d) => formatINR(d.gross), align: "right", hide: "md" },
            { header: "Fees", cell: (d) => formatINR(d.fee), align: "right", hide: "lg" },
            { header: "Net", cell: (d) => formatINR(d.net), align: "right" },
            { header: "Settlement", cell: (d) => (d.settlement ? <Pill tone="good">{d.settlement}</Pill> : <Pill tone="warn">Due {dateLabel(d.settles)}</Pill>) },
          ]}
        />
      </Section>
    </>
  );
}

export default function ReconciliationPage() {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Reconciliation" sub="Matches Razorpay settlements against invoices. Bank settlement takes two working days." sample />
      <Suspense fallback={<PageSkeleton tiles={4} rows={8} />}>
        <Reconciliation />
      </Suspense>
    </>
  );
}
