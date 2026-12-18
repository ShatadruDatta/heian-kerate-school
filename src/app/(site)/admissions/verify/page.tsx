import type { Metadata } from "next";
import { AdmissionStep, ADMISSION_KEY, nextStep, previousStep } from "@/components/admissions/steps";
import { DemoForm } from "@/components/dojo/demo-form";

export const metadata: Metadata = { title: "Verify mobile · Admissions" };

export default function VerifyStep() {
  return (
    <AdmissionStep current="/admissions/verify" title="Verify the mobile number" sub="We sent a 6-digit code by SMS to the guardian’s mobile. It expires in 10 minutes.">
      <div className="max-w-md">
        <DemoForm
          columns={1}
          persistKey={ADMISSION_KEY}
          next={nextStep("/admissions/verify")}
          secondary={{ href: previousStep("/admissions/verify")!, label: "Change number" }}
          submitLabel="Verify code"
          fields={[
            {
              kind: "text",
              name: "otp",
              label: "One-time code",
              required: true,
              inputMode: "numeric",
              placeholder: "6 digits",
              hint: "Sample application: any 6 digits work.",
            },
          ]}
        />
        <p className="mt-4 text-sm text-warm">Didn’t get it? Wait a minute, then go back and check the number.</p>
      </div>
    </AdmissionStep>
  );
}
