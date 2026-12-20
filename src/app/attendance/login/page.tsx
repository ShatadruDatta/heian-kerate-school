import type { Metadata } from "next";
import { Suspense } from "react";
import { TextLink } from "@/components/dojo/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { StaffLoginForm } from "@/components/auth/staff-login-form";

export const metadata: Metadata = { title: "Attendance portal sign in" };

/** Centre Managers' front door: after sign-in they land on today's batches at their centre (/manager). */
export default function AttendanceLoginPage() {
  return (
    <AuthShell
      eyebrow="Attendance portal"
      title="Attendance portal sign in"
      intro="For Centre Managers. Sign in to see today’s batches at your centre and take the register."
      cardTitle="Sign in with your email"
      footer={
        <div className="grid gap-1.5">
          <p>
            Super Admin? <TextLink href="/staff/login">Go to the Admin portal</TextLink>
          </p>
          <p>
            Parent or student? <TextLink href="/login">Go to the Student portal</TextLink>
          </p>
        </div>
      }
    >
      <Suspense>
        <StaffLoginForm portal="attendance" />
      </Suspense>
    </AuthShell>
  );
}
