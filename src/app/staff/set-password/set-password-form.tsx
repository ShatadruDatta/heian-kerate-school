"use client";

import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { TextField } from "@/components/form/field";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

// Mirrors supabase/config.jsonc: at least 12 characters with lower- and upper-case letters and a digit.
function passwordProblem(password: string): string | null {
  if (password.length < 12) return "Use at least 12 characters.";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Include an upper-case letter, a lower-case letter and a number.";
  }
  return null;
}

export function SetPasswordForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [pending, setPending] = useState(false);

  // Our email templates link to /auth/confirm, which sets the session in a cookie before arriving here.
  // Supabase's default templates instead put the session (or an error) in the URL fragment, which the
  // PKCE browser client ignores, so pick it up here. The fragment is cleared straight away.
  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    if (!fragment.has("access_token") && !fragment.has("error_code")) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);

    void (async () => {
      if (fragment.has("error_code")) {
        setErrors({ form: "This link has expired or was already used. Reset your password to get a new one." });
        return;
      }
      const { error } = await createClient().auth.setSession({
        access_token: fragment.get("access_token") ?? "",
        refresh_token: fragment.get("refresh_token") ?? "",
      });
      if (error) setErrors({ form: "This link couldn’t be used. Reset your password to get a new one." });
    })();
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    const problem = passwordProblem(password);
    if (problem) return setErrors({ password: problem });
    if (password !== confirm) return setErrors({ confirm: "The passwords don't match." });

    setPending(true);
    setErrors({});
    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setPending(false);
      setErrors({
        form:
          isAuthSessionMissingError(error) || error.status === 401 || error.code === "session_not_found"
            ? "Open this page from the link in your invitation or reset email. If the link has expired, reset your password again."
            : error.code === "weak_password"
              ? "Choose a stronger password: this one is too common or too simple."
              : error.code === "same_password"
                ? "Choose a password you haven't used here before."
                : "Your password couldn't be saved. Try again.",
      });
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5" noValidate>
      <TextField
        id="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 12 characters, with upper- and lower-case letters and a number."
        error={errors.password ? [errors.password] : undefined}
      />
      <TextField
        id="confirm"
        label="Type it again"
        type="password"
        autoComplete="new-password"
        required
        error={errors.confirm ? [errors.confirm] : undefined}
      />
      {errors.form ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.form}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Saving…" : "Save password and continue"}
      </Button>
    </form>
  );
}
