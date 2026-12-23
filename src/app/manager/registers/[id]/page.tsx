import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { Facts, PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getSavedRegister } from "@/lib/data/manager";
import { dayLabel, timestampLabel } from "@/lib/dates";
import { formatTimeRange, percent } from "@/lib/format";

export const metadata: Metadata = { title: "Saved register" };

type Props = PageProps<"/manager/registers/[id]">;

async function SavedRegister({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { session, batch, records, editable } = await getSavedRegister(id);
  const present = records.filter((r) => r.status === "present").length;
  const start = session.start_time.slice(0, 5);

  return (
    <>
      <PageHead
        eyebrow="Attendance portal"
        title="Saved register"
        sub={`${batch.name} · ${batch.centre.name} · ${dayLabel(session.session_date)}`}
        back={{ href: "/manager/registers", label: "Attendance Details" }}
        actions={
          editable ? (
            <ButtonLink href={`/manager/register/${batch.id}?date=${session.session_date}&start=${start}`} variant="outline">
              Correct register
            </ButtonLink>
          ) : null
        }
      />
      {query.saved ? (
        <Alert variant="success" className="mb-5" role="status">
          <AlertDescription>
            Register saved. Families see the attendance in the Student portal straight away.
          </AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-[1fr_1.6fr]">
        <Section title="Summary">
          <Facts
            columns={1}
            items={[
              { label: "Class", value: `${formatTimeRange(session.start_time, session.end_time)}` },
              { label: "Present", value: `${present} of ${records.length} (${percent(present, records.length)})` },
              { label: "Saved", value: timestampLabel(session.saved_at) },
              {
                label: "Corrections",
                value: editable ? "Open until midnight tomorrow" : "Closed: ask the Super Admin",
              },
            ]}
          />
        </Section>
        <Section title="Students" flush>
          <DataTable
            rows={records}
            rowKey={(r) => r.id}
            columns={[
              { header: "Student", cell: (r) => r.name },
              { header: "ID", cell: (r) => <span className="tabular-nums">{r.code}</span>, hide: "sm" },
              {
                header: "Status",
                cell: (r) => <Pill tone={r.status === "present" ? "good" : "bad"}>{r.status === "present" ? "Present" : "Absent"}</Pill>,
              },
            ]}
          />
        </Section>
      </div>
    </>
  );
}

export default function SavedRegisterPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={8} />}>
      <SavedRegister params={params} searchParams={searchParams} />
    </Suspense>
  );
}
