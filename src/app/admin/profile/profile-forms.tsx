"use client";

import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Panel } from "@/components/admin/page-parts";
import { TextField } from "@/components/form/field";
import { useJsonSubmit } from "@/components/form/use-json-submit";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatPhone } from "@/lib/format";
import { PASSWORD_RULE, passwordProblem } from "@/lib/password";
import { createClient } from "@/lib/supabase/client";
import type { UpdateProfileInput } from "@/lib/validation/admin";

/** Name and mobile number, both required. The email is shown but can't be changed here: it's how they sign in. */
export function ProfileForm({ fullName, phone, email }: { fullName: string; phone: string | null; email: string }) {
  const router = useRouter();
  const { submit, pending, error, fieldErrors } = useJsonSubmit();
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const body: UpdateProfileInput = { full_name: String(form.get("full_name") ?? ""), phone: String(form.get("phone") ?? "") };
    const result = await submit("/api/admin/profile", "PATCH", body);
    if (!result.ok) return;
    setSaved(true);
    // The header shows the name too.
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <Panel className="grid gap-6 p-5 sm:p-6">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <TextField id="full_name" label="Full name" defaultValue={fullName} autoComplete="name" required error={fieldErrors.full_name} />
        <TextField
          id="phone"
          label="Mobile number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          defaultValue={phone ? formatPhone(phone) : ""}
          hint="So the school can reach you. It isn’t used to sign in."
          error={fieldErrors.phone}
        />
        <TextField id="email" label="Email" type="email" defaultValue={email} readOnly hint="You sign in with this email. It can’t be changed here." />
      </Panel>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
        <p role="status" className="text-sm text-success">
          {saved ? "Changes saved." : null}
        </p>
      </div>
    </form>
  );
}

type PasswordErrors = { current?: string; password?: string; confirm?: string; form?: string };

/**
 * Change the sign-in password. The current password is checked by signing in again as the same
 * person, which is also the recent sign-in Supabase asks for before a password change. Both calls
 * go from the browser straight to Supabase Auth, so the passwords never reach our server.
 */
export function ChangePasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<PasswordErrors>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const current = String(form.get("current") ?? "");
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    setDone(null);

    const found: PasswordErrors = {};
    if (!current) found.current = "Enter your current password.";
    const problem = passwordProblem(password);
    if (problem) found.password = problem;
    else if (password === current) found.password = "Choose a password different from your current one.";
    else if (password !== confirm) found.confirm = "The passwords don’t match.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setPending(true);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password: current });
    if (signInError) {
      setPending(false);
      setErrors(
        signInError.status === 429
          ? { form: "Too many attempts. Wait a few minutes, then try again." }
          : signInError.code === "invalid_credentials" || signInError.status === 400
            ? { current: "That isn’t your current password." }
            : { form: "Your current password couldn’t be checked. Try again." },
      );
      return;
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setPending(false);
      setErrors(
        error.code === "weak_password"
          ? { password: "Choose a stronger password: this one is too common or too simple." }
          : error.code === "same_password"
            ? { password: "Choose a password different from your current one." }
            : isAuthSessionMissingError(error) || error.status === 401
              ? { form: "Your session has ended. Sign in again, then change your password." }
              : { form: "Your password couldn’t be changed. Try again." },
      );
      return;
    }

    // Anyone else signed in as this person, on another browser or phone, is signed out.
    const { error: signOutError } = await supabase.auth.signOut({ scope: "others" });
    formElement.reset();
    setPending(false);
    setDone(signOutError ? "Password changed." : "Password changed. Any other device signed in as you has been signed out.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <Panel className="grid gap-6 p-5 sm:p-6">
        {errors.form ? (
          <Alert variant="destructive">
            <AlertDescription>{errors.form}</AlertDescription>
          </Alert>
        ) : null}
        <TextField
          id="current"
          label="Current password"
          type="password"
          autoComplete="current-password"
          required
          error={errors.current ? [errors.current] : undefined}
        />
        <TextField
          id="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          hint={PASSWORD_RULE}
          error={errors.password ? [errors.password] : undefined}
        />
        <TextField
          id="confirm"
          label="Type the new password again"
          type="password"
          autoComplete="new-password"
          required
          error={errors.confirm ? [errors.confirm] : undefined}
        />
      </Panel>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Changing…" : "Change password"}
        </Button>
        <p role="status" className="text-sm text-success">
          {done}
        </p>
      </div>
    </form>
  );
}
