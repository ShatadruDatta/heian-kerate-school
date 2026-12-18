import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton, PageHeader } from "@/components/admin/page-parts";
import { getInviteOptions } from "@/lib/data/admin";
import { InviteManagerForm } from "../manager-forms";

export const metadata: Metadata = { title: "Invite Centre Manager" };

async function Invite() {
  const { centres } = await getInviteOptions();
  return <InviteManagerForm centres={centres} />;
}

export default function InviteManagerPage() {
  return (
    <>
      <PageHeader
        title="Invite a Centre Manager"
        description="They'll get an email with a link to choose a password. The link works once."
        back={{ href: "/admin/managers", label: "Centre Managers" }}
      />
      <Suspense fallback={<FormSkeleton />}>
        <Invite />
      </Suspense>
    </>
  );
}
