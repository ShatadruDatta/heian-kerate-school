"use client";

import Form from "next/form";
import { LoaderCircle, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Filters as a GET form, so every filtered view has a shareable URL and works without
 * JavaScript. Selects apply as soon as they change; searches as you type.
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

/** Wait this long after the last keystroke before searching, so each letter isn't a round trip. */
const SEARCH_DELAY_MS = 250;

export function FilterSearch({ name = "q", label, value, placeholder }: { name?: string; label: string; value?: string; placeholder: string }) {
  const router = useRouter();
  const [searching, startSearch] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Search with the whole form, so the other filters stay as they are, and replace the URL rather
  // than adding a history entry per word. The input stays uncontrolled, so the page re-rendering
  // with an older `value` while a search is on its way never overwrites what is being typed.
  function searchSoon(input: HTMLInputElement) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const form = input.form;
      if (!form) return;
      const params = new URLSearchParams();
      for (const [key, field] of new FormData(form)) if (typeof field === "string") params.append(key, field);
      startSearch(() => router.replace(`${new URL(form.action).pathname}?${params}`, { scroll: false }));
    }, SEARCH_DELAY_MS);
  }

  const Icon = searching ? LoaderCircle : Search;
  return (
    <label className="relative min-w-0 flex-[1_1_240px]">
      <span className="sr-only">{label}</span>
      <Icon aria-hidden className={cn("pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-warm", searching && "motion-safe:animate-spin")} />
      <input
        type="search"
        name={name}
        defaultValue={value}
        placeholder={placeholder}
        onChange={(event) => searchSoon(event.currentTarget)}
        // Enter submits the form straight away; drop the search that was waiting.
        onKeyDown={(event) => event.key === "Enter" && clearTimeout(timer.current)}
        className="h-10 w-full rounded-md border border-washi bg-ivory pr-3 pl-9 text-sm text-ink placeholder:text-warm/80 hover:border-ink"
      />
    </label>
  );
}
