"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { TextField } from "@/components/form/field";
import { useJsonSubmit } from "@/components/form/use-json-submit";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { generatePassword, PASSWORD_RULE, passwordProblem } from "@/lib/password";

type Manager = { id: string; name: string; email: string | null };

/**
 * "Set password" for a Centre Manager (Super Admin). Opens with a suggested password the Super Admin
 * can keep or replace, then shows the saved password once so it can be passed on. Nothing here keeps
 * the password after the dialog closes: Radix unmounts the content, and the server stores only a hash.
 */
export function SetPasswordDialog({ manager, className }: { manager: Manager; className?: string }) {
  const router = useRouter();
  const changed = useRef(false);

  return (
    <Dialog
      onOpenChange={(open) => {
        // Refresh the "Set 21 Dec 2026" status once the dialog closes, not while the password is on screen.
        if (!open && changed.current) {
          changed.current = false;
          router.refresh();
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className={className} aria-label={`Set password for ${manager.name}`}>
          Set password
        </Button>
      </DialogTrigger>
      <DialogContent>
        <SetPasswordBody manager={manager} onSaved={() => (changed.current = true)} />
      </DialogContent>
    </Dialog>
  );
}

function SetPasswordBody({ manager, onSaved }: { manager: Manager; onSaved: () => void }) {
  const id = useId();
  const { submit, pending, error, fieldErrors } = useJsonSubmit();
  const [password, setPassword] = useState(generatePassword);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const first = manager.name.split(" ")[0];
  const signInWith = manager.email ?? "their email";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = passwordProblem(password);
    setProblem(found);
    if (found) return;
    const result = await submit(`/api/admin/managers/${manager.id}/password`, "POST", { password });
    if (!result.ok) return;
    setSaved(true);
    onSaved();
  }

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  if (saved) {
    return (
      <>
        <DialogTitle>Password set</DialogTitle>
        <DialogDescription>
          {first} can now sign in to the Attendance portal with {signInWith} and this password.
        </DialogDescription>
        <div className="flex items-center gap-3 rounded-md border border-washi bg-paper p-3">
          <output
            aria-label={`New password for ${manager.name}`}
            className="min-w-0 flex-1 text-lg font-bold tracking-wide break-all select-all"
          >
            {password}
          </output>
          <Button type="button" variant="outline" size="sm" onClick={copyPassword}>
            {copy === "copied" ? "Copied" : "Copy"}
          </Button>
        </div>
        <p role="status" className="text-sm">
          {copy === "failed" ? "This browser blocked copying. Select the password and copy it instead. " : null}
          Give it to {first} in person or in a private message. It won’t be shown again; if it’s lost, set a new one.
        </p>
        <DialogClose asChild>
          <Button type="button" className="justify-self-end">
            Done
          </Button>
        </DialogClose>
      </>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      <div className="grid gap-1.5">
        <DialogTitle>Set password for {manager.name}</DialogTitle>
        <DialogDescription>
          They sign in to the Attendance portal with {signInWith} and this password. Their current password stops
          working.
        </DialogDescription>
      </div>
      {error && !fieldErrors.password ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-2">
        <TextField
          id={`${id}-password`}
          name="password"
          label="New password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setProblem(null);
          }}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          hint={PASSWORD_RULE}
          error={problem ? [problem] : fieldErrors.password}
          className="[&_input]:text-lg [&_input]:font-semibold [&_input]:tracking-wide"
        />
        <Button
          type="button"
          variant="link"
          className="h-auto justify-self-start px-0"
          onClick={() => {
            setPassword(generatePassword());
            setProblem(null);
          }}
        >
          Suggest another
        </Button>
      </div>
      <div className="flex flex-wrap justify-end gap-2.5">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Setting…" : "Set password"}
        </Button>
      </div>
    </form>
  );
}
