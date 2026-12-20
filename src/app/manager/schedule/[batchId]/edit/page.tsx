import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { getBatch, getBatchFormOptions } from "@/lib/data/admin";
import { getManagerScope } from "@/lib/data/manager";
import { notFound } from "next/navigation";
import { BatchForm } from "@/app/admin/batches/batch-form";

export const metadata: Metadata = { title: "Edit batch" };

async function EditBatch({ params }: { params: PageProps<"/manager/schedule/[batchId]/edit">["params"] }) {
  const { batchId } = await params;
  const scope = await getManagerScope();
  if (!scope.batches.some((b) => b.id === batchId)) notFound();
  const [batch, { centres, mentors }] = await Promise.all([getBatch(batchId), getBatchFormOptions()]);
  return <BatchForm batchId={batch.id} initial={batch} centres={centres} mentors={mentors} listPath="/manager/schedule" />;
}

export default function EditBatchPage({ params }: PageProps<"/manager/schedule/[batchId]/edit">) {
  return (
    <>
      <PageHead eyebrow="Attendance portal" title="Edit batch" back={{ href: "/manager/schedule", label: "Batch schedule" }} />
      <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
        <EditBatch params={params} />
      </Suspense>
    </>
  );
}
