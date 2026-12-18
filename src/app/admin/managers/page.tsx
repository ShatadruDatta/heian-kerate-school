import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader, Panel, StatusBadge, TableSkeleton } from "@/components/admin/page-parts";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listManagers } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Centre Managers" };

async function ManagerTable() {
  const managers = await listManagers();

  if (managers.length === 0) {
    return (
      <Panel>
        <EmptyState
          title="No Centre Managers yet"
          action={
            <Link href="/admin/managers/new" className={buttonVariants()}>
              Invite a manager
            </Link>
          }
        >
          Invite the instructors who run each centre. They’ll get an email to set their password.
        </EmptyState>
      </Panel>
    );
  }

  return (
    <Panel>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead className="hidden md:table-cell">Title</TableHead>
            <TableHead>Centres</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {managers.map((manager) => (
            <TableRow key={manager.id}>
              <TableCell className="whitespace-normal">
                <Link
                  href={`/admin/managers/${manager.id}`}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {manager.fullName}
                </Link>
                <span className="block break-all text-muted-foreground">{manager.email}</span>
              </TableCell>
              <TableCell className="hidden md:table-cell">{manager.title}</TableCell>
              <TableCell className="whitespace-normal tabular-nums">
                {manager.centres.length ? (
                  manager.centres.map((centre) => centre.code).join(", ")
                ) : (
                  <span className="text-muted-foreground">None</span>
                )}
              </TableCell>
              <TableCell>
                <StatusBadge status={manager.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Panel>
  );
}

export default function ManagersPage() {
  return (
    <>
      <PageHeader
        title="Centre Managers"
        description="Instructors who run a centre. They manage batches and students only at the centres you assign."
        actions={
          <Link href="/admin/managers/new" className={buttonVariants()}>
            Invite manager
          </Link>
        }
      />
      <Suspense fallback={<TableSkeleton />}>
        <ManagerTable />
      </Suspense>
    </>
  );
}
