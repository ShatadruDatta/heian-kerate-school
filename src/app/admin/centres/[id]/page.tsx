import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormSkeleton, PageHeader } from "@/components/admin/page-parts";
import { getCentre } from "@/lib/data/admin";
import { CentreForm } from "../centre-form";

export const metadata: Metadata = { title: "Edit centre" };

async function EditCentre({ params }: { params: PageProps<"/admin/centres/[id]">["params"] }) {
  const { id } = await params;
  const centre = await getCentre(id);
  return (
    <>
      <p className="mb-6 text-muted-foreground">
        {centre.code} {centre.name}.{" "}
        <Link href={`/admin/batches?centre=${centre.id}`} className="text-primary underline-offset-4 hover:underline">
          See its batches
        </Link>
      </p>
      <CentreForm centreId={centre.id} initial={centre} />
    </>
  );
}

export default function EditCentrePage({ params }: PageProps<"/admin/centres/[id]">) {
  return (
    <>
      <PageHeader title="Edit centre" back={{ href: "/admin/centres", label: "Centres" }} />
      <Suspense fallback={<FormSkeleton />}>
        <EditCentre params={params} />
      </Suspense>
    </>
  );
}
