import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { listAudit } from "@/lib/data/school";
import { timestampLabel } from "@/lib/dates";

export const metadata: Metadata = { title: "Audit history" };

const ENTITIES: Record<string, string> = {
  attendance_sessions: "Registers",
  attendance_records: "Attendance marks",
  students: "Students",
  guardians: "Guardians",
  student_guardians: "Guardian links",
  enrollments: "Enrolments",
  centres: "Centres",
  batches: "Batches",
  batch_schedules: "Class times",
  profiles: "User accounts",
  user_roles: "Roles",
  staff_profiles: "Staff profiles",
  staff_centre_assignments: "Centre assignments",
  settings: "Settings",
};

const actionTone = (a: string) => (a === "delete" ? "bad" : a === "update" ? "warn" : a === "insert" ? "good" : "ink");
const actionLabel = (a: string) => ({ insert: "Created", update: "Changed", delete: "Removed" })[a] ?? a.replace(/[._]/g, " ");

type Json = Record<string, unknown> | null;

function changed(oldData: unknown, newData: unknown): string {
  const before = (oldData ?? {}) as Json;
  const after = (newData ?? {}) as Json;
  if (!before || !after) return "";
  const skip = new Set(["updated_at", "created_at", "organization_id", "id"]);
  const keys = Object.keys({ ...before, ...after }).filter((k) => !skip.has(k) && JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  if (!Object.keys(before).length) {
    const name = after.full_name ?? after.name ?? after.student_code ?? after.status;
    return typeof name === "string" ? name : "";
  }
  return keys
    .slice(0, 3)
    .map((k) => `${k.replace(/_/g, " ")}: ${String(before[k] ?? "—")} → ${String(after[k] ?? "—")}`)
    .join("; ");
}

async function Audit({ searchParams }: { searchParams: PageProps<"/admin/audit">["searchParams"] }) {
  const query = await searchParams;
  const entity = typeof query.entity === "string" && query.entity in ENTITIES ? query.entity : undefined;
  const rows = await listAudit({ entity, limit: 100 });
  return (
    <>
      <FilterBar action="/admin/audit">
        <FilterSelect name="entity" label="Record type" allLabel="Everything" value={entity} options={Object.entries(ENTITIES).map(([value, label]) => ({ value, label }))} />
      </FilterBar>
      <Section flush className="pt-1">
        <p className="px-4 pb-2 text-sm text-warm sm:px-[22px]">Newest 100 entries. Entries can’t be edited or deleted.</p>
        <DataTable
          rows={rows}
          rowKey={(r) => String(r.id)}
          empty={<p className="py-4 text-warm">No entries.</p>}
          columns={[
            { header: "When", cell: (r) => <span className="tabular-nums">{timestampLabel(r.created_at)}</span> },
            { header: "Action", cell: (r) => <Pill tone={actionTone(r.action)}>{actionLabel(r.action)}</Pill> },
            { header: "Record", cell: (r) => ENTITIES[r.entity_type] ?? r.entity_type },
            { header: "By", cell: (r) => r.actor, hide: "sm" },
            { header: "Details", cell: (r) => <span className="font-normal text-warm">{changed(r.old_data, r.new_data) || "—"}</span>, hide: "lg" },
          ]}
        />
      </Section>
    </>
  );
}

export default function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Audit history" sub="Every change to school records: who made it and when." />
      <Suspense fallback={<PageSkeleton tiles={0} rows={12} />}>
        <Audit searchParams={searchParams} />
      </Suspense>
    </>
  );
}
