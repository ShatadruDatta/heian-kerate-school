import Link from "next/link";
import { EmptyState } from "@/components/dojo/blocks";
import { DataTable } from "@/components/dojo/table";
import { centreSlug, type WebsiteCentre } from "@/lib/data/public";
import { formatTimeRange, joinDays, shortName } from "@/lib/format";

export type TimetableRow = {
  key: string;
  centre: WebsiteCentre;
  batch: string;
  days: number[];
  start: string;
  end: string;
  ages: string | null;
  instructor: string | null;
};

/** One row per batch and time: "Tue & Thu 17:00–18:00". `batchId` narrows to one batch. */
export function timetableRows(centres: WebsiteCentre[], filter?: { centre?: string; batchId?: string; day?: number }): TimetableRow[] {
  const rows: TimetableRow[] = [];
  for (const centre of centres) {
    if (filter?.centre && centreSlug(centre.code) !== filter.centre) continue;
    for (const batch of centre.batches) {
      if (filter?.batchId && batch.id !== filter.batchId) continue;
      const byTime = new Map<string, { days: number[]; start: string; end: string }>();
      for (const slot of batch.slots) {
        const key = `${slot.start_time}|${slot.end_time}`;
        const entry = byTime.get(key) ?? { days: [], start: slot.start_time, end: slot.end_time };
        entry.days.push(slot.weekday);
        byTime.set(key, entry);
      }
      for (const [key, entry] of byTime) {
        if (filter?.day && !entry.days.includes(filter.day)) continue;
        rows.push({
          key: `${batch.id}-${key}`,
          centre,
          batch: batch.name,
          days: entry.days,
          start: entry.start,
          end: entry.end,
          ages: batch.ageGroup,
          instructor: batch.instructor,
        });
      }
    }
  }
  return rows;
}

export function Timetable({ rows, unavailable }: { rows: TimetableRow[]; unavailable?: boolean }) {
  return (
    <DataTable
      caption="Weekly timetable"
      rows={rows}
      rowKey={(row) => row.key}
      empty={
        <EmptyState title={unavailable ? "The timetable isn't available right now" : "No classes match"}>
          {unavailable ? "Please try again in a few minutes, or call the office on +91 90000 10001." : "Try another centre, batch or day."}
        </EmptyState>
      }
      columns={[
        {
          header: "Centre",
          cell: (row) => (
            <Link href={`/centres/${centreSlug(row.centre.code)}`} className="hover:text-vermilion hover:underline">
              {row.centre.name}
            </Link>
          ),
        },
        { header: "Training days", cell: (row) => joinDays(row.days) },
        { header: "Time", cell: (row) => <span className="tabular-nums">{formatTimeRange(row.start, row.end)}</span> },
        { header: "Batch", cell: (row) => row.batch },
        { header: "Ages", cell: (row) => row.ages ?? "—", hide: "md" },
        { header: "Instructor", cell: (row) => (row.instructor ? shortName(row.instructor) : "—"), hide: "lg" },
      ]}
    />
  );
}
