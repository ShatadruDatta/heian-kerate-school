import type { SchoolBatch } from "@/lib/data/school";

type Batch = Pick<SchoolBatch, "id" | "name" | "status" | "centre">;

/**
 * The Centre and Batch filters, which work as a pair (admin Students and Attendance pages).
 *
 * A batch belongs to one centre. A link with only a batch shows its centre too; the filter form
 * always sends `centre`, so "All centres" stays a choice. Changing the centre drops a batch from
 * another centre, so the list never filters to nothing by accident. With every centre shown, batch
 * names carry their centre ("Dum Dum · Foundation"), because several centres use the same names.
 */
export function centreAndBatch(batches: Batch[], centreParam: string | undefined, batchParam: string | undefined) {
  const picked = batches.find((b) => b.id === batchParam);
  const centre = (centreParam ?? picked?.centre.code.toLowerCase()) || undefined;
  const batch = picked && (!centre || picked.centre.code.toLowerCase() === centre) ? picked : undefined;
  const batchOptions = batches
    .filter((b) => !centre || b.centre.code.toLowerCase() === centre)
    .sort((a, b) => a.centre.name.localeCompare(b.centre.name) || a.name.localeCompare(b.name))
    .map((b) => ({
      value: b.id,
      label: `${centre ? "" : `${b.centre.name} · `}${b.name}${b.status === "active" ? "" : " (inactive)"}`,
    }));
  return { centre, batch, batchOptions };
}
