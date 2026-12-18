"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Panel } from "@/components/admin/page-parts";
import { Field, NativeSelect, TextField } from "@/components/form/field";
import { useJsonSubmit } from "@/components/form/use-json-submit";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { CentreInput } from "@/lib/validation/admin";

export type CentreFormValues = {
  code: string;
  name: string;
  address_line: string;
  city: string;
  pincode: string | null;
  phone: string | null;
  email: string | null;
  map_url: string | null;
  status: "active" | "inactive";
};

/** "+919812345678" -> "98123 45678" for editing. */
function displayMobile(value: string | null) {
  if (!value?.startsWith("+91")) return value ?? "";
  return `${value.slice(3, 8)} ${value.slice(8)}`;
}

export function CentreForm({ centreId, initial }: { centreId?: string; initial?: CentreFormValues }) {
  const router = useRouter();
  const { submit, pending, error, fieldErrors } = useJsonSubmit();
  const [saved, setSaved] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "");
    const body: CentreInput = {
      code: value("code"),
      name: value("name"),
      address_line: value("address_line"),
      city: value("city"),
      pincode: value("pincode"),
      phone: value("phone"),
      email: value("email"),
      map_url: value("map_url"),
      status: (value("status") || "active") as CentreInput["status"],
    };

    const result = centreId
      ? await submit(`/api/admin/centres/${centreId}`, "PATCH", body)
      : await submit<{ id: string }>("/api/admin/centres", "POST", body);
    if (!result.ok) return;

    if (centreId) {
      setSaved(true);
      router.refresh();
    } else {
      router.push("/admin/centres");
      router.refresh();
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <Panel className="grid gap-6 p-5 sm:p-6">
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-6 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <TextField
            id="code"
            label="Centre ID"
            defaultValue={initial?.code}
            required
            autoCapitalize="characters"
            hint="For example C01."
            error={fieldErrors.code}
            className="[&_input]:uppercase"
          />
          <TextField id="name" label="Centre name" defaultValue={initial?.name} required error={fieldErrors.name} />
        </div>

        <TextField
          id="address_line"
          label="Address"
          defaultValue={initial?.address_line}
          optional
          autoComplete="street-address"
          error={fieldErrors.address_line}
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField id="city" label="City or area" defaultValue={initial?.city} optional error={fieldErrors.city} />
          <TextField
            id="pincode"
            label="PIN code"
            defaultValue={initial?.pincode ?? ""}
            optional
            inputMode="numeric"
            maxLength={6}
            error={fieldErrors.pincode}
          />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            id="phone"
            label="Centre phone"
            type="tel"
            defaultValue={displayMobile(initial?.phone ?? null)}
            optional
            hint="Shown to parents of students at this centre."
            error={fieldErrors.phone}
          />
          <TextField
            id="email"
            label="Centre email"
            type="email"
            defaultValue={initial?.email ?? ""}
            optional
            error={fieldErrors.email}
          />
        </div>
        <TextField
          id="map_url"
          label="Google Maps link"
          type="url"
          defaultValue={initial?.map_url ?? ""}
          optional
          placeholder="https://maps.app.goo.gl/…"
          error={fieldErrors.map_url}
        />

        {centreId ? (
          <Field
            id="status"
            label="Status"
            hint="Inactive centres disappear from the website and from new admissions. Their history stays."
            error={fieldErrors.status}
          >
            <NativeSelect id="status" name="status" defaultValue={initial?.status ?? "active"} className="sm:max-w-60">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </NativeSelect>
          </Field>
        ) : null}
      </Panel>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : centreId ? "Save changes" : "Add centre"}
        </Button>
        <p role="status" className="text-sm text-success">
          {saved ? "Changes saved." : null}
        </p>
      </div>
    </form>
  );
}
