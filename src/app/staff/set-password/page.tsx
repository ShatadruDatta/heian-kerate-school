import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SetPasswordForm } from "./set-password-form";

export const metadata: Metadata = { title: "Choose your password" };

export default function SetPasswordPage() {
  return (
    <AuthShell
      eyebrow="Staff access"
      title="Choose your password"
      intro="You’ll use it with your email to sign in to the staff portal."
    >
      <SetPasswordForm />
    </AuthShell>
  );
}
