import type { Metadata } from "next";
import { AdmissionStep, ADMISSION_KEY, nextStep, previousStep } from "@/components/admissions/steps";
import { DemoForm } from "@/components/dojo/demo-form";

export const metadata: Metadata = { title: "Student details · Admissions" };

export default function StudentStep() {
  return (
    <AdmissionStep current="/admissions/student" title="Student details" sub="As they appear on the birth certificate.">
      <DemoForm
        persistKey={ADMISSION_KEY}
        next={nextStep("/admissions/student")}
        secondary={{ href: previousStep("/admissions/student")!, label: "Back" }}
        submitLabel="Save and continue"
        fields={[
          { kind: "text", name: "studentName", label: "Full name", required: true },
          { kind: "date", name: "dob", label: "Date of birth", required: true, hint: "Students aged 18 or over sign in with their own mobile." },
          { kind: "select", name: "gender", label: "Gender", required: true, options: ["Female", "Male", "Other"] },
          { kind: "select", name: "bloodGroup", label: "Blood group", required: true, options: ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−", "Not known"] },
          { kind: "file", name: "photo", label: "Photo of the student", accept: "image/jpeg,image/png", required: true, hint: "JPEG or PNG, up to 2 MB. Face clearly visible." },
          {
            kind: "file",
            name: "idDocument",
            label: "Birth certificate or Aadhaar",
            accept: "application/pdf,image/jpeg,image/png",
            required: true,
            hint: "PDF, JPEG or PNG, up to 5 MB. Shows the name and date of birth above.",
          },
        ]}
      />
    </AdmissionStep>
  );
}
