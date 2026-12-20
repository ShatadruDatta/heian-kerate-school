"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { TextField } from "@/components/form/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/client";

const NOTICES: Record<string, string> = {
  not_staff: "This account doesn't have staff access. Parents sign in with their mobile number.",
};

/**
 * The Admin portal (Super Admin) and the Attendance portal (Centre Managers) share this form. Each
 * opens on its own home page; an account that belongs in the other portal is sent there by the
 * area's access check, so signing in at the wrong one still works.
 */
const PORTALS: Record<StaffPortal, { home: string; reset: string; demo: ReactNode }> = {
  admin: {
    home: "/admin",
    reset: "/staff/forgot-password",
    demo: (
      <>
        Demo: <strong>admin@heian.example</strong> (Super Admin).
      </>
    ),
  },
  attendance: {
    home: "/manager",
    reset: "/staff/forgot-password?from=attendance",
    demo: (
      <>
        Demo: <strong>s.sen@heian.example</strong> (Dum Dum), <strong>a.roy@heian.example</strong> (Lake Town) or{" "}
        <strong>m.das@heian.example</strong> (Salt Lake).
      </>
    ),
  },
};

export type StaffPortal = "admin" | "attendance";

export function StaffLoginForm({ portal }: { portal: StaffPortal }) {
  const { home, reset, demo } = PORTALS[portal];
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
          {demo} The password is DEMO_STAFF_PASSWORD in .env.local.
        </p>
      ) : null}
    </form>
  );
}
