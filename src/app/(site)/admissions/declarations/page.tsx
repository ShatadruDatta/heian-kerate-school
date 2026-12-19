import type { Metadata } from "next";
import { AdmissionStep, ADMISSION_KEY, nextStep, previousStep } from "@/components/admissions/steps";
import { DemoForm } from "@/components/dojo/demo-form";

export const metadata: Metadata = { title: "Declarations · Admissions" };

export default function DeclarationsStep() {
  return (
    <AdmissionStep current="/admissions/declarations" title="Declarations and consent" sub="We keep a record of the exact wording you agree to.">
      <DemoForm
        columns={1}
        persistKey={ADMISSION_KEY}
        next={nextStep("/admissions/declarations")}
        secondary={{ href: previousStep("/admissions/declarations")!, label: "Back" }}
        submitLabel="Save and continue"
        fields={[
          {
            kind: "checkbox",
            name: "rules",
            label: "We will follow the dojo rules",
            hint: "Arrive on time in a clean gi, bow on entering and leaving, and follow the instructor’s directions.",
            required: true,
          },
          {
            kind: "checkbox",
            name: "fitness",
            label: "The student is fit to train",
            hint: "The medical details given are complete. We will tell the school about any change.",
            required: true,
          },
          {
            kind: "checkbox",
            name: "consent",
            label: "Guardian consent",
            hint: "I am the student’s parent or legal guardian and give permission for them to train, grade and take part in school events.",
            required: true,
          },
          {
            kind: "checkbox",
            name: "terms",
            label: "I have read the terms of use, privacy policy and refund policy",
            required: true,
          },
          {
            kind: "checkbox",
            name: "photos",
            label: "The school may publish photographs of the student",
            hint: "Optional. On the website gallery and news only. You can change this later in the Student portal.",
          },
        ]}
      />
    </AdmissionStep>
  );
}
