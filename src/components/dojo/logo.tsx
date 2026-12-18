import Link from "next/link";
import { cn } from "@/lib/utils";

/** The chevron mark: three rising bands, like a stacked obi. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 38" aria-hidden className={cn("h-9 w-[38px] shrink-0", className)}>
      <path fill="#AF2D1D" d="M2 9 20 2 38 9v6L20 9 2 15zm0 12 18-7 18 7v6l-18-6-18 6zm0 12 8-3v6l-8 2zm28-3 8 3v5l-8-2z" />
    </svg>
  );
}

export function Logo({ href = "/", tone = "ink", className }: { href?: string; tone?: "ink" | "paper"; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2.5 rounded-sm",
        tone === "ink" ? "text-ink" : "text-paper",
        className,
      )}
    >
      <LogoMark />
      <span className="leading-none">
        <span className="block text-[22px] font-bold tracking-[0.16em] sm:text-2xl">HEIAN</span>
        <span className="mt-1 block text-[9px] font-bold tracking-[0.3em]">KARATE SCHOOL</span>
      </span>
    </Link>
  );
}
