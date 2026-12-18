import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { Facts, PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill, SampleData } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { getSchoolStudent } from "@/lib/data/school";
import { ageOn, dateLabel, dayLabel, shortMonthLabel } from "@/lib/dates";
import { beltFor } from "@/lib/demo/belts";
import { ledgerFor, statusLabel, statusTone } from "@/lib/demo/finance";
import { formatINR, formatPhone, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Student record" };

async function StudentRecord({ params }: { params: PageProps<"/admin/students/[id]">["params"] }) {
  const { id } = await params;
  const { student: s, enrolments, active, attendance, ref, today } = await getSchoolStudent(id);
  const med = s.student_medical_info;
  const ledger = ledgerFor(ref, today);
  const belt = beltFor(ref);
  const present = attendance.filter((a) => a.status === "present").length;

  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title={s.full_name}
        sub={`${s.student_code ?? "ID pending"} · ${active ? `${active.centre?.name} · ${active.batch?.name}` : "Not enrolled"}`}
        back={{ href: "/admin/students", label: "Students" }}
        actions={
          <>
            <ButtonLink href={`/admin/students/${s.id}/edit`} variant="outline">
              Edit details
            </ButtonLink>
            {active ? (
              <ButtonLink href={`/admin/students/${s.id}/transfer`} variant="outline">
                Transfer
              </ButtonLink>
            ) : null}
          </>
        }
      />
      <StatGrid>
        <Stat label="Status" value={s.status === "inactive" ? "Left" : s.status[0].toUpperCase() + s.status.slice(1)} tone={s.status === "active" ? "good" : undefined} note={s.admitted_on ? `Admitted ${dateLabel(s.admitted_on)}` : "—"} />
        <Stat label="Attendance, 8 weeks" value={percent(present, attendance.length)} note={`${present} of ${attendance.length} classes`} />
        <Stat label="Belt" value={belt.name} note={`${belt.kyu} · sample`} />
        <Stat
          label="Fees outstanding"
          value={ledger.outstanding ? formatINR(ledger.outstanding) : "Nil"}
          tone={ledger.frozen ? "bad" : ledger.outstanding ? "warn" : "good"}
          note={ledger.frozen ? "Account frozen · sample" : "Sample"}
        />
      </StatGrid>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Section title="Details">
          <Facts
            items={[
              { label: "Date of birth", value: `${dateLabel(s.date_of_birth)} (age ${ageOn(s.date_of_birth, today)})` },
              { label: "Gender", value: s.gender ? s.gender[0].toUpperCase() + s.gender.slice(1) : "—" },
              { label: "Blood group", value: s.blood_group === "unknown" ? "Not known" : (s.blood_group ?? "—") },
              { label: "Address", value: [s.address_line, s.city, s.pincode].filter(Boolean).join(", ") || "—" },
              { label: "Earlier training", value: s.prior_experience ?? "None" },
            ]}
          />
        </Section>
        <Section title="Guardians and emergency">
          <ul className="divide-y divide-washi">
            {s.student_guardians.map((g) =>
              g.guardian ? (
                <li key={g.guardian.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0">
                  <div>
                    <p className="font-bold">
                      {g.guardian.full_name} <span className="font-normal text-warm">({g.relationship})</span>
                    </p>
                    <p className="text-sm text-warm">
                      {formatPhone(g.guardian.phone)}
                      {g.guardian.email ? ` · ${g.guardian.email}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    {g.is_primary ? <Pill tone="ink">Primary</Pill> : null}
                    <Pill tone={g.guardian.user_id ? "good" : "neutral"}>{g.guardian.user_id ? "Portal active" : "Not signed in yet"}</Pill>
                  </div>
                </li>
              ) : null,
            )}
          </ul>
          <Facts
            columns={1}
            className="mt-4 border-t border-washi pt-4"
            items={[
              { label: "Medical", value: [med?.conditions, med?.allergies ? `Allergy: ${med.allergies}` : null].filter(Boolean).join(" · ") || "None declared" },
              {
                label: "Emergency contact",
                value: med ? `${med.emergency_contact_name}${med.emergency_contact_relationship ? ` (${med.emergency_contact_relationship})` : ""} · ${formatPhone(med.emergency_contact_phone)}` : "—",
              },
            ]}
          />
        </Section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Section title="Enrolment history" flush>
          <DataTable
            rows={enrolments}
            rowKey={(e) => e.id}
            columns={[
              { header: "Centre and batch", cell: (e) => `${e.centre?.name ?? "—"} · ${e.batch?.name ?? "—"}` },
              { header: "From", cell: (e) => dateLabel(e.start_date) },
              { header: "To", cell: (e) => (e.end_date ? dateLabel(e.end_date) : "—"), hide: "sm" },
              { header: "Status", cell: (e) => <Pill tone={e.status === "active" ? "good" : "neutral"}>{e.status === "active" ? "Current" : (e.end_reason ?? "Ended")}</Pill> },
            ]}
          />
        </Section>
        <Section title="Recent attendance" flush>
          <DataTable
            rows={attendance.slice(0, 8)}
            rowKey={(a) => `${a.date}-${a.start}`}
            empty={<p className="pb-3 text-warm">No registers in the last eight weeks.</p>}
            columns={[
              { header: "Class", cell: (a) => `${dayLabel(a.date)} · ${a.start.slice(0, 5)}` },
              { header: "Batch", cell: (a) => a.batch, hide: "sm" },
              { header: "Status", cell: (a) => <Pill tone={a.status === "present" ? "good" : "bad"}>{a.status === "present" ? "Present" : "Absent"}</Pill> },
            ]}
          />
        </Section>
      </div>

      <Section title="Invoices" actions={<SampleData />} className="mt-5" flush>
        <DataTable
          rows={ledger.invoices}
          rowKey={(i) => i.number}
          columns={[
            { header: "Invoice", cell: (i) => i.number },
            { header: "Month", cell: (i) => shortMonthLabel(i.period), hide: "sm" },
            { header: "Total", cell: (i) => formatINR(i.total), align: "right" },
            { header: "Paid", cell: (i) => (i.paidOn ? `${dateLabel(i.paidOn)} · ${i.channel}` : "—"), hide: "md" },
            { header: "Status", cell: (i) => <Pill tone={statusTone(i.status)}>{statusLabel(i.status)}</Pill> },
          ]}
        />
      </Section>
    </>
  );
}

export default function StudentRecordPage({ params }: PageProps<"/admin/students/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={4} rows={8} />}>
      <StudentRecord params={params} />
    </Suspense>
  );
}
