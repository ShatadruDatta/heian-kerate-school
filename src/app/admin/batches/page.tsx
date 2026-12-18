import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader, Panel, StatusBadge, TableSkeleton } from "@/components/admin/page-parts";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { listBatches } from "@/lib/data/admin";
import { summarizeSchedule } from "@/lib/format";
import { CentreFilter } from "./centre-filter";

export const metadata: Metadata = { title: "Batches" };

async function BatchList({ searchParams }: { searchParams: PageProps<"/admin/batches">["searchParams"] }) {
  const { centre } = await searchParams;
  const { centres, selectedCentre, batches } = await listBatches(typeof centre === "string" ? centre : undefined);
  const newHref = selectedCentre ? `/admin/batches/new?centre=${selectedCentre}` : "/admin/batches/new";

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        {centres.length > 1 ? <CentreFilter centres={centres} selected={selectedCentre} /> : <span />}
        {centres.length > 0 ? (
          <Link href={newHref} className={buttonVariants()}>
            Add batch
          </Link>
        ) : null}
      </div>

      <Panel>
        {centres.length === 0 ? (
          <EmptyState title="No centres to show">
            Batches belong to a centre. Once you’re assigned to a centre, its batches appear here.
          </EmptyState>
        ) : batches.length === 0 ? (
          <EmptyState
            title={selectedCentre ? "No batches at this centre yet" : "No batches yet"}
            action={
              <Link href={newHref} className={buttonVariants()}>
                Add a batch
              </Link>
            }
          >
            A batch is a group of students who train together at set times each week.
          </EmptyState>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch</TableHead>
                <TableHead className="w-20">Centre</TableHead>
                <TableHead className="hidden md:table-cell">Class times</TableHead>
                <TableHead className="hidden lg:table-cell">Mentor</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Capacity</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batches.map((batch) => {
                const details = [batch.age_group, batch.skill_level].filter(Boolean).join(", ");
                const schedule = summarizeSchedule(batch.batch_schedules);
                return (
                  <TableRow key={batch.id}>
                    <TableCell className="whitespace-normal">
                      <Link
                        href={`/admin/batches/${batch.id}`}
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {batch.name}
                      </Link>
                      {details ? <span className="block text-muted-foreground">{details}</span> : null}
                      <span className="block text-muted-foreground tabular-nums md:hidden">{schedule}</span>
                    </TableCell>
                    <TableCell className="tabular-nums">{batch.centre?.code}</TableCell>
                    <TableCell className="hidden whitespace-normal tabular-nums md:table-cell">{schedule}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {batch.mentor?.full_name ?? <span className="text-muted-foreground">None</span>}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">
                      {batch.capacity ?? <span className="text-muted-foreground">No limit</span>}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={batch.status} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Panel>
    </>
  );
}

export default function BatchesPage({ searchParams }: PageProps<"/admin/batches">) {
  return (
    <>
      <PageHeader title="Batches" description="Groups of students who train together, with their weekly class times." />
      <Suspense fallback={<TableSkeleton />}>
        <BatchList searchParams={searchParams} />
      </Suspense>
    </>
  );
}
