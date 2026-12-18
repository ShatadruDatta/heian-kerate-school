"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Panel } from "@/components/admin/page-parts";
import { Field, NativeSelect, TextField } from "@/components/form/field";
import { useJsonSubmit } from "@/components/form/use-json-submit";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { CentreOption } from "@/lib/data/admin";
import { staffTitles, type InviteManagerInput, type UpdateManagerInput } from "@/lib/validation/admin";

function CentreChoices({
  centres,
  defaultSelected = [],
  error,
}: {
  centres: CentreOption[];
  defaultSelected?: string[];
  error?: string[];
}) {
  const visible = centres.filter((c) => c.status === "active" || defaultSelected.includes(c.id));
  return (
    <fieldset className="grid gap-2" aria-describedby={error?.length ? "centre_ids-error" : undefined}>
      <legend className="mb-1 text-sm font-medium">Centres they manage</legend>
      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">Add a centre first.</p>
      ) : (
        <ul className="grid gap-1 sm:grid-cols-2">
          {visible.map((centre) => (
            <li key={centre.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-muted">
                <input
                  type="checkbox"
                  name="centre_ids"
                  value={centre.id}
                  defaultChecked={defaultSelected.includes(centre.id)}
                  className="size-4 accent-primary"
                />
                <span>
                  <span className="font-medium tabular-nums">{centre.code}</span> {centre.name}
                  {centre.status === "inactive" ? <span className="text-muted-foreground"> (inactive)</span> : null}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {error?.length ? (
        <p id="centre_ids-error" className="text-sm text-destructive">
          {error[0]}
        </p>
      ) : null}
    </fieldset>
  );
}

function TitleSelect({ defaultValue, error }: { defaultValue?: string; error?: string[] }) {
  return (
    <Field id="title" label="Title" hint="Shown to parents and on the website." error={error}>
      <NativeSelect id="title" name="title" defaultValue={defaultValue ?? "Centre Manager"} className="sm:max-w-60">
        {staffTitles.map((title) => (
          <option key={title} value={title}>
            {title}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
}

export function InviteManagerForm({ centres }: { centres: CentreOption[] }) {
  const router = useRouter();
  const { submit, pending, error, fieldErrors } = useJsonSubmit();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body: InviteManagerInput = {
      email: String(form.get("email") ?? ""),
      full_name: String(form.get("full_name") ?? ""),
      title: String(form.get("title") ?? "Centre Manager") as InviteManagerInput["title"],
      centre_ids: form.getAll("centre_ids").map(String),
    };
    const result = await submit<{ id: string }>("/api/admin/managers", "POST", body);
    if (!result.ok) return;
    router.push(`/admin/managers/${result.data.id}?invited=1`);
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
        <TextField id="full_name" label="Full name" required autoComplete="off" error={fieldErrors.full_name} />
        <TextField
          id="email"
          label="Email"
          type="email"
          required
          autoComplete="off"
          hint="The invitation goes here. They'll sign in with this email."
          error={fieldErrors.email}
        />
        <TitleSelect error={fieldErrors.title} />
        <CentreChoices centres={centres} error={fieldErrors.centre_ids} />
      </Panel>
      <div className="mt-6">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Sending invitation…" : "Send invitation"}
        </Button>
      </div>
    </form>
  );
}

export function EditManagerForm({
  managerId,
  title,
  centreIds,
  centres,
}: {
  managerId: string;
  title: string;
  centreIds: string[];
  centres: CentreOption[];
}) {
  const router = useRouter();
  const { submit, pending, error, fieldErrors } = useJsonSubmit();
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const body: UpdateManagerInput = {
      title: String(form.get("title")) as UpdateManagerInput["title"],
      centre_ids: form.getAll("centre_ids").map(String),
    };
    const result = await submit(`/api/admin/managers/${managerId}`, "PATCH", body);
    if (!result.ok) return;
    setSaved(true);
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
        <TitleSelect defaultValue={title} error={fieldErrors.title} />
        <CentreChoices centres={centres} defaultSelected={centreIds} error={fieldErrors.centre_ids} />
        <p className="text-sm text-muted-foreground">
          Removing a centre also removes them as mentor of that centre’s batches.
        </p>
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

export function ResendInvitation({ managerId, email }: { managerId: string; email: string | null }) {
  const { submit, pending, error } = useJsonSubmit();
  const [sent, setSent] = useState(false);

  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted-foreground">
        They haven’t accepted the invitation yet. Links expire, so send a new one if they can’t find it.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Button
          variant="outline"
          disabled={pending}
          onClick={async () => {
            setSent(false);
            const result = await submit(`/api/admin/managers/${managerId}/invitation`, "POST", {});
            if (result.ok) setSent(true);
          }}
        >
          {pending ? "Sending…" : "Send a new invitation"}
        </Button>
        <p role="status" className="text-sm text-success">
          {sent ? `Invitation sent${email ? ` to ${email}` : ""}.` : null}
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function AccessToggle({
  managerId,
  name,
  isActive,
  isSelf,
}: {
  managerId: string;
  name: string;
  isActive: boolean;
  isSelf: boolean;
}) {
  const router = useRouter();
  const { submit, pending, error } = useJsonSubmit();
  const [confirming, setConfirming] = useState(false);

  async function change(nextActive: boolean) {
    const result = await submit(`/api/admin/managers/${managerId}`, "PATCH", { is_active: nextActive });
    if (!result.ok) return;
    setConfirming(false);
    router.refresh();
  }

  if (isSelf) {
    return <p className="text-sm text-muted-foreground">You can’t deactivate your own account.</p>;
  }

  if (!isActive) {
    return (
      <div className="grid gap-2">
        <p className="text-sm text-muted-foreground">
          {name} can’t sign in. Reactivating restores access to the centres ticked above.
        </p>
        <Button variant="outline" className="w-fit" disabled={pending} onClick={() => change(true)}>
          {pending ? "Reactivating…" : "Reactivate account"}
        </Button>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {confirming ? (
        <div role="group" aria-label="Confirm deactivation" className="grid gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4">
          <p>
            Deactivate {name}? They’re signed out straight away and can’t sign in again until you reactivate them.
            Their past records stay.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={pending}
              onClick={() => change(false)}
            >
              {pending ? "Deactivating…" : `Deactivate ${name}`}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
              Keep access
            </Button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Use this when someone leaves. Their history and receipts stay on record.
          </p>
          <Button variant="destructive" className="w-fit" onClick={() => setConfirming(true)}>
            Deactivate account
          </Button>
        </>
      )}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
