import { addDays, isoWeekday, type IsoDate } from "@/lib/dates";

export type WeeklySlot = { weekday: number; start_time: string; end_time: string };
export type Occurrence = { date: IsoDate; start: string; end: string };

/** Scheduled classes from `from` onwards (inclusive), skipping any that started before `afterTime` on that day. */
export function upcomingOccurrences(slots: WeeklySlot[], from: IsoDate, count: number, afterTime?: string): Occurrence[] {
  if (slots.length === 0) return [];
  const result: Occurrence[] = [];
  for (let offset = 0; offset < 70 && result.length < count; offset++) {
    const date = addDays(from, offset);
    const weekday = isoWeekday(date);
    for (const slot of [...slots].sort((a, b) => a.start_time.localeCompare(b.start_time))) {
      if (slot.weekday !== weekday) continue;
      if (offset === 0 && afterTime && slot.start_time.slice(0, 5) <= afterTime) continue;
      result.push({ date, start: slot.start_time.slice(0, 5), end: slot.end_time.slice(0, 5) });
      if (result.length === count) break;
    }
  }
  return result;
}

/** Classes that fall on one date. */
export function occurrencesOn(slots: WeeklySlot[], date: IsoDate): Occurrence[] {
  const weekday = isoWeekday(date);
  return slots
    .filter((slot) => slot.weekday === weekday)
    .map((slot) => ({ date, start: slot.start_time.slice(0, 5), end: slot.end_time.slice(0, 5) }))
    .sort((a, b) => a.start.localeCompare(b.start));
}
