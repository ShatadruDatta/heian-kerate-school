import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Ivory card. `stripe` adds the short vermilion bar used on tiles and highlight cards. */
export function Card({
  className,
  stripe,
  children,
  as: Tag = "div",
}: {
  className?: string;
  stripe?: boolean;
  children: ReactNode;
  as?: "div" | "article" | "section" | "li";
}) {
  return (
    <Tag className={cn("relative rounded-xl border border-washi bg-ivory p-4 sm:p-[22px]", className)}>
      {stripe ? <span aria-hidden className="absolute -top-px left-3 h-[3px] w-11 bg-vermilion" /> : null}
      {children}
    </Tag>
  );
}

/** A titled card: the main container for tables, forms and lists. */
export function Section({
  title,
  description,
  actions,
  flush,
  className,
  children,
  id,
}: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** Let a table run edge to edge inside the card. */
  flush?: boolean;
  className?: string;
  children: ReactNode;
  id?: string;
}) {
  const headingId = id ?? (title ? `s-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : undefined);
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn("rounded-xl border border-washi bg-ivory", flush ? "pb-1" : "pb-4 sm:pb-[22px]", className)}
    >
      {title || actions ? (
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 pb-3 sm:px-[22px] sm:pt-5">
          <div className="min-w-0">
            {title ? (
              <h2 id={headingId} className="type-display text-[22px] sm:text-2xl">
                {title}
              </h2>
            ) : null}
            {description ? <p className="mt-1 text-sm text-warm">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      ) : (
        <div className="pt-4 sm:pt-[22px]" />
      )}
      <div className={flush ? "" : "px-4 sm:px-[22px]"}>{children}</div>
    </section>
  );
}

export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-[repeat(auto-fit,minmax(185px,1fr))]", className)}>{children}</div>;
}

/** Stat tile: label, condensed figure, one line of context. */
export function Stat({
  label,
  value,
  note,
  href,
  tone,
  active,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  href?: string;
  tone?: "good" | "warn" | "bad";
  /** The list below is filtered by this tile. */
  active?: boolean;
}) {
  const body = (
    <>
      <span aria-hidden className="absolute -top-px left-3 h-[3px] w-11 bg-vermilion" />
      <p className="text-[13px] text-warm">{label}</p>
      <p
        className={cn(
          "type-display mt-1.5 text-[26px] tabular-nums sm:text-[30px]",
          tone === "good" && "text-pine",
          tone === "warn" && "text-ochre",
          tone === "bad" && "text-vermilion",
        )}
      >
        {value}
      </p>
      {note ? <p className="mt-1 text-[13px] text-warm">{note}</p> : null}
    </>
  );
  const className = "relative block rounded-xl border border-washi bg-ivory p-3.5 sm:p-4";
  return href ? (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(className, "transition-colors hover:border-ink", active && "border-ink ring-1 ring-ink")}
    >
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** Label / value pairs for record pages. */
export function Facts({
  items,
  columns = 2,
  className,
}: {
  items: { label: string; value: ReactNode }[];
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid gap-x-6 gap-y-4",
        columns === 2 && "sm:grid-cols-2",
        columns === 3 && "sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="text-[13px] font-bold text-ink">{item.label}</dt>
          <dd className="mt-1 break-words text-warm">{item.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-2 py-8">
      <h3 className="type-display text-xl">{title}</h3>
      {children ? <div className="max-w-prose text-warm">{children}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Rows of label + value, for summaries (fees, totals). */
export function SummaryRows({ rows, total }: { rows: { label: ReactNode; value: ReactNode }[]; total?: { label: ReactNode; value: ReactNode } }) {
  return (
    <dl className="divide-y divide-washi">
      {rows.map((row, i) => (
        <div key={i} className="flex items-baseline justify-between gap-4 py-3">
          <dt className="text-warm">{row.label}</dt>
          <dd className="font-semibold tabular-nums">{row.value}</dd>
        </div>
      ))}
      {total ? (
        <div className="flex items-baseline justify-between gap-4 border-t-2 border-ink py-3">
          <dt className="font-bold">{total.label}</dt>
          <dd className="type-display text-2xl tabular-nums">{total.value}</dd>
        </div>
      ) : null}
    </dl>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-md bg-sand", className)} />;
}

export function PageSkeleton({ tiles = 3, rows = 5 }: { tiles?: number; rows?: number }) {
  return (
    <div className="grid gap-4" aria-busy>
      {tiles > 0 ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {Array.from({ length: tiles }, (_, i) => (
            <Skeleton key={i} className="h-[104px] rounded-xl" />
          ))}
        </div>
      ) : null}
      <div className="rounded-xl border border-washi bg-ivory p-5">
        <Skeleton className="mb-5 h-6 w-48" />
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="mb-3 h-9 w-full" />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
