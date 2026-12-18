import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader, Panel, StatusBadge, TableSkeleton } from "@/components/admin/page-parts";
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
            <TableHead className="hidden md:table-cell">Centre Managers</TableHead>
            <TableHead className="text-right">Active batches</TableHead>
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
              <TableCell className="hidden whitespace-normal md:table-cell">
                {centre.managers.length ? (
                  centre.managers.join(", ")
                ) : (
                  <span className="text-muted-foreground">None assigned</span>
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
