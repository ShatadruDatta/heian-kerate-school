import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton, PageHeader } from "@/components/admin/page-parts";
import { getBatch, getBatchFormOptions } from "@/lib/data/admin";
import { BatchForm } from "../batch-form";

export const metadata: Metadata = { title: "Edit batch" };

async function EditBatch({ params }: { params: PageProps<"/admin/batches/[id]">["params"] }) {
  const { id } = await params;
  const [batch, { centres, mentors }] = await Promise.all([getBatch(id), getBatchFormOptions()]);
  return <BatchForm batchId={batch.id} initial={batch} centres={centres} mentors={mentors} />;
}

export default function EditBatchPage({ params }: PageProps<"/admin/batches/[id]">) {
  return (
    <>
      <PageHeader title="Edit batch" back={{ href: "/admin/batches", label: "Batches" }} />
      <Suspense fallback={<FormSkeleton />}>
        <EditBatch params={params} />
      </Suspense>
    </>
  );
}
