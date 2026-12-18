import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton, PageHeader } from "@/components/admin/page-parts";
import { getBatchFormOptions } from "@/lib/data/admin";
import { BatchForm } from "../batch-form";

export const metadata: Metadata = { title: "Add batch" };

async function NewBatch({ searchParams }: { searchParams: PageProps<"/admin/batches/new">["searchParams"] }) {
  const { centre } = await searchParams;
  const { centres, mentors } = await getBatchFormOptions();
  const defaultCentreId = typeof centre === "string" && centres.some((c) => c.id === centre) ? centre : undefined;
  return <BatchForm centres={centres} mentors={mentors} defaultCentreId={defaultCentreId} />;
}

export default function NewBatchPage({ searchParams }: PageProps<"/admin/batches/new">) {
  return (
    <>
      <PageHeader title="Add batch" back={{ href: "/admin/batches", label: "Batches" }} />
      <Suspense fallback={<FormSkeleton />}>
        <NewBatch searchParams={searchParams} />
      </Suspense>
    </>
  );
}
