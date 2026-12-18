"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { describedBy, Field } from "@/components/form/field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/client";
import { normalizeIndianMobile } from "@/lib/validation/common";

const RESEND_AFTER_SECONDS = 30;

export function PhoneOtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [normalized, setNormalized] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  async function sendCode(mobile: string) {
    setPending(true);
    setError(null);
    const { error: otpError } = await createClient().auth.signInWithOtp({ phone: mobile });
    setPending(false);
    if (otpError) {
      setError(
        otpError.status === 429
          ? "Too many codes were requested. Wait a few minutes, then try again."
          : "We couldn't send a code to this number. Check it and try again.",
      );
      return false;
    }
    setResendIn(RESEND_AFTER_SECONDS);
    return true;
  }

  async function onPhoneSubmit(event: FormEvent) {
    event.preventDefault();
    const mobile = normalizeIndianMobile(phone);
    if (!mobile) {
      setError("Enter the 10-digit mobile number registered with the school.");
      return;
    }
    if (await sendCode(mobile)) {
      setNormalized(mobile);
      setStep("code");
    }
  }

  async function onCodeSubmit(event: FormEvent) {
    event.preventDefault();
    if (!normalized) return;
    setPending(true);
    setError(null);
    const { error: verifyError } = await createClient().auth.verifyOtp({ phone: normalized, token: code, type: "sms" });
    if (verifyError) {
      setPending(false);
      setError("That code didn't work. Check the SMS, or send a new code.");
      return;
    }
    router.replace(safeNext(searchParams.get("next"), "/portal"));
    router.refresh();
  }

  if (step === "code" && normalized) {
    const display = `+91 ${normalized.slice(3, 8)} ${normalized.slice(8)}`;
    return (
      <form onSubmit={onCodeSubmit} className="grid gap-5" noValidate>
        <p className="text-warm">
          We sent a 6-digit code to <span className="font-semibold whitespace-nowrap text-ink">{display}</span>.
        </p>
        <Field id="code" label="One-time code" error={error ? [error] : undefined}>
          <Input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            autoFocus
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy("code", undefined, error ? [error] : undefined)}
            className="h-14 text-center text-2xl font-bold tracking-[0.5em] tabular-nums"
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending || code.length !== 6}>
          {pending ? "Checking…" : "Verify code"}
        </Button>
        <div className="flex flex-wrap justify-between gap-3 text-sm">
          <button
            type="button"
            className="font-semibold text-vermilion underline-offset-4 hover:underline disabled:text-warm disabled:no-underline"
            disabled={resendIn > 0 || pending}
            onClick={() => sendCode(normalized)}
          >
            {resendIn > 0 ? `Send a new code in ${resendIn}s` : "Send a new code"}
          </button>
          <button
            type="button"
            className="font-semibold text-vermilion underline-offset-4 hover:underline"
            onClick={() => {
              setStep("phone");
              setCode("");
              setError(null);
            }}
          >
            Use a different number
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={onPhoneSubmit} className="grid gap-5" noValidate>
      {searchParams.get("signed_out") ? (
        <Alert>
          <AlertDescription>You’ve signed out.</AlertDescription>
        </Alert>
      ) : null}
      <Field
        id="phone"
        label="Registered mobile"
        hint="The number you gave the school. We’ll text you a 6-digit code."
        error={error ? [error] : undefined}
      >
        <div className="flex">
          <span className="inline-flex h-11 items-center rounded-l-md border border-r-0 border-input bg-sand px-3 font-semibold text-warm">
            +91
          </span>
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="98123 45678"
            autoFocus
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy("phone", true, error ? [error] : undefined)}
            className="rounded-l-none"
          />
        </div>
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sending code…" : "Continue"}
      </Button>
      <p className="text-sm text-warm">
        After the code, you’ll choose your child and confirm their date of birth.
      </p>
      {process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? (
        <p className="rounded-md border border-dashed border-ochre/60 bg-ochre-wash/50 p-3 text-sm text-ochre">
          Demo: use <strong>90000 00001</strong> (two children), <strong>90000 00002</strong> or{" "}
          <strong>90000 00003</strong>. The code is <strong>123456</strong>.
        </p>
      ) : null}
    </form>
  );
}
