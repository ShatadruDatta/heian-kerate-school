import type { Metadata } from "next";
import { AdmissionStep, ADMISSION_KEY, nextStep, previousStep } from "@/components/admissions/steps";
import { DemoForm } from "@/components/dojo/demo-form";

export const metadata: Metadata = { title: "Guardian and contact · Admissions" };

export default function GuardianStep() {
  return (
    <AdmissionStep current="/admissions/guardian" title="Guardian and contact" sub="This mobile number is how the family signs in to the parent portal.">
      <DemoForm
        persistKey={ADMISSION_KEY}
        next={nextStep("/admissions/guardian")}
        secondary={{ href: previousStep("/admissions/guardian")!, label: "Back" }}
        submitLabel="Save and continue"
        fields={[
          { kind: "text", name: "guardianName", label: "Guardian’s full name", required: true },
          { kind: "select", name: "relationship", label: "Relationship to the student", required: true, options: ["Mother", "Father", "Grandparent", "Other guardian"] },
          { kind: "tel", name: "mobile", label: "Mobile number", required: true, inputMode: "tel", prefix: "+91", hint: "We’ll send a one-time code to check it." },
          { kind: "email", name: "email", label: "Email", hint: "For receipts and notices." },
          { kind: "textarea", name: "address", label: "Home address", required: true, rows: 2 },
          { kind: "text", name: "pincode", label: "PIN code", required: true, inputMode: "numeric" },
          { kind: "heading", label: "Second guardian", hint: "Optional. A family can have at most two guardians." },
          { kind: "text", name: "guardian2Name", label: "Full name" },
          { kind: "tel", name: "guardian2Mobile", label: "Mobile number", inputMode: "tel", prefix: "+91" },
        ]}
      />
    </AdmissionStep>
  );
}
