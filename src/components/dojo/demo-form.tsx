"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { SearchSelect, type SearchOption } from "@/components/dojo/search-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Option = string | { value: string; label: string };
type Base = { name: string; label: string; hint?: string; required?: boolean; span?: 2; disabled?: boolean };

export type DemoField =
  | (Base & {
      kind: "text" | "email" | "tel" | "date" | "number" | "time" | "month";
      defaultValue?: string;
      placeholder?: string;
      inputMode?: "numeric" | "decimal" | "tel" | "email";
      prefix?: string;
      /** Browser-checked format; `title` is the message shown when it doesn't match. */
      pattern?: string;
      title?: string;
    })
  | (Base & { kind: "select"; options: Option[]; defaultValue?: string; placeholder?: string })
  /** A select you can type into, for long lists. `emptyHint` says what to try when nothing matches. */
  | (Base & { kind: "search"; options: SearchOption[]; defaultValue?: string; placeholder?: string; emptyHint?: string; invalidText?: string })
  | (Base & { kind: "textarea"; defaultValue?: string; placeholder?: string; rows?: number })
  | (Base & { kind: "checkbox"; defaultChecked?: boolean })
  | (Base & { kind: "radio"; options: Option[]; defaultValue?: string })
  | (Base & { kind: "file"; accept?: string })
  | { kind: "heading"; label: string; hint?: string; name?: never };

const optionValue = (option: Option) => (typeof option === "string" ? option : option.value);
const optionLabel = (option: Option) => (typeof option === "string" ? option : option.label);

const control =
  "w-full rounded-md border border-input bg-field px-3 text-base text-ink outline-none placeholder:text-warm/70 focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-vermilion disabled:bg-sand disabled:opacity-70 md:text-[15px]";

function FieldControl({ field, id, stored }: { field: Exclude<DemoField, { kind: "heading" }>; id: string; stored?: string }) {
  const hintId = field.hint ? `${id}-hint` : undefined;
  switch (field.kind) {
    case "select":
      return (
        <select
          id={id}
          name={field.name}
          required={field.required}
          disabled={field.disabled}
          defaultValue={stored ?? field.defaultValue ?? ""}
          aria-describedby={hintId}
          className={cn(control, "h-11")}
        >
          <option value="" disabled={field.required}>
            {field.placeholder ?? "Choose an option"}
          </option>
          {field.options.map((option) => (
            <option key={optionValue(option)} value={optionValue(option)}>
              {optionLabel(option)}
            </option>
          ))}
        </select>
      );
    case "search":
      return (
        <SearchSelect
          id={id}
          name={field.name}
          label={field.label}
          options={field.options}
          defaultValue={stored ?? field.defaultValue}
          placeholder={field.placeholder}
          required={field.required}
          disabled={field.disabled}
          describedBy={hintId}
          emptyHint={field.emptyHint}
          invalidText={field.invalidText}
          inputClassName={cn(control, "h-11")}
        />
      );
    case "textarea":
      return (
        <textarea
          id={id}
          name={field.name}
          required={field.required}
          disabled={field.disabled}
          rows={field.rows ?? 4}
          defaultValue={stored ?? field.defaultValue}
          placeholder={field.placeholder}
          aria-describedby={hintId}
          className={cn(control, "py-2.5")}
        />
      );
    case "file":
      return (
        <input
          id={id}
          name={field.name}
          type="file"
          accept={field.accept}
          required={field.required}
          aria-describedby={hintId}
          className="block w-full rounded-md border border-dashed border-input bg-field p-3 text-sm text-warm file:mr-3 file:rounded-md file:border file:border-ink file:bg-transparent file:px-3 file:py-1.5 file:text-sm file:font-bold file:text-ink"
        />
      );
    case "checkbox":
    case "radio":
      return null;
    default:
      return (
        <div className="flex">
          {field.prefix ? (
            <span className="inline-flex h-11 items-center rounded-l-md border border-r-0 border-input bg-sand px-3 text-warm">
              {field.prefix}
            </span>
          ) : null}
          <input
            id={id}
            name={field.name}
            type={field.kind}
            required={field.required}
            disabled={field.disabled}
            inputMode={field.inputMode}
            defaultValue={stored ?? field.defaultValue}
            placeholder={field.placeholder}
            pattern={field.pattern}
            title={field.title}
            aria-describedby={hintId}
            className={cn(control, "h-11", field.prefix && "rounded-l-none")}
          />
        </div>
      );
  }
}

/**
 * A working form for modules that aren't connected to the database yet. It validates, shows what
 * would happen, and (with `persistKey`) carries answers between the steps of a flow in this tab.
 */
