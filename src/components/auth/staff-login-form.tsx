"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TextField } from "@/components/form/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/client";

const NOTICES: Record<string, string> = {
  not_staff: "This account doesn't have staff access. Parents sign in with their mobile number.",
};

/**
 * Admin portal sign-in (Super Admin), with email and password. Centre Managers sign in on the
 * Attendance portal by centre instead; if one signs in here, the admin area's access check sends
 * them on to /manager.
 */
const home = "/admin";
const reset = "/staff/forgot-password";

export function StaffLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const notice = NOTICES[searchParams.get("error") ?? ""];

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error: signInError } = await createClient().auth.signInWithPassword({
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    });
    if (signInError) {
      setPending(false);
      setError(
        signInError.status === 429
          ? "Too many attempts. Wait a few minutes, then try again."
          : "The email or password is incorrect.",
      );
      return;
    }
    router.replace(safeNext(searchParams.get("next"), home));
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      {notice ? (
        <Alert variant="destructive">
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      ) : null}
      {searchParams.get("signed_out") ? (
        <Alert>
          <AlertDescription>You’ve signed out.</AlertDescription>
        </Alert>
      ) : null}
      <TextField id="email" label="Email" type="email" autoComplete="username" required autoFocus />
      <TextField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        error={error ? [error] : undefined}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <Link href={reset} className="text-sm font-semibold text-vermilion underline-offset-4 hover:underline">
        Forgot your password?
      </Link>
      {process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? (
        <p className="rounded-md border border-dashed border-ochre/60 bg-ochre-wash/50 p-3 text-sm text-ochre">
          Demo: <strong>admin@heian.example</strong> (Super Admin). The password is DEMO_STAFF_PASSWORD in .env.local.
        </p>
      ) : null}
    </form>
  );
}
