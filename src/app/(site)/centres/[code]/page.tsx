import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink, TextLink } from "@/components/dojo/actions";
import { Facts, PageSkeleton, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { DataTable } from "@/components/dojo/table";
import { DojoPhoto, SiteContainer } from "@/components/site/parts";
import { centreSlug, getWebsiteData } from "@/lib/data/public";
import { formatPhone, formatTimeRange, joinDays, shortName } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/centres/[code]">): Promise<Metadata> {
  const { code } = await params;
  const { centres } = await getWebsiteData();
  const centre = centres.find((c) => centreSlug(c.code) === code);
  return centre
    ? { title: `${centre.name} centre`, description: `Karate classes at ${centre.name}, ${centre.city}: batches, timings and directions.` }
    : { title: "Centre" };
}

async function CentreDetail({ params }: { params: PageProps<"/centres/[code]">["params"] }) {
  const { code } = await params;
  const { centres } = await getWebsiteData();
  const centre = centres.find((c) => centreSlug(c.code) === code);
  if (!centre) notFound();
  const days = Array.from(new Set(centre.batches.flatMap((b) => b.slots.map((s) => s.weekday)))).sort();
  const slots = centre.batches.flatMap((batch) => {
    const byTime = new Map<string, { days: number[]; start: string; end: string }>();
    for (const s of batch.slots) {
      const key = `${s.start_time}|${s.end_time}`;
      const entry = byTime.get(key) ?? { days: [], start: s.start_time, end: s.end_time };
      entry.days.push(s.weekday);
      byTime.set(key, entry);
    }
    return [...byTime.values()].map((t) => ({ ...t, batch }));
  });

  return (
    <>
      <PageHead
        eyebrow="Training centre"
        title={`${centre.name} dojo`}
        sub={`${centre.city} · ${days.length ? joinDays(days) : "Timetable to be announced"}`}
        back={{ href: "/centres", label: "All centres" }}
      />
      <section className="grid overflow-hidden rounded-xl border border-washi bg-ivory lg:grid-cols-[1fr_1.15fr]">
        <div className="flex flex-col p-6 sm:p-8">
          <Facts
            columns={1}
            items={[
              { label: "Address", value: [centre.address, centre.city, centre.pincode].filter(Boolean).join(", ") },
              { label: "Phone", value: formatPhone(centre.phone) },
              { label: "Email", value: centre.email ?? "—" },
              {
                label: "Directions",
                value: centre.mapUrl ? (
                  <TextLink href={centre.mapUrl} target="_blank" rel="noreferrer">
                    Open in Google Maps
                  </TextLink>
                ) : (
                  "—"
                ),
              },
            ]}
          />
          <div className="mt-auto flex flex-wrap gap-2.5 pt-6">
            <ButtonLink href={`/admissions?centre=${centreSlug(centre.code)}`}>Apply for this centre</ButtonLink>
            <ButtonLink href="/contact" variant="outline">
              Contact the school
            </ButtonLink>
          </div>
        </div>
        <DojoPhoto className="min-h-[240px]" priority />
      </section>
      <Section title="Batches" className="mt-5" flush>
        <DataTable
          rows={slots}
          rowKey={(row) => `${row.batch.id}-${row.start}`}
          empty={<p className="pb-3 text-warm">No batches are open yet.</p>}
          columns={[
            { header: "Batch", cell: (row) => row.batch.name },
            { header: "Days", cell: (row) => joinDays(row.days) },
            { header: "Time", cell: (row) => <span className="tabular-nums">{formatTimeRange(row.start, row.end)}</span> },
            { header: "Ages", cell: (row) => row.batch.ageGroup ?? "—", hide: "sm" },
            { header: "Level", cell: (row) => row.batch.skillLevel ?? "—", hide: "lg" },
            { header: "Instructor", cell: (row) => (row.batch.instructor ? shortName(row.batch.instructor) : "—"), hide: "md" },
          ]}
        />
      </Section>
    </>
  );
}

export default function CentrePage({ params }: PageProps<"/centres/[code]">) {
  return (
    <SiteContainer>
      <Suspense fallback={<PageSkeleton tiles={0} rows={4} />}>
        <CentreDetail params={params} />
      </Suspense>
    </SiteContainer>
  );
}
