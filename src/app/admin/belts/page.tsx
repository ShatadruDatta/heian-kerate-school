import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { BeltSwatch } from "@/components/dojo/belt";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { DataTable } from "@/components/dojo/table";
import { listSchoolStudents, toRef } from "@/lib/data/school";
import { BELTS, beltFor } from "@/lib/demo/belts";

export const metadata: Metadata = { title: "Belts and gradings" };

async function Belts() {
  const students = (await listSchoolStudents()).filter((s) => s.status === "active" && s.batch);
  const counts = new Map<string, number>();
  for (const s of students) {
    const b = beltFor(toRef(s));
    counts.set(b.key, (counts.get(b.key) ?? 0) + 1);
  }
  const max = Math.max(1, ...counts.values());
  return (
    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      <Section title="Belt ranks" flush>
        <DataTable
          rows={BELTS}
          rowKey={(b) => b.key}
          columns={[
            {
              header: "Belt",
              cell: (b) => (
                <span className="flex items-center gap-2.5">
                  <BeltSwatch belt={b} className="w-8" />
                  {b.name}
                </span>
              ),
            },
            { header: "Grade", cell: (b) => b.kyu },
            { header: "Minimum time", cell: (b) => (b.minMonths ? `${b.minMonths} months` : "Starting grade"), hide: "sm" },
            { header: "Students", cell: (b) => counts.get(b.key) ?? 0, align: "right" },
          ]}
        />
      </Section>
      <Section title="Students by belt">
        <ul className="grid gap-2">
          {BELTS.map((b) => (
            <li key={b.key} className="grid grid-cols-[72px_1fr_32px] items-center gap-3 text-sm">
              <span className="font-semibold">{b.name}</span>
              <span className="h-3 overflow-hidden rounded-sm bg-sand">
                <span className="block h-full" style={{ width: `${((counts.get(b.key) ?? 0) / max) * 100}%`, background: b.key === "white" ? "#D9CABB" : b.color }} />
              </span>
              <span className="text-right tabular-nums">{counts.get(b.key) ?? 0}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-warm">A grade is awarded when the Super Admin approves the examination results.</p>
        <ButtonLink href="/admin/examinations" variant="outline" size="sm" className="mt-4">
          Examinations
        </ButtonLink>
      </Section>
    </div>
  );
}

export default function BeltsPage() {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Belts and gradings" sub="The grading syllabus and where every active student stands." sample />
      <Suspense fallback={<PageSkeleton tiles={0} rows={8} />}>
        <Belts />
      </Suspense>
    </>
  );
}
