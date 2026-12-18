import type { ReactNode } from "react";
import { PageHead } from "@/components/dojo/page-head";
import { Pill, type Tone } from "@/components/dojo/pill";
import { cn } from "@/lib/utils";

/**
 * Admin building blocks, drawn in the Modern Dojo style. New pages use components/dojo directly;
 * these keep the Phase 1A screens (centres, batches, managers) working.
 */
export function PageHeader({
  title,
  description,
  back,
  actions,
  eyebrow = "Super Admin",
}: {
  title: string;
  description?: ReactNode;
  back?: { href: string; label: string };
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return <PageHead eyebrow={eyebrow} title={title} sub={description} back={back} actions={actions} />;
}

/** The ivory card: the one surface used for tables and forms. */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-xl border border-washi bg-ivory", className)}>{children}</div>;
}

const statusTones: Record<string, Tone> = {
  active: "good",
  inactive: "neutral",
  invited: "warn",
  deactivated: "neutral",
};

const statusLabels = {
  active: "Active",
  inactive: "Inactive",
  invited: "Invitation sent",
  deactivated: "Deactivated",
} as const;

export function StatusBadge({ status }: { status: keyof typeof statusLabels }) {
  return <Pill tone={statusTones[status]}>{statusLabels[status]}</Pill>;
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-3 px-6 py-10">
      <h2 className="type-display text-2xl">{title}</h2>
      {children ? <div className="max-w-prose text-warm">{children}</div> : null}
      {action}
    </div>
  );
}

/** Placeholder rows while a table streams in. */
export function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Panel>
      <div className="grid gap-0 divide-y divide-washi" aria-hidden>
        {Array.from({ length: rows + 1 }, (_, i) => (
          <div key={i} className="flex items-center gap-6 px-4 py-4">
            <div className={cn("h-3 rounded bg-sand", i === 0 ? "w-20" : "w-40")} />
            <div className="hidden h-3 w-32 rounded bg-sand sm:block" />
            <div className="ml-auto h-3 w-16 rounded bg-sand" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </Panel>
  );
}

export function FormSkeleton() {
  return (
    <Panel className="grid gap-6 p-6" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="grid gap-2">
          <div className="h-3 w-24 rounded bg-sand" />
          <div className="h-11 rounded-md bg-sand/60" />
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </Panel>
  );
}
