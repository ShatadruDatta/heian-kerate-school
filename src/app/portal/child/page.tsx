import type { Metadata } from "next";
import { Suspense } from "react";
import { Facts, PageSkeleton, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { DataTable } from "@/components/dojo/table";
import { getStudentMedical, requireActiveStudent } from "@/lib/data/portal";
import { ageOn, dateLabel } from "@/lib/dates";
import { formatPhone, maskPhone } from "@/lib/format";

export const metadata: Metadata = { title: "My child" };

const genders: Record<string, string> = { female: "Female", male: "Male", other: "Other" };

async function MyChild() {
  const { student, viewer, displayName, today } = await requireActiveStudent();
  const medical = await getStudentMedical(student.id);

  return (
    <>
      <PageHead eyebrow="Student portal" title="My child" sub={`${student.name} · ${student.code ?? "ID pending"}`} />
      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Section title="Student profile">
          <Facts
            items={[
              { label: "Name", value: student.name },
              { label: "Student ID", value: <span className="tabular-nums">{student.code ?? "Issued on approval"}</span> },
              { label: "Date of birth", value: `${dateLabel(student.dob)} (age ${ageOn(student.dob, today)})` },
              { label: "Gender", value: student.gender ? genders[student.gender] : "—" },
              { label: "Blood group", value: student.bloodGroup === "unknown" ? "Not known" : student.bloodGroup },
              { label: "Training since", value: student.admittedOn ? dateLabel(student.admittedOn) : "—" },
              { label: "Guardian", value: displayName },
              { label: "Mobile", value: maskPhone(viewer.phone) },
              { label: "Centre", value: student.enrolment?.centre.name ?? "Not enrolled" },
              { label: "Batch", value: student.enrolment?.batch.name ?? "—" },
            ]}
          />
        </Section>
        <Section title="Medical and emergency">
          {medical ? (
            <Facts
              columns={1}
              items={[
                { label: "Medical conditions", value: medical.conditions ?? "None declared" },
                { label: "Allergies", value: medical.allergies ?? "None declared" },
                {
                  label: "Emergency contact",
                  value: `${medical.emergency_contact_name}${medical.emergency_contact_relationship ? ` (${medical.emergency_contact_relationship})` : ""} · ${formatPhone(medical.emergency_contact_phone)}`,
                },
              ]}
            />
          ) : (
            <p className="text-warm">No medical details on file. Use the form below to add them.</p>
          )}
          <p className="mt-4 text-sm text-warm">Only your family, your Centre Manager and the office can see this.</p>
        </Section>
      </div>

      {student.history.length ? (
        <Section title="Earlier enrolments" className="mt-5" flush>
          <DataTable
            rows={student.history}
            rowKey={(row) => row.startDate}
            columns={[
              { header: "Centre", cell: (row) => row.centre },
              { header: "Batch", cell: (row) => row.batch },
              { header: "From", cell: (row) => dateLabel(row.startDate) },
              { header: "To", cell: (row) => (row.endDate ? dateLabel(row.endDate) : "—") },
              { header: "Reason", cell: (row) => row.reason ?? "—", hide: "md" },
            ]}
          />
        </Section>
      ) : null}

      <Section title="Request profile update" description="The office checks changes to contact numbers before they apply." className="mt-5">
        <DemoForm
          submitLabel="Send request"
          fields={[
            {
              kind: "select",
              name: "topic",
              label: "What needs to change?",
              required: true,
              options: ["Mobile number", "Email address", "Home address", "Medical details", "Emergency contact", "Something else"],
            },
            { kind: "text", name: "newValue", label: "New details", placeholder: "For example, the new number" },
            { kind: "textarea", name: "note", label: "Anything else the office should know", rows: 3 },
          ]}
          success={{
            title: "Request sent",
            body: "The office will check the change and update the record, usually within two working days. You’ll get a notice here when it’s done.",
          }}
        />
      </Section>
    </>
  );
}

export default function MyChildPage() {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
      <MyChild />
    </Suspense>
  );
}
