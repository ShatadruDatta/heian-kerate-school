"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { optionMatcher } from "@/lib/option-search";
import { cn } from "@/lib/utils";

export type SearchOption = { value: string; label: string; detail?: string };

const searchText = (option: SearchOption) => `${option.label}\n${option.detail ?? ""}`;

const popup = "absolute inset-x-0 top-full z-30 mt-1.5 rounded-lg border border-washi bg-ivory shadow-[0_12px_32px_rgba(32,30,27,0.14)]";

/**
 * A dropdown you can type into (the ARIA combobox pattern). The list narrows as you type; the
 * arrow keys move through it, Enter chooses and Escape closes it. The chosen option's value is
 * submitted as `name` from a hidden input: the text box only searches, and the form won't submit
 * while it holds text that isn't a choice from the list.
 */
export function SearchSelect({
  id,
  name,
  label,
  options,
  defaultValue,
  placeholder,
  required,
  disabled,
  describedBy,
  emptyHint,
  invalidText = "Choose one from the list.",
  inputClassName,
}: {
  id: string;
  name: string;
  /** The field's label, for the list and the clear button. */
  label: string;
  options: SearchOption[];
  defaultValue?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  describedBy?: string;
  /** Shown under "Nothing matches", to say what to try instead. */
  emptyHint?: string;
  invalidText?: string;
  inputClassName?: string;
}) {
  const listId = useId();
  const detailId = `${listId}-detail`;
  const inputRef = useRef<HTMLInputElement>(null);
  const initial = options.find((o) => o.value === defaultValue);
  const [selected, setSelected] = useState(initial?.value ?? "");
  const [text, setText] = useState(initial?.label ?? "");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const chosen = options.find((o) => o.value === selected);
  // While the box still shows the chosen option, offer the whole list rather than just that one.
  const query = chosen && text === chosen.label ? "" : text;
  const results = useMemo(() => {
    const matches = optionMatcher(query);
    return options.filter((o) => matches(searchText(o)));
  }, [options, query]);
  const expanded = open && results.length > 0;
  const chosenIndex = results.findIndex((o) => o.value === selected);

  useEffect(() => {
    inputRef.current?.setCustomValidity(selected || (!required && !text.trim()) ? "" : invalidText);
  }, [selected, text, required, invalidText]);

  useEffect(() => {
    if (expanded && active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [expanded, active, listId]);

  function openAt(index: number) {
    setOpen(true);
    setActive(index);
  }

  function choose(option: SearchOption) {
    setSelected(option.value);
    setText(option.label);
    setOpen(false);
    setActive(-1);
  }

  function clear() {
    setSelected("");
    setText("");
    setActive(-1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const last = results.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!open) openAt(chosenIndex >= 0 ? chosenIndex : 0);
        else setActive((a) => (a >= last ? 0 : a + 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        if (!open) openAt(chosenIndex >= 0 ? chosenIndex : last);
        else setActive((a) => (a <= 0 ? last : a - 1));
        break;
      case "Enter":
        // With the list open, Enter chooses; it doesn't submit the form.
        if (!open) return;
        event.preventDefault();
        if (results[active]) choose(results[active]);
        break;
      case "Escape":
        if (open) {
          event.preventDefault();
          setOpen(false);
          setActive(-1);
        } else if (text) {
          event.preventDefault();
          clear();
        }
        break;
    }
  }

  function onBlur() {
    setOpen(false);
    setActive(-1);
    // Typing a name in full counts as choosing it, if only one option has that name.
    const typed = text.trim().toLowerCase();
    if (!selected && typed) {
      const exact = options.filter((o) => o.label.toLowerCase() === typed);
      if (exact.length === 1) choose(exact[0]);
    }
  }

  const announcement = !open || !query.trim() ? "" : results.length ? `${results.length} ${results.length === 1 ? "match" : "matches"}` : `Nothing matches. ${emptyHint ?? ""}`;

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-warm" aria-hidden />
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
          aria-required={required || undefined}
          aria-describedby={[chosen?.detail ? detailId : null, describedBy].filter(Boolean).join(" ") || undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          value={text}
          placeholder={placeholder}
          onChange={(event) => {
            const value = event.target.value;
            setText(value);
            setSelected("");
            openAt(value.trim() ? 0 : -1);
          }}
          onClick={() => {
            if (!open) openAt(chosenIndex);
          }}
          onKeyDown={onKeyDown}
          onBlur={onBlur}
          className={cn(inputClassName, "pr-10 pl-9")}
        />
        {text && !disabled ? (
          <button
            type="button"
            aria-label={`Clear ${label.toLowerCase()}`}
            onClick={() => {
              clear();
              inputRef.current?.focus();
              openAt(-1);
            }}
            className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-md text-warm hover:text-ink focus-visible:outline-2 focus-visible:outline-vermilion"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : (
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-warm" aria-hidden />
        )}
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          hidden={!expanded}
          // Keep focus in the text box while the list is clicked or scrolled.
          onMouseDown={(event) => event.preventDefault()}
          className={cn(popup, "max-h-[min(18rem,45dvh)] overflow-y-auto overscroll-contain p-1")}
        >
          {results.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              onMouseMove={() => {
                if (index !== active) setActive(index);
              }}
              onClick={() => choose(option)}
              className={cn("flex cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2", index === active && "bg-sand")}
            >
              <Check className={cn("mt-1 size-4 shrink-0 text-vermilion", option.value !== selected && "invisible")} aria-hidden />
              <span className="min-w-0">
                <span className="block font-semibold text-ink">{option.label}</span>
                {option.detail ? <span className="block text-sm text-warm">{option.detail}</span> : null}
              </span>
            </li>
          ))}
        </ul>
        {open && !results.length ? (
          <div className={cn(popup, "px-3.5 py-3 text-sm")}>
            <p className="font-semibold text-ink">Nothing matches “{text.trim()}”.</p>
            {emptyHint ? <p className="mt-0.5 text-warm">{emptyHint}</p> : null}
          </div>
        ) : null}
      </div>
      {chosen?.detail ? (
        <p id={detailId} className="mt-1.5 text-sm text-warm">
          {chosen.detail}
        </p>
      ) : null}
      <input type="hidden" name={name} value={selected} />
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
