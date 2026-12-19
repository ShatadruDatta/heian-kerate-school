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
        <>
          Instructor or office staff? <TextLink href="/staff/login">Sign in with email</TextLink>
        </>
      }
    >
      <Suspense>
        <PhoneOtpForm />
      </Suspense>
    </AuthShell>
  );
}
