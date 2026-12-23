import type { Metadata } from "next";
import { Suspense } from "react";
import { TextLink } from "@/components/dojo/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { StaffLoginForm } from "@/components/auth/staff-login-form";

export const metadata: Metadata = { title: "Admin portal sign in" };

export default function StaffLoginPage() {
  return (
    <AuthShell
      eyebrow="Admin portal"
      portal="admin"
      title="Admin portal sign in"
      intro="For the Super Admin: students, fees, admissions and attendance across every centre."
      cardTitle="Sign in with your email"
      footer={
        <div className="grid gap-1.5">
          <p>
            Centre Manager taking attendance? <TextLink href="/attendance/login">Go to the Attendance portal</TextLink>
          </p>
          <p>
            Parent or student? <TextLink href="/login">Go to the Student portal</TextLink>
          </p>
        </div>
      }
    >
      <Suspense>
        <StaffLoginForm />
      </Suspense>
    </AuthShell>
  );
}
