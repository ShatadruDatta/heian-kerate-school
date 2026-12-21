import { ageOn, type IsoDate } from "@/lib/dates";

export type SearchableStudent = {
  name: string;
  code: string | null;
  dob: IsoDate;
  centre: { name: string } | null;
  batch: { name: string } | null;
  guardian: { name: string; phone: string } | null;
};

/**
 * The admin Students search. Every word typed has to match something about the student: their
 * name, student ID, age, centre, batch, or their guardian's name or mobile. So "sen junior" finds
 * the Sens in Junior kata. A number of one or two digits is an age, so "12" finds 12-year-olds
 * rather than every ID and mobile number with a 12 in it. Mobile numbers match on digits alone,
 * typed with or without +91 and spaces: a spaced-out number of 8 or more digits is one mobile
 * number, so "90000 00003" doesn't also find student HKS-2026-00003.
 */
export function studentSearch(query: string | undefined, today: IsoDate): (student: SearchableStudent) => boolean {
  const words = (query ?? "")
    .toLowerCase()
    .replace(/\+?\d+(?:\s+\d+)+/g, (run) => (run.replace(/\D/g, "").length >= 8 ? run.replace(/\s+/g, "") : run))
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return () => true;
  return (s) => {
    const text = [s.name, s.code, s.centre?.name, s.batch?.name, s.guardian?.name].filter(Boolean).join("\n").toLowerCase();
    const phone = (s.guardian?.phone ?? "").replace(/\D/g, "");
    const age = String(ageOn(s.dob, today));
    return words.every((word) => {
      if (/^\d{1,2}$/.test(word)) return word === age;
      if (text.includes(word)) return true;
      const digits = word.replace(/[\s+\-()]/g, "");
      return /^\d+$/.test(digits) && phone.includes(digits);
    });
  };
}