export function DemoForm({
  fields,
  submitLabel,
  secondary,
  success,
  next,
  persistKey,
  columns = 2,
  danger,
}: {
  fields: DemoField[];
  submitLabel: string;
  secondary?: { href: string; label: string };
  success?: { title: string; body?: string; links?: { href: string; label: string }[] };
  /** Go here after a successful submit instead of showing the success message. */
  next?: string;
  persistKey?: string;
  columns?: 1 | 2;
  danger?: boolean;
}) {
  const router = useRouter();
  const baseId = useId();
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [stored, setStored] = useState<Record<string, string>>({});
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!persistKey) return;
    try {
      const raw = sessionStorage.getItem(persistKey);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this tab's storage after hydration
      if (raw) setStored(JSON.parse(raw) as Record<string, string>);
    } catch {
      // Storage unavailable (private mode): the form still works without prefill.
    }
  }, [persistKey]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    setPending(true);
    if (persistKey) {
      const values: Record<string, string> = { ...stored };
      new FormData(form).forEach((value, key) => {
        values[key] = typeof value === "string" ? value : value.name;
      });
      try {
        sessionStorage.setItem(persistKey, JSON.stringify(values));
      } catch {
        // Ignore: prefill is a convenience.
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 450));
    if (next) {
      router.push(next);
      return;
    }
    setPending(false);
    setDone(true);
    requestAnimationFrame(() => statusRef.current?.focus());
  }

  if (done && success) {
    return (
      <div ref={statusRef} tabIndex={-1} role="status" className="grid justify-items-start gap-3 py-2 outline-none">
        <CheckCircle2 className="size-8 text-pine" aria-hidden />
        <h3 className="type-display text-2xl">{success.title}</h3>
        {success.body ? <p className="max-w-prose text-warm">{success.body}</p> : null}
        <div className="mt-2 flex flex-wrap gap-2.5">
          {(success.links ?? []).map((link, i) => (
            <Link key={link.href} href={link.href} className={buttonVariants({ variant: i === 0 ? "default" : "outline" })}>
              {link.label}
            </Link>
          ))}
          <Button type="button" variant="ghost" onClick={() => setDone(false)}>
            Back to the form
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      {/* Remount once saved answers load, so they show as the fields' starting values. */}
      <div key={Object.keys(stored).length ? "prefilled" : "blank"} className={cn("grid gap-x-4 gap-y-4", columns === 2 && "sm:grid-cols-2")}>
        {fields.map((field, index) => {
          if (field.kind === "heading") {
            return (
              <div key={`h-${index}`} className={cn("pt-2", columns === 2 && "sm:col-span-2", index > 0 && "border-t border-washi pt-5")}>
                <h3 className="type-display text-xl">{field.label}</h3>
                {field.hint ? <p className="mt-1 text-sm text-warm">{field.hint}</p> : null}
              </div>
            );
          }
          const id = `${baseId}-${field.name}`;
          const span = columns === 2 && (field.span === 2 || field.kind === "textarea" || field.kind === "radio" || field.kind === "checkbox");
          if (field.kind === "checkbox") {
            return (
              <label key={field.name} htmlFor={id} className={cn("flex items-start gap-3 rounded-md border border-washi bg-field p-3.5", span && "sm:col-span-2")}>
                <input
                  id={id}
                  name={field.name}
                  type="checkbox"
                  required={field.required}
                  defaultChecked={stored[field.name] ? true : field.defaultChecked}
                  className="mt-0.5 size-5 shrink-0 accent-vermilion"
                />
                <span>
                  <span className="font-semibold">{field.label}</span>
                  {field.hint ? <span className="mt-0.5 block text-sm text-warm">{field.hint}</span> : null}
                </span>
              </label>
            );
          }
          if (field.kind === "radio") {
            return (
              <fieldset key={field.name} className={cn("grid gap-2", span && "sm:col-span-2")}>
                <legend className="mb-1.5 text-[13px] font-bold">{field.label}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {field.options.map((option) => (
                    <label key={optionValue(option)} className="flex items-center gap-3 rounded-md border border-washi bg-field p-3 has-[:checked]:border-ink has-[:checked]:bg-ivory">
                      <input
                        type="radio"
                        name={field.name}
                        value={optionValue(option)}
                        required={field.required}
                        defaultChecked={(stored[field.name] ?? field.defaultValue) === optionValue(option)}
                        className="size-4 accent-vermilion"
                      />
                      <span className="font-semibold">{optionLabel(option)}</span>
                    </label>
                  ))}
                </div>
                {field.hint ? <p className="text-sm text-warm">{field.hint}</p> : null}
              </fieldset>
            );
          }
          return (
            <div key={field.name} className={cn("grid content-start gap-1.5", span && "sm:col-span-2")}>
              <label htmlFor={id} className="text-[13px] font-bold">
                {field.label}
                {!field.required ? <span className="font-normal text-warm"> (optional)</span> : null}
              </label>
              <FieldControl key={stored[field.name] ?? "initial"} field={field} id={id} stored={stored[field.name]} />
              {field.hint ? (
                <p id={`${id}-hint`} className="text-sm text-warm">
                  {field.hint}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button type="submit" disabled={pending} variant={danger ? "destructive" : "default"}>
          {pending ? "Saving…" : submitLabel}
        </Button>
        {secondary ? (
          <Link href={secondary.href} className={buttonVariants({ variant: "outline" })}>
            {secondary.label}
          </Link>
        ) : null}
      </div>
    </form>
  );
}
