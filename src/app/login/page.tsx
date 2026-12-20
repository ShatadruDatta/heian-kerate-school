import type { Metadata } from "next";
import { Suspense } from "react";
import { TextLink } from "@/components/dojo/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { PhoneOtpForm } from "./phone-otp-form";

export const metadata: Metadata = { title: "Student portal sign in" };

export default function FamilyLoginPage() {
  return (
    <AuthShell
      title="Student portal sign in"
      intro="Fees, receipts, belt progress and attendance for your children."
      cardTitle="Find your account"
      footer={
        <div className="grid gap-1.5">
          <p>
            Centre Manager taking attendance? <TextLink href="/attendance/login">Go to the Attendance portal</TextLink>
          </p>
          <p>
            Super Admin? <TextLink href="/staff/login">Go to the Admin portal</TextLink>
          </p>
        </div>
      }
    >
      <Suspense>
        <PhoneOtpForm />
      </Suspense>
    </AuthShell>
  );
}
