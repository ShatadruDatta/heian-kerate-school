"use client";

import { useState } from "react";
import type { ApiError } from "@/lib/http";

type Result<T> = { ok: true; data: T } | { ok: false };

/** Sends JSON to one of our Route Handlers and keeps the form's error state. */
export function useJsonSubmit() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function submit<T = unknown>(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<Result<T>> {
    setPending(true);
    setError(null);
    setFieldErrors({});
    try {
      const response = await fetch(url, {
        method,
        headers: { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const payload = (await response.json().catch(() => ({}))) as T & Partial<ApiError>;
      if (!response.ok) {
        setError(payload.error ?? "Something went wrong. Try again.");
        setFieldErrors(payload.fieldErrors ?? {});
        return { ok: false };
      }
      return { ok: true, data: payload };
    } catch {
      setError("You appear to be offline. Check your connection and try again.");
      return { ok: false };
    } finally {
      setPending(false);
    }
  }

  return { submit, pending, error, fieldErrors };
}
