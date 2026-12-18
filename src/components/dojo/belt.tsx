import type { Belt } from "@/lib/demo/belts";
import { cn } from "@/lib/utils";

/** A short band in the belt's colour. White belts get a rule so they show on ivory. */
export function BeltSwatch({ belt, className }: { belt: Belt; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block h-3 w-10 shrink-0 rounded-[2px]", belt.key === "white" && "ring-1 ring-washi ring-inset", className)}
      style={{ backgroundColor: belt.color }}
    />
  );
}
