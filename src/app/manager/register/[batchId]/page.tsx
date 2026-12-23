import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { AttendanceRegister } from "@/components/manager/register";
import { getManagerScope, getRegister } from "@/lib/data/manager";
import { dayLabel } from "@/lib/dates";
import { formatTimeRange } from "@/lib/format";
import { occurrencesOn } from "@/lib/schedule";

export const metadata: Metadata = { title: "Mark attendance" };

type Props = PageProps<"/manager/register/[batchId]">;

async function Register({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ batchId }, query] = await Promise.all([params, searchParams]);
  const scope = await getManagerScope();
  const date = typeof query.date === "string" ? query.date : scope.today;
  const start = typeof query.start === "string" ? query.start : "";
  if (!start) {
    const batch = scope.batches.find((b) => b.id === batchId);
    const first = batch ? occurrencesOn(batch.slots, date)[0] : undefined;
    if (first) redirect(`/manager/register/${batchId}?${new URLSearchParams({ date, start: first.start })}`);
  }
  const { batch, slot, entries, session, editable } = await getRegister(batchId, date, start);

  return (
    <>
      <PageHead
        eyebrow="Attendance portal"
        title="Mark attendance"
        sub={`${batch.centre.name} · ${dayLabel(date)} · ${formatTimeRange(slot.start, slot.end)}`}
        back={{ href: "/manager", label: "Class Attendance" }}
      />
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="type-display text-2xl">{batch.name}</h2>
        <p className="text-sm text-warm">
          {entries.length} enrolled{session ? " · saved earlier" : ""}
        </p>
      </div>
      {entries.length ? (
        <AttendanceRegister
          key={session?.saved_at ?? "new"}
          batchId={batch.id}
          date={date}
          start={slot.start}
          students={entries}
          saved={Boolean(session)}
          readOnly={!editable}
        />
      ) : (
        <Section>
          <EmptyState title="No students enrolled">Nobody was enrolled in this batch on {dayLabel(date)}.</EmptyState>
        </Section>
      )}
    </>
  );
}

export default function RegisterPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={8} />}>
      <Register params={params} searchParams={searchParams} />
    </Suspense>
  );
}
