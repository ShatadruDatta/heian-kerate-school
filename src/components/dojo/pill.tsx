import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "good" | "warn" | "bad" | "neutral" | "ink";

const tones: Record<Tone, string> = {
  good: "bg-pine-wash text-pine",
  warn: "bg-ochre-wash text-ochre",
  bad: "bg-[#F4DDD6] text-vermilion-deep",
  neutral: "bg-stone-wash text-ink",
  ink: "bg-ink text-ivory",
};

export function Pill({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-[3px] text-xs leading-4 font-bold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Marks figures that come from the demo dataset, not the database. */
export function SampleData({ label = "Sample data" }: { label?: string }) {
  return (
    <span
      title="This module isn't connected to the database yet. Figures are fictional sample data."
      className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-ochre/60 px-2.5 py-[2px] text-xs font-semibold text-ochre"
    >
      <span aria-hidden className="size-1.5 rounded-full bg-ochre" />
      {label}
    </span>
  );
}
