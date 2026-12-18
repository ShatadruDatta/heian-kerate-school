import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { AttendanceRegister } from "@/components/manager/register";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getAttendanceSession } from "@/lib/data/school";
import { dayLabel, timestampLabel } from "@/lib/dates";
import { formatTimeRange } from "@/lib/format";

export const metadata: Metadata = { title: "Register" };

type Props = PageProps<"/admin/attendance/[sessionId]">;

async function Register({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ sessionId }, query] = await Promise.all([params, searchParams]);
  const { session, batch } = await getAttendanceSession(sessionId);
  const students = session.attendance_records
    .filter((r) => r.student)
    .map((r) => ({ studentId: r.student!.id, name: r.student!.full_name, code: r.student!.student_code, medical: null, status: r.status }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Register"
        sub={`${batch.centre.name} · ${batch.name} · ${dayLabel(session.session_date)} · ${formatTimeRange(session.start_time, session.end_time)}`}
        back={{ href: "/admin/attendance", label: "Attendance" }}
      />
      {query.saved ? (
        <Alert variant="success" className="mb-5" role="status">
          <AlertDescription>Correction saved. It’s recorded in the audit history.</AlertDescription>
        </Alert>
      ) : (
        <p className="mb-4 text-sm text-warm">
          Saved {timestampLabel(session.saved_at)}. As Super Admin you can correct any register; every change is audited.
        </p>
      )}
      <AttendanceRegister
        key={session.saved_at ?? "x"}
        batchId={batch.id}
        date={session.session_date}
        start={session.start_time.slice(0, 5)}
        students={students}
        saved
        savedPath="/admin/attendance"
        aboveTabs={false}
      />
    </>
  );
}

export default function AdminRegisterPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={8} />}>
      <Register params={params} searchParams={searchParams} />
    </Suspense>
  );
}
