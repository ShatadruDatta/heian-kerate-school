import type { Metadata } from "next";
import { Suspense } from "react";
import { Facts, PageSkeleton, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { getSchoolStudent, listSchoolBatches } from "@/lib/data/school";
import { dateLabel } from "@/lib/dates";
import { summarizeSchedule } from "@/lib/format";

export const metadata: Metadata = { title: "Transfer enrolment" };

async function Transfer({ params }: { params: PageProps<"/admin/students/[id]/transfer">["params"] }) {
  const { id } = await params;
  const [{ student: s, active, today }, { batches }] = await Promise.all([getSchoolStudent(id), listSchoolBatches()]);
  const back = { href: `/admin/students/${s.id}`, label: s.full_name };
  const options = batches
    .filter((b) => b.status === "active" && b.id !== active?.batch?.id)
    .map((b) => ({ value: b.id, label: `${b.centre.name} · ${b.name} · ${summarizeSchedule(b.slots)}` }));

  return (
    <>
      <PageHead eyebrow="Super Admin" title="Transfer enrolment" sub={`${s.full_name} · ${s.student_code}`} back={back} sample />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        <Section title="Now">
          <Facts
            columns={1}
            items={[
              { label: "Centre", value: active?.centre?.name ?? "—" },
              { label: "Batch", value: active?.batch?.name ?? "—" },
              { label: "Since", value: active ? dateLabel(active.start_date) : "—" },
            ]}
          />
          <p className="mt-4 text-sm text-warm">
            The student ID stays the same. Attendance and fees before the transfer date stay with the old batch.
          </p>
        </Section>
        <Section title="Move to">
          <DemoForm
            columns={1}
            submitLabel="Transfer student"
            secondary={back}
            fields={[
              { kind: "select", name: "batch", label: "New centre and batch", required: true, options },
              { kind: "date", name: "from", label: "From", required: true, defaultValue: today, hint: "The first class in the new batch." },
              { kind: "select", name: "reason", label: "Reason", required: true, options: ["Moved house", "Class time suits better", "Moved up a level", "Other"] },
              { kind: "checkbox", name: "notify", label: "Tell the family and both Centre Managers by SMS", defaultChecked: true },
            ]}
            success={{
              title: "Transfer saved",
              body: "Sample record: nothing was stored. In the live system the old enrolment ends the day before and the new one starts on the chosen date.",
              links: [back],
            }}
          />
        </Section>
      </div>
    </>
  );
}

export default function TransferPage({ params }: PageProps<"/admin/students/[id]/transfer">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
      <Transfer params={params} />
    </Suspense>
  );
}
