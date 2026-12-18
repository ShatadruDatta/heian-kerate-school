import { weekdayShort } from "@/lib/validation/admin";

/** "17:30:00" or "17:30" -> "17:30" (24-hour, as printed on the timetable). */
export function formatTime(value: string): string {
  return value.slice(0, 5);
}

/** "17:00–18:00" */
export function formatTimeRange(start: string, end: string): string {
  return `${formatTime(start)}–${formatTime(end)}`;
}

type Slot = { weekday: number; start_time: string; end_time: string };

/** Groups days that share a time: "Tue & Thu 17:00–18:00; Sat 09:00–10:30". */
export function summarizeSchedule(slots: Slot[]): string {
  if (slots.length === 0) return "No class times yet";
  const groups = new Map<string, number[]>();
  for (const slot of [...slots].sort((a, b) => a.weekday - b.weekday)) {
    const key = `${slot.start_time.slice(0, 5)}|${slot.end_time.slice(0, 5)}`;
    groups.set(key, [...(groups.get(key) ?? []), slot.weekday]);
  }
  return [...groups.entries()]
    .map(([key, days]) => {
      const [start, end] = key.split("|");
      return `${joinDays(days)} ${formatTimeRange(start, end)}`;
    })
    .join("; ");
}

/** [2, 4] -> "Tue & Thu"; [1, 3, 5] -> "Mon, Wed & Fri" */
export function joinDays(days: number[]): string {
  const names = [...new Set(days)].sort((a, b) => a - b).map((d) => weekdayShort[d - 1]);
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} & ${names.at(-1)}`;
}

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** 12800 -> "₹12,800" (Indian digit grouping). */
export function formatINR(amount: number): string {
  return `${amount < 0 ? "−" : ""}₹${inr.format(Math.abs(amount))}`;
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** "+919000000001" -> "+91 90000 00001" */
export function formatPhone(e164: string | null | undefined): string {
  if (!e164) return "—";
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

/** "+919000048120" -> "••••• 48120" */
export function maskPhone(e164: string | null | undefined): string {
  if (!e164) return "—";
  return `••••• ${e164.slice(-5)}`;
}

/** "Subhajit Sen" -> "S. Sen" */
export function shortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0][0]}. ${parts.slice(1).join(" ")}` : fullName;
}

export function percent(part: number, whole: number): string {
  return whole === 0 ? "—" : `${Math.round((part / whole) * 100)}%`;
}
