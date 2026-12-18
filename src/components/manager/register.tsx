"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { HeartPulse } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ApiError } from "@/lib/http";
import { cn } from "@/lib/utils";

type Status = "present" | "absent";
export type RegisterStudent = { studentId: string; name: string; code: string | null; medical: string | null; status: Status | null };

/**
 * The training-floor register: one row per student with large Present / Absent buttons, a running
 * count, and a save bar that stays in reach of the thumb on phones.
 */
export function AttendanceRegister({
  batchId,
  date,
  start,
  students,
  saved,
  readOnly,
  savedPath = "/manager/registers",
  aboveTabs = true,
}: {
  batchId: string;
  date: string;
  start: string;
  students: RegisterStudent[];
  saved: boolean;
  readOnly?: boolean;
  /** The saved register opens at `${savedPath}/${sessionId}`. */
  savedPath?: string;
  /** On phones, keep the save bar above the bottom tab bar (Centre Manager area). */
  aboveTabs?: boolean;
}) {
  const router = useRouter();
  const [marks, setMarks] = useState<Record<string, Status | null>>(() =>
    Object.fromEntries(students.map((s) => [s.studentId, s.status])),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const counts = useMemo(() => {
    const values = Object.values(marks);
    return {
      present: values.filter((v) => v === "present").length,
      absent: values.filter((v) => v === "absent").length,
      unmarked: values.filter((v) => v === null).length,
    };
  }, [marks]);
  const changed = students.some((s) => marks[s.studentId] !== s.status);

  function mark(studentId: string, status: Status) {
    setMarks((current) => ({ ...current, [studentId]: status }));
    setError(null);
  }

  function markRestPresent() {
    setMarks((current) => Object.fromEntries(Object.entries(current).map(([id, v]) => [id, v ?? "present"])));
  }

  async function save() {
    if (counts.unmarked > 0) {
      setError(`Mark the ${counts.unmarked === 1 ? "last student" : `${counts.unmarked} remaining students`} before saving.`);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          batchId,
          date,
          start,
          records: students.map((s) => ({ studentId: s.studentId, status: marks[s.studentId] })),
        }),
      });
      const body = (await response.json().catch(() => ({}))) as Partial<ApiError> & { sessionId?: string };
      if (!response.ok || !body.sessionId) {
        setError(body.error ?? "The register wasn’t saved. Check the connection and try again.");
        setPending(false);
        return;
      }
      router.push(`${savedPath}/${body.sessionId}?saved=1`);
      router.refresh();
    } catch {
      setError("No connection. Your marks are still here: try saving again.");
      setPending(false);
    }
  }

  return (
    <div>
      {!readOnly && counts.unmarked > 0 ? (
        <div className="mb-3 flex justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={markRestPresent}>
            Mark the rest present
          </Button>
        </div>
      ) : null}
      <ul className="divide-y divide-washi rounded-xl border border-washi bg-ivory">
        {students.map((student) => {
          const value = marks[student.studentId];
          return (
            <li key={student.studentId} className="flex items-center gap-3 px-3 py-2.5 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-bold">
                  <span className="truncate">{student.name}</span>
                  {student.medical ? (
                    <HeartPulse className="size-4 shrink-0 text-vermilion" aria-label={`Medical note: ${student.medical}`} />
                  ) : null}
                </p>
                <p className="truncate text-xs text-warm tabular-nums">
                  {student.code}
                  {student.medical ? ` · ${student.medical}` : ""}
                </p>
              </div>
              <div role="radiogroup" aria-label={`${student.name}: attendance`} className="flex shrink-0 gap-1.5">
                {(["present", "absent"] as const).map((status) => {
                  const on = value === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={readOnly || pending}
                      onClick={() => mark(student.studentId, status)}
                      className={cn(
                        "h-11 w-[76px] rounded-md border text-sm font-bold transition-colors sm:w-24",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vermilion disabled:cursor-not-allowed",
                        !on && "border-input bg-field text-ink hover:border-ink",
                        on && status === "present" && "border-pine bg-pine text-ivory",
                        on && status === "absent" && "border-vermilion bg-vermilion text-ivory",
                      )}
                    >
                      {status === "present" ? "Present" : "Absent"}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>

      <div
        className={cn(
          "sticky z-30",
          aboveTabs ? "bottom-[calc(4rem+env(safe-area-inset-bottom))]" : "bottom-0",
          "-mx-4 mt-4 border-t border-washi bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:bottom-0 lg:mx-0 lg:rounded-xl lg:border lg:bg-ivory lg:px-5",
        )}
      >
        {error ? (
          <Alert variant="destructive" className="mb-3" role="alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="type-display text-xl tabular-nums" aria-live="polite">
            <span className="text-pine">{counts.present} present</span> · <span className="text-vermilion">{counts.absent} absent</span>
            {counts.unmarked ? <span className="text-warm"> · {counts.unmarked} to mark</span> : null}
          </p>
          {readOnly ? (
            <p className="text-sm font-semibold text-warm">This register is closed. The Super Admin can correct it.</p>
          ) : (
            <Button type="button" size="lg" onClick={save} disabled={pending || (saved && !changed)} className="min-w-40">
              {pending ? "Saving…" : saved ? (changed ? "Save changes" : "Saved") : "Save register"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
