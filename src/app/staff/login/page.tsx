import type { Metadata } from "next";
import { Suspense } from "react";
import { TextLink } from "@/components/dojo/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { StaffLoginForm } from "./staff-login-form";

export const metadata: Metadata = { title: "Staff sign in" };

export default function StaffLoginPage() {
  return (
    <AuthShell
      eyebrow="Staff access"
      title="Staff sign in"
      intro="For the Super Admin and Centre Managers."
      cardTitle="Sign in with your email"
      footer={
        <>
          Parent or student? <TextLink href="/login">Sign in with your mobile number</TextLink>
        </>
      }
    >
      <Suspense>
        <StaffLoginForm />
      </Suspense>
    </AuthShell>
  );
}
