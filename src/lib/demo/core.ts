/**
 * Shared helpers for the demo dataset: modules that have no database tables yet (fees, belts,
 * events, notices, content) are generated deterministically from the real student records, so
 * the same student always shows the same figures on every screen.
 */

export type StudentRef = {
  id: string;
  code: string | null;
  name: string;
  dob: string;
  centre: string | null;
  centreCode: string | null;
  batch: string | null;
  /** For the Batch filter: batch names repeat across centres, ids don't. */
  batchId: string | null;
  admittedOn: string | null;
};

/** FNV-1a: a small, stable string hash. */
export function hash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function pick<T>(seed: string, list: readonly T[]): T {
  return list[hash(seed) % list.length];
}

/** Sequence number from a student code: "HKS-2026-00017" -> 17. */
export function codeNumber(code: string | null): number {
  const n = Number(code?.slice(-5));
  return Number.isFinite(n) ? n : 0;
}

/** Overrides for the named demo students (see supabase/demo/demo-data.sql). */
export const NAMED = {
  aarush: "HKS-2026-00005",
  nayan: "HKS-2026-00017",
  ishita: "HKS-2026-00023",
  maya: "HKS-2026-00031",
  tara: "HKS-2026-00042",
  taraDas: "HKS-2026-00058",
  riddhi: "HKS-2026-00064",
} as const;
