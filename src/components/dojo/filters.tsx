"use client";

import Form from "next/form";
import { Search } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Filters as a GET form, so every filtered view has a shareable URL and works without
 * JavaScript. Selects apply as soon as they change.
 */
export function FilterBar({ action, children, className }: { action: string; children: ReactNode; className?: string }) {
  return (
    <Form action={action} className={cn("mb-4 flex flex-wrap items-center gap-2", className)}>
      {children}
      <noscript>
        <button type="submit" className="h-10 rounded-md border border-ink px-3 text-sm font-bold">
          Apply
        </button>
      </noscript>
    </Form>
  );
}

export function FilterSelect({
  name,
  label,
  value,
  options,
  allLabel,
  allValue = "",
}: {
  name: string;
  label: string;
  value?: string;
  options: { value: string; label: string }[];
  /** First option, meaning "no filter". Leave out when one of `options` is always chosen. */
  allLabel?: string;
  /** Sent for the first option. Set it when the page's default is not "everything". */
  allValue?: string;
}) {
  // Controlled and re-synced when `value` changes: a link elsewhere on the page (such as a stat
  // tile) can change the filter without remounting this form, and an uncontrolled select would
  // keep showing the old choice. Keeping the element (not remounting it) keeps keyboard focus.
  const [selected, setSelected] = useState(value ?? allValue);
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    setSelected(value ?? allValue);
  }

  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        name={name}
        value={selected}
        onChange={(event) => {
          setSelected(event.currentTarget.value);
          event.currentTarget.form?.requestSubmit();
        }}
        className="h-10 appearance-none rounded-md border border-washi bg-ivory py-0 pr-8 pl-3 text-sm font-semibold text-ink hover:border-ink"
      >
        {allLabel ? <option value={allValue}>{allLabel}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[10px] text-warm">
        ▼
      </span>
    </label>
  );
}

export function FilterSearch({ name = "q", label, value, placeholder }: { name?: string; label: string; value?: string; placeholder: string }) {
  return (
    <label className="relative min-w-0 flex-[1_1_240px]">
      <span className="sr-only">{label}</span>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-warm" />
      <input
        type="search"
        name={name}
        defaultValue={value}
        placeholder={placeholder}
        className="h-10 w-full rounded-md border border-washi bg-ivory pr-3 pl-9 text-sm text-ink placeholder:text-warm/80 hover:border-ink"
      />
    </label>
  );
}
