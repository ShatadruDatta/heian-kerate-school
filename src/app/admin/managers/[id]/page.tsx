import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton, PageHeader, Panel, StatusBadge } from "@/components/admin/page-parts";
import { PasswordStatus } from "@/components/admin/password-status";
import { SetPasswordDialog } from "@/components/admin/set-password-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getManager } from "@/lib/data/admin";
import { AccessToggle, EditManagerForm, ResendInvitation } from "../manager-forms";

export const metadata: Metadata = { title: "Centre Manager" };

const dateTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

async function ManagerDetail({
  params,
  searchParams,
}: {
  params: PageProps<"/admin/managers/[id]">["params"];
  searchParams: PageProps<"/admin/managers/[id]">["searchParams"];
}) {
  const [{ id }, { invited }] = await Promise.all([params, searchParams]);
  const { manager, centres, isSelf } = await getManager(id);

  return (
    <div className="grid gap-10">
      {invited ? (
        <Alert>
          <AlertDescription>
            Invitation sent to {manager.email}. They’ll appear as active once they’ve set their password.
          </AlertDescription>
        </Alert>
      ) : null}

      <section aria-labelledby="who" className="grid gap-2">
        <h2 id="who" className="text-xl font-semibold">
          {manager.fullName}
        </h2>
        <dl className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="break-all">{manager.email}</dd>
          <dt className="text-muted-foreground">Status</dt>
          <dd>
            <StatusBadge status={manager.status} />
          </dd>
          <dt className="text-muted-foreground">Password</dt>
          <dd className="flex flex-wrap items-center gap-3">
            <PasswordStatus invited={manager.status === "invited"} passwordSetAt={manager.passwordSetAt} />
            {manager.status === "deactivated" ? null : (
              <SetPasswordDialog manager={{ id: manager.id, name: manager.fullName, email: manager.email }} />
            )}
          </dd>
          <dt className="text-muted-foreground">Last signed in</dt>
          <dd className="tabular-nums">
            {manager.lastSignInAt ? dateTime.format(new Date(manager.lastSignInAt)) : "Not yet"}
          </dd>
        </dl>
      </section>

      <section aria-labelledby="role" className="grid gap-4">
        <h2 id="role" className="text-lg font-semibold">
          Role and centres
        </h2>
        <EditManagerForm managerId={manager.id} title={manager.title} centreIds={manager.centreIds} centres={centres} />
      </section>

      {manager.status === "invited" ? (
        <section aria-labelledby="invitation" className="grid gap-3">
          <h2 id="invitation" className="text-lg font-semibold">
            Invitation
          </h2>
          <ResendInvitation managerId={manager.id} email={manager.email} />
        </section>
      ) : null}

      <section aria-labelledby="access" className="grid gap-3">
        <h2 id="access" className="text-lg font-semibold">
          Access
        </h2>
        <Panel className="p-5">
          <AccessToggle
            managerId={manager.id}
            name={manager.fullName}
            isActive={manager.status !== "deactivated"}
            isSelf={isSelf}
          />
        </Panel>
      </section>
    </div>
  );
}

export default function ManagerPage({ params, searchParams }: PageProps<"/admin/managers/[id]">) {
  return (
    <>
      <PageHeader title="Centre Manager" back={{ href: "/admin/managers", label: "Centre Managers" }} />
      <Suspense fallback={<FormSkeleton />}>
        <ManagerDetail params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
