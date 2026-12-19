"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type GradingRow = {
  id: string;
  name: string;
  code: string | null;
  from: { name: string; color: string };
  to: { name: string; color: string };
  attendance: string;
  ready: boolean;
};

const OPTIONS = [
  { value: "pass", label: "Pass", on: "border-pine bg-pine text-ivory" },
  { value: "merit", label: "Merit", on: "border-ink bg-ink text-ivory" },
  { value: "not-yet", label: "Not yet", on: "border-vermilion bg-vermilion text-ivory" },
] as const;

type Result = (typeof OPTIONS)[number]["value"];

/** Grading results for one examination, entered on the day. Sample: nothing is stored yet. */
export function GradingSheet({ rows, eventTitle }: { rows: GradingRow[]; eventTitle: string }) {
  const [results, setResults] = useState<Record<string, Result | undefined>>({});
  const [saved, setSaved] = useState(false);
  const done = rows.filter((r) => results[r.id]).length;

  if (saved) {
    return (
      <div role="status" className="grid justify-items-start gap-2 rounded-xl border border-washi bg-ivory p-6">
        <CheckCircle2 className="size-8 text-pine" aria-hidden />
        <h3 className="type-display text-2xl">Results sent for approval</h3>
        <p className="max-w-prose text-warm">
          The Super Admin approves {eventTitle.toLowerCase()} results before certificates and new belts appear in the Student portal.
          Sample data: nothing was stored.
        </p>
        <Button variant="outline" onClick={() => setSaved(false)}>
          Back to the sheet
        </Button>
      </div>
    );
  }

  return (
    <div>
      <ul className="divide-y divide-washi rounded-xl border border-washi bg-ivory">
        {rows.map((row) => (
          <li key={row.id} className="grid gap-2 px-3 py-3 sm:flex sm:items-center sm:gap-4 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{row.name}</p>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-warm">
                <span className="tabular-nums">{row.code}</span>·
                <span className="inline-flex items-center gap-1">
                  <span aria-hidden className="inline-block h-2 w-4 rounded-[1px] ring-1 ring-washi ring-inset" style={{ background: row.from.color }} />
                  {row.from.name}
                </span>
                →
                <span className="inline-flex items-center gap-1">
                  <span aria-hidden className="inline-block h-2 w-4 rounded-[1px] ring-1 ring-washi ring-inset" style={{ background: row.to.color }} />
                  {row.to.name}
                </span>
                · attendance {row.attendance}
                {!row.ready ? <span className="font-semibold text-ochre"> · below 75%</span> : null}
              </p>
            </div>
            <div role="radiogroup" aria-label={`${row.name}: result`} className="flex gap-1.5">
              {OPTIONS.map((option) => {
                const on = results[row.id] === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setResults((r) => ({ ...r, [row.id]: option.value }))}
                    className={cn(
                      "h-11 flex-1 rounded-md border px-3 text-sm font-bold sm:w-20 sm:flex-none",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion",
                      on ? option.on : "border-input bg-field hover:border-ink",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 -mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-washi bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:bottom-0 lg:mx-0 lg:rounded-xl lg:border lg:bg-ivory lg:px-5">
        <p className="type-display text-xl tabular-nums" aria-live="polite">
          {done} of {rows.length} recorded
        </p>
        <Button size="lg" disabled={done < rows.length} onClick={() => setSaved(true)}>
          Send results for approval
        </Button>
      </div>
    </div>
  );
}
