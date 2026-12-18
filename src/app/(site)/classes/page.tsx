import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton, Section } from "@/components/dojo/blocks";
import { FilterBar, FilterSelect } from "@/components/dojo/filters";
import { PageHead } from "@/components/dojo/page-head";
import { SiteContainer } from "@/components/site/parts";
import { Timetable, timetableRows } from "@/components/site/timetable";
import { centreSlug, getWebsiteData } from "@/lib/data/public";
import { weekdayNames } from "@/lib/validation/admin";

export const metadata: Metadata = {
  title: "Class timetable",
  description: "Every karate batch at every HEIAN centre, by day and time.",
};

async function Classes({ searchParams }: { searchParams: PageProps<"/classes">["searchParams"] }) {
  const query = await searchParams;
  const centre = typeof query.centre === "string" ? query.centre : undefined;
  const day = typeof query.day === "string" ? Number(query.day) : undefined;
  const { centres, unavailable } = await getWebsiteData();
  const rows = timetableRows(centres, { centre, day: day && day >= 1 && day <= 7 ? day : undefined });

  return (
    <>
      <FilterBar action="/classes">
        <FilterSelect
          name="centre"
          label="Centre"
          allLabel="All centres"
          value={centre}
          options={centres.map((c) => ({ value: centreSlug(c.code), label: c.name }))}
        />
        <FilterSelect
          name="day"
          label="Day"
          allLabel="Any day"
          value={day ? String(day) : undefined}
          options={weekdayNames.map((name, i) => ({ value: String(i + 1), label: name }))}
        />
      </FilterBar>
      <Section flush className="pt-1">
        <Timetable rows={rows} unavailable={unavailable} />
      </Section>
    </>
  );
}

export default function ClassesPage({ searchParams }: PageProps<"/classes">) {
  return (
    <SiteContainer>
      <PageHead
        eyebrow="Classes"
        title="Class timetable"
        sub="Batches are grouped by age and grade. Classes run all year except public holidays."
      />
      <Suspense fallback={<PageSkeleton tiles={0} rows={5} />}>
        <Classes searchParams={searchParams} />
      </Suspense>
    </SiteContainer>
  );
}
