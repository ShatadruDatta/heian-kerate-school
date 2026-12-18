import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "./forgot-password-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell eyebrow="Staff access" title="Reset your password" intro="We’ll email you a link to choose a new password.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
