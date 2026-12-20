"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Which sign-in page to return to: the Admin portal, the Attendance portal or the Student portal. */
export type SignOutTo = "staff" | "attendance" | "family";

export function SignOutButton({ to, className }: { to: SignOutTo; className?: string }) {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    const response = await fetch("/auth/signout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ to }),
    }).catch(() => null);
    const { redirectTo } = ((await response?.json().catch(() => null)) ?? {}) as { redirectTo?: string };
    window.location.assign(redirectTo ?? "/");
  }

  return (
    <button type="button" onClick={signOut} disabled={pending} className={cn("text-left disabled:opacity-60", className)}>
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
