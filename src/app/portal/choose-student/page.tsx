import type { Metadata } from "next";
import { Suspense } from "react";
import { EmptyState, PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { beltFor } from "@/lib/demo/belts";
import { getFamily, studentRef } from "@/lib/data/portal";
import { formatPhone } from "@/lib/format";
import { ChooseStudentForm } from "./choose-student-form";

export const metadata: Metadata = { title: "Choose student" };

async function Choices() {
  const { viewer, students, active } = await getFamily();
  if (students.length === 0) {
    return (
      <Section>
        <EmptyState title="No students linked to this number yet">
          You signed in with <strong className="text-ink">{formatPhone(viewer.phone)}</strong>. If your child trains with us,
          ask your Centre Manager to check the mobile number on their record. New families can apply on the Admissions
          page.
        </EmptyState>
      </Section>
    );
  }
  return (
    <ChooseStudentForm
      activeId={active?.id ?? null}
      students={students.map((s) => ({
        id: s.id,
        name: s.name,
        code: s.code,
        detail: [s.enrolment?.centre.name, `${beltFor(studentRef(s)).name} belt`].filter(Boolean).join(" · "),
      }))}
    />
  );
}

export default function ChooseStudentPage() {
  return (
    <>
      <PageHead eyebrow="Student portal" title="Choose student" sub="Select the child whose records you want to see." />
      <Suspense fallback={<PageSkeleton tiles={2} rows={2} />}>
        <Choices />
      </Suspense>
    </>
  );
}
