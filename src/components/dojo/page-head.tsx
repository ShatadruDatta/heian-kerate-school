import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { SampleData } from "./pill";

/**
 * Page heading: area label, condensed title and one muted line. `sample` marks pages whose
 * figures come from the demo dataset rather than the database.
 */
export function PageHead({
  eyebrow,
  title,
  sub,
  back,
  actions,
  sample,
  className,
}: {
  eyebrow?: string;
  title: string;
  sub?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  sample?: boolean;
  className?: string;
}) {
  return (
    <header className={cn("mb-6 sm:mb-7", className)}>
      {back ? (
        <Link
          href={back.href}
          className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-warm hover:text-ink"
        >
          <ChevronLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
      ) : null}
      {/* The text gives way first: a long line wraps so the actions stay on the right, until the
          screen is too narrow for both and the actions move underneath. */}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 flex-1 basis-96">
          {eyebrow ? <p className="type-eyebrow text-vermilion">{eyebrow}</p> : null}
          <h1 className="type-display mt-2 text-[34px] sm:text-[44px] lg:text-[52px]">{title}</h1>
          {sub || sample ? (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-warm sm:text-base">
              {sub ? <span>{sub}</span> : null}
              {sample ? <SampleData /> : null}
            </div>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2.5">{actions}</div> : null}
      </div>
    </header>
  );
}
