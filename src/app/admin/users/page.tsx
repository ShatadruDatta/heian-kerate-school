import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { PageSkeleton, Section, Stat, StatGrid } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { listUsers } from "@/lib/data/school";
import { dateLabel } from "@/lib/dates";
import { formatPhone } from "@/lib/format";

export const metadata: Metadata = { title: "Users and roles" };

const ROLE_LABEL: Record<string, string> = { super_admin: "Super Admin", centre_manager: "Centre Manager", guardian: "Guardian", student: "Student" };

async function Users({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  const query = await searchParams;
  const role = typeof query.role === "string" ? query.role : undefined;
  const all = await listUsers();
  const rows = all.filter((u) => !role || u.roles.includes(role));
  const count = (r: string) => all.filter((u) => u.roles.includes(r)).length;
  return (
    <>
      <StatGrid>
        <Stat label="Staff" value={String(count("super_admin") + count("centre_manager"))} note={`${count("super_admin")} Super Admin · ${count("centre_manager")} managers`} />
        <Stat label="Families signed in" value={String(count("guardian"))} note="Guardians with a portal login" />
        <Stat label="Inactive" value={String(all.filter((u) => !u.is_active).length)} note="Can’t sign in" />
      </StatGrid>
      <FilterBar action="/admin/users" className="mt-5">
        <FilterSelect name="role" label="Role" allLabel="Everyone" value={role} options={Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label }))} />
      </FilterBar>
      <Section flush className="pt-1">
        <DataTable
          rows={rows}
          rowKey={(u) => u.id}
          columns={[
            { header: "Name", cell: (u) => <span className="block">{u.full_name || "Not set"}<span className="block text-xs font-normal text-warm">{u.email ?? formatPhone(u.phone)}</span></span> },
            { header: "Roles", cell: (u) => <span className="flex flex-wrap gap-1">{u.roles.map((r) => <Pill key={r} tone={r === "super_admin" ? "ink" : r === "centre_manager" ? "warn" : "neutral"}>{ROLE_LABEL[r] ?? r}</Pill>)}</span> },
            { header: "Centres", cell: (u) => u.centres.join(", ") || "—", hide: "md" },
            { header: "Since", cell: (u) => dateLabel(u.created_at.slice(0, 10)), hide: "lg" },
            { header: "Status", cell: (u) => <Pill tone={u.is_active ? "good" : "bad"}>{u.is_active ? "Active" : "Inactive"}</Pill> },
          ]}
        />
      </Section>
    </>
  );
}

export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Users and roles"
        sub="Everyone who can sign in. Families get their login when their mobile number is verified."
        actions={<ButtonLink href="/admin/managers/new" variant="outline">Invite a Centre Manager</ButtonLink>}
      />
      <Suspense fallback={<PageSkeleton tiles={3} rows={8} />}>
        <Users searchParams={searchParams} />
      </Suspense>
    </>
  );
}
