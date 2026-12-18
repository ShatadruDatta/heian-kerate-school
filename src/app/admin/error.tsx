"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="grid justify-items-start gap-3 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">This page didn’t load</h1>
      <p className="max-w-prose text-muted-foreground">
        The school’s data couldn’t be reached. Check your connection, then try again. If it keeps happening, tell the
        Super Admin.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
