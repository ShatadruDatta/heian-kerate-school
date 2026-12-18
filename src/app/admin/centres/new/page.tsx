import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton, PageHeader } from "@/components/admin/page-parts";
import { requireSuperAdmin } from "@/lib/auth/dal";
import { CentreForm } from "../centre-form";

export const metadata: Metadata = { title: "Add centre" };

async function NewCentre() {
  await requireSuperAdmin();
  return <CentreForm />;
}

export default function NewCentrePage() {
  return (
    <>
      <PageHeader title="Add centre" back={{ href: "/admin/centres", label: "Centres" }} />
      <Suspense fallback={<FormSkeleton />}>
        <NewCentre />
      </Suspense>
    </>
  );
}
