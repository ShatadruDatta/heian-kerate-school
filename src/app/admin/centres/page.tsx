import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader, Panel, StatusBadge, TableSkeleton } from "@/components/admin/page-parts";
import { PasswordStatus } from "@/components/admin/password-status";
import { SetPasswordDialog } from "@/components/admin/set-password-dialog";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listCentres } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Centres" };

async function CentreTable() {
  const centres = await listCentres();

  if (centres.length === 0) {
    return (
      <Panel>
        <EmptyState
          title="No centres yet"
          action={
            <Link href="/admin/centres/new" className={buttonVariants()}>
              Add a centre
            </Link>
          }
        >
          Add each place where classes are held. Batches, students and fees all belong to a centre.
        </EmptyState>
      </Panel>
    );
  }

  return (
    <Panel>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-24">Centre ID</TableHead>
            <TableHead>Name</TableHead>
            {/* Long headers may wrap so the table fits beside the sidebar on 1024px screens. */}
            <TableHead className="hidden whitespace-normal md:table-cell">Centre Managers</TableHead>
            <TableHead className="hidden md:table-cell">Password</TableHead>
            <TableHead className="text-right whitespace-normal">Active batches</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {centres.map((centre) => (
            <TableRow key={centre.id}>
              <TableCell className="font-semibold tabular-nums">{centre.code}</TableCell>
              <TableCell>
                <Link
                  href={`/admin/centres/${centre.id}`}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  {centre.name}
                </Link>
                {centre.city ? <span className="block text-muted-foreground">{centre.city}</span> : null}
              </TableCell>
              {/* One line per manager in both columns, the same height, so each password sits beside its name. */}
              <TableCell className="hidden whitespace-normal md:table-cell">
                {centre.managers.length ? (
                  <ul className="grid gap-2">
                    {centre.managers.map((manager) => (
                      <li key={manager.id} className="flex min-h-9 items-center whitespace-nowrap">
                        {manager.name}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-muted-foreground">None assigned</span>
                )}
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {centre.managers.length ? (
                  <ul className="grid gap-2">
                    {centre.managers.map((manager) => (
                      <li key={manager.id} className="flex min-h-9 items-center gap-3">
                        <PasswordStatus
                          invited={manager.invited}
                          passwordSetAt={manager.passwordSetAt}
                          className="min-w-28"
                        />
                        <SetPasswordDialog manager={manager} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="text-right tabular-nums">{centre.activeBatches}</TableCell>
              <TableCell>
                <StatusBadge status={centre.status} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Panel>
  );
}

export default function CentresPage() {
  return (
    <>
      <PageHeader
        title="Centres"
        description="Training locations. Each centre's ID appears on receipts and reports."
        actions={
          <Link href="/admin/centres/new" className={buttonVariants()}>
            Add centre
          </Link>
        }
      />
      <Suspense fallback={<TableSkeleton />}>
        <CentreTable />
      </Suspense>
    </>
  );
}
