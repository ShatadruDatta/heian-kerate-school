import type { Metadata } from "next";
import { AdmissionStep, ADMISSION_KEY, nextStep, previousStep } from "@/components/admissions/steps";
import { DemoForm } from "@/components/dojo/demo-form";

export const metadata: Metadata = { title: "Medical and documents · Admissions" };

export default function MedicalStep() {
  return (
    <AdmissionStep current="/admissions/medical" title="Medical and documents" sub="Only the office and the student’s instructor can see medical details.">
      <DemoForm
        persistKey={ADMISSION_KEY}
        next={nextStep("/admissions/medical")}
        secondary={{ href: previousStep("/admissions/medical")!, label: "Back" }}
        submitLabel="Save and continue"
        fields={[
          { kind: "textarea", name: "conditions", label: "Medical conditions", rows: 2, placeholder: "For example, asthma (carries an inhaler)", hint: "Leave blank if none." },
          { kind: "textarea", name: "allergies", label: "Allergies", rows: 2, hint: "Leave blank if none." },
          { kind: "heading", label: "Emergency contact", hint: "Someone other than the guardian above, if possible." },
          { kind: "text", name: "emergencyName", label: "Name", required: true },
          { kind: "tel", name: "emergencyPhone", label: "Mobile number", required: true, inputMode: "tel", prefix: "+91" },
          { kind: "text", name: "emergencyRelation", label: "Relationship", placeholder: "For example, aunt" },
          { kind: "heading", label: "Documents", hint: "PDF, JPEG or PNG, up to 5 MB each." },
          { kind: "file", name: "idDocument", label: "Birth certificate or Aadhaar", accept: "application/pdf,image/jpeg,image/png", required: true },
          { kind: "file", name: "otherDocument", label: "Medical certificate", accept: "application/pdf,image/jpeg,image/png" },
        ]}
      />
    </AdmissionStep>
  );
}
