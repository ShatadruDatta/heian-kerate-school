"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Field, NativeSelect, TextField, describedBy } from "@/components/form/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ApiError } from "@/lib/http";
import { safeNext } from "@/lib/safe-next";

export type SignInCentre = { id: string; name: string; area: string };

/** The centre picked last time on this device, so a manager's phone opens on their centre. */
const REMEMBERED = "heian.attendance.centre";

/**
 * Attendance portal sign-in: pick the centre from the list, type its password. The server checks the password
 * against that centre's managers and signs in the one it belongs to.
 */
export function CentreLoginForm({ centres }: { centres: SignInCentre[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [centreId, setCentreId] = useState(centres.length === 1 ? centres[0].id : "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const remembered = window.localStorage.getItem(REMEMBERED);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this device's storage after hydration
    if (remembered && centres.some((c) => c.id === remembered)) setCentreId(remembered);
  }, [centres]);

  const centre = centres.find((c) => c.id === centreId);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Record<string, string[]> = {};
    if (!centre) found.centre_id = ["Choose your centre."];
    if (!password) found.password = ["Enter the centre password."];
    setErrors(found);
    setError(null);
    if (Object.keys(found).length) return;

    setPending(true);
    try {
      const response = await fetch("/api/attendance/sign-in", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ centre_id: centreId, password }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as Partial<ApiError>;
        setErrors(payload.fieldErrors ?? {});
        if (!payload.fieldErrors?.password && !payload.fieldErrors?.centre_id) {
          setError(payload.error ?? "Something went wrong. Try again.");
        }
        setPending(false);
        return;
      }
    } catch {
      setError("You appear to be offline. Check your connection and try again.");
      setPending(false);
      return;
    }
    window.localStorage.setItem(REMEMBERED, centreId);
    router.replace(safeNext(searchParams.get("next"), "/manager"));
    router.refresh();
  }

  const centreError = errors.centre_id?.[0];
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {searchParams.get("signed_out") ? (
        <Alert>
          <AlertDescription>You’ve signed out.</AlertDescription>
        </Alert>
      ) : null}
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Field id="centre" label="Centre" hint={centre?.area || undefined} error={errors.centre_id}>
        <NativeSelect
          id="centre"
          name="centre_id"
          value={centreId}
          onChange={(event) => {
            setCentreId(event.target.value);
            setErrors((current) => ({ ...current, centre_id: [], password: [] }));
          }}
          aria-invalid={centreError ? true : undefined}
          aria-describedby={describedBy("centre", centre?.area, errors.centre_id)}
        >
          <option value="" disabled>
            Choose your centre
          </option>
          {centres.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </Field>

      <TextField
        id="password"
        label={centre ? `Password for ${centre.name}` : "Centre password"}
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => {
          setPassword(event.target.value);
          setErrors((current) => ({ ...current, password: [] }));
        }}
        hint="The password the school office gave you for this centre."
        error={errors.password}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-sm text-warm">Forgotten the password? Ask the school office to set a new one.</p>
      {process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? (
        <p className="rounded-md border border-dashed border-ochre/60 bg-ochre-wash/50 p-3 text-sm text-ochre">
          Demo: the password is DEMO_STAFF_PASSWORD in .env.local, unless the Super Admin has set a new one for that centre on the Centres page.
        </p>
      ) : null}
    </form>
  );
}
