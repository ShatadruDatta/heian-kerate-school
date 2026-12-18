import type { Metadata } from "next";
import { Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { GRADING_FEE } from "@/lib/demo/finance";

export const metadata: Metadata = { title: "Set up examination" };

export default function NewExaminationPage() {
  const back = { href: "/admin/examinations", label: "Examinations" };
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Set up examination" back={back} sample />
      <Section>
        <DemoForm
          submitLabel="Create examination"
          secondary={back}
          fields={[
            { kind: "text", name: "title", label: "Title", required: true, placeholder: "Summer grading 2027" },
            { kind: "date", name: "date", label: "Date", required: true },
            { kind: "time", name: "start", label: "Starts at", required: true, defaultValue: "08:30" },
            { kind: "select", name: "venue", label: "Venue", required: true, options: ["Salt Lake indoor court", "Lake Town community hall", "Dum Dum hall 2"] },
            { kind: "number", name: "fee", label: "Grading fee", prefix: "₹", defaultValue: String(GRADING_FEE), inputMode: "numeric" },
            { kind: "date", name: "closes", label: "Entries close", required: true },
            { kind: "text", name: "examiner", label: "Chief examiner", required: true },
            { kind: "number", name: "minAttendance", label: "Minimum attendance", defaultValue: "75", hint: "Percent since the last grading." },
            { kind: "checkbox", name: "recommend", label: "Centre Managers recommend students before families can register", defaultChecked: true },
          ]}
          success={{ title: "Examination created", body: "Sample data: nothing was stored.", links: [back] }}
        />
      </Section>
    </>
  );
}
