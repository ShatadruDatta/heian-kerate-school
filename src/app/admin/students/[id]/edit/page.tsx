import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { getSchoolStudent } from "@/lib/data/school";

export const metadata: Metadata = { title: "Edit student" };

async function EditStudent({ params }: { params: PageProps<"/admin/students/[id]/edit">["params"] }) {
  const { id } = await params;
  const { student: s } = await getSchoolStudent(id);
  const med = s.student_medical_info;
  const back = { href: `/admin/students/${s.id}`, label: s.full_name };
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Edit student" sub={`${s.full_name} · ${s.student_code}`} back={back} sample />
      <Section>
        <DemoForm
          submitLabel="Save changes"
          secondary={back}
          fields={[
            { kind: "heading", label: "Student" },
            { kind: "text", name: "name", label: "Full name", required: true, defaultValue: s.full_name },
            { kind: "date", name: "dob", label: "Date of birth", required: true, defaultValue: s.date_of_birth },
            { kind: "select", name: "gender", label: "Gender", options: ["female", "male", "other"].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) })), defaultValue: s.gender ?? undefined },
            { kind: "select", name: "blood", label: "Blood group", required: true, options: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((v) => ({ value: v, label: v })).concat({ value: "unknown", label: "Not known" }), defaultValue: s.blood_group ?? undefined },
            { kind: "textarea", name: "address", label: "Address", rows: 2, defaultValue: [s.address_line, s.city, s.pincode].filter(Boolean).join(", ") },
            {
              kind: "select",
              name: "status",
              label: "Status",
              required: true,
              defaultValue: s.status,
              options: [
                { value: "active", label: "Active" },
                { value: "suspended", label: "Suspended" },
                { value: "inactive", label: "Left the school" },
              ],
              hint: "Suspended students keep their records but can’t be marked on registers.",
            },
            { kind: "heading", label: "Medical and emergency" },
            { kind: "textarea", name: "conditions", label: "Medical conditions", rows: 2, defaultValue: med?.conditions ?? "" },
            { kind: "textarea", name: "allergies", label: "Allergies", rows: 2, defaultValue: med?.allergies ?? "" },
            { kind: "text", name: "emergencyName", label: "Emergency contact", required: true, defaultValue: med?.emergency_contact_name },
            { kind: "tel", name: "emergencyPhone", label: "Emergency mobile", required: true, defaultValue: med?.emergency_contact_phone },
            { kind: "heading", label: "Documents" },
            { kind: "checkbox", name: "docsVerified", label: "Birth certificate or Aadhaar checked", defaultChecked: true },
            { kind: "textarea", name: "reason", label: "Reason for the change", rows: 2, required: true, hint: "Recorded in the audit history." },
          ]}
          success={{ title: "Changes saved", body: "Sample record: nothing was stored. In the live system the change appears in the audit history.", links: [back] }}
        />
      </Section>
    </>
  );
}

export default function EditStudentPage({ params }: PageProps<"/admin/students/[id]/edit">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={8} />}>
      <EditStudent params={params} />
    </Suspense>
  );
}
