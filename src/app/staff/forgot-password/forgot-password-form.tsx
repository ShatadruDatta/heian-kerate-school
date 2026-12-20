"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TextField } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  // Centre Managers arrive from the Attendance portal (?from=attendance); send them back there.
  const back = useSearchParams().get("from") === "attendance" ? "/attendance/login" : "/staff/login";
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    // The recovery email template links to /auth/confirm?type=recovery&next=/staff/set-password.
    await createClient().auth.resetPasswordForEmail(email);
    // Same message whether or not the account exists, so the form can't be used to find staff emails.
    setSent(true);
    setPending(false);
  }

  if (sent) {
    return (
      <div className="grid gap-4" role="status">
        <p>If that email belongs to a staff account, the link is on its way. It works once and expires in an hour.</p>
        <Link href={back} className="font-semibold text-vermilion underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <TextField id="email" label="Staff email" type="email" autoComplete="username" required autoFocus />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending…" : "Email me a reset link"}
      </Button>
      <Link href={back} className="text-sm font-semibold text-vermilion underline-offset-4 hover:underline">
        Back to sign in
      </Link>
    </form>
  );
}
