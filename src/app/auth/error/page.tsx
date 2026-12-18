import type { Metadata } from "next";
import { TextLink } from "@/components/dojo/actions";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { title: "Link expired" };

export default function AuthErrorPage() {
  return (
    <AuthShell eyebrow="Staff access" title="This link no longer works" intro="Email links work once and expire after an hour.">
      <ul className="grid gap-3">
        <li>Invited as staff? Ask the Super Admin to send a new invitation.</li>
        <li>
          Resetting your password? <TextLink href="/staff/forgot-password">Request a new reset link</TextLink>.
        </li>
      </ul>
    </AuthShell>
  );
}
