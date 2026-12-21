import "server-only";
import { getAdminScope, listAttendance, listLedgers, listSchoolBatches, listSchoolStudents } from "@/lib/data/school";
import { addMonths, daysBetween, shortMonthLabel } from "@/lib/dates";
import { attendanceRange } from "./range";
import type { SchoolReports } from "./types";

/**
 * The figures on the Reports page, built once so the page and every export (Excel, CSV, PDF)
 * always say the same thing. `dates` are the page's ?from= and ?to=, which change only the
 * attendance report.
 */
export async function buildReports(dates: { from?: unknown; to?: unknown } = {}): Promise<SchoolReports> {
  const { today } = await getAdminScope();
  const range = attendanceRange(dates.from, dates.to, today);
  const [students, ledgers, { centres, batches }, recent] = await Promise.all([
    listSchoolStudents(),
    listLedgers(),
    listSchoolBatches(),
    listAttendance({ days: daysBetween(range.from, today) + 1 }),
  ]);
  const attendance = { sessions: recent.sessions.filter((s) => s.date <= range.to) };
  const active = students.filter((s) => s.status === "active");
  const tally = (sessions: typeof attendance.sessions) => ({
    registers: sessions.length,
    present: sessions.reduce((n, s) => n + s.present, 0),
    marked: sessions.reduce((n, s) => n + s.present + s.absent, 0),
  });

  // Each centre's total, then its batches. A batch is listed while it runs, or if it has
  // registers in the period after closing.
  const byCentre = centres.flatMap((c) => {
    const centreSessions = attendance.sessions.filter((s) => s.batch.centre.id === c.id);
    const centreBatches = batches
      .filter((b) => b.centre.id === c.id)
      .map((b) => ({ batch: b, sessions: centreSessions.filter((s) => s.batch.id === b.id) }))
      .filter(({ batch, sessions }) => batch.status === "active" || sessions.length > 0)
      .sort((a, b) => a.batch.name.localeCompare(b.batch.name));
    return [
      { kind: "centre" as const, centre: c.name, batch: null, students: active.filter((s) => s.centre?.id === c.id).length, ...tally(centreSessions) },
      ...centreBatches.map(({ batch, sessions }) => ({
        kind: "batch" as const,
        centre: c.name,
        batch: batch.name,
        inactive: batch.status !== "active",
        students: active.filter((s) => s.batch?.id === batch.id).length,
        ...tally(sessions),
      })),
    ];
  });

  const months = [5, 4, 3, 2, 1, 0].map((n) => addMonths(`${today.slice(0, 7)}-01`, -n).slice(0, 7));
  const invoices = ledgers.flatMap((l) => l.invoices);
  return {
    today,
    attendanceFrom: range.from,
    attendanceTo: range.to,
    attendanceCustom: range.custom,
    attendance: byCentre,
    admissions: months.map((m) => ({ month: m, label: shortMonthLabel(m), students: students.filter((s) => s.admittedOn?.startsWith(m)).length })),
    collections: months.map((m) => {
      const issued = invoices.filter((i) => i.period === m);
      const paid = issued.filter((i) => i.status === "paid");
      return { month: m, label: shortMonthLabel(m), collected: paid.reduce((n, i) => n + i.total, 0), paid: paid.length, issued: issued.length };
    }),
  };
}
