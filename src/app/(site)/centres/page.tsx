import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/dojo/actions";
import { Card, EmptyState, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { DojoPhoto, SiteContainer } from "@/components/site/parts";
import { centreSlug, getWebsiteData } from "@/lib/data/public";
import { formatPhone, joinDays } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = {
  title: "Centres",
  description: "HEIAN Karate School training centres in Dum Dum, Lake Town and Salt Lake, Kolkata.",
};

const crops = ["70% center", "40% center", "85% center"];

export default async function CentresPage() {
  const { centres, unavailable } = await getWebsiteData();
  return (
    <SiteContainer>
      <PageHead eyebrow="Training centres" title="Find your dojo" sub="Three centres in north and east Kolkata. Each one runs its own batches through the week." />
      {centres.length === 0 ? (
        <Section>
          <EmptyState title={unavailable ? "Centre details aren’t available right now" : "No centres are open for admission"}>
            Please call the office on {formatPhone(SCHOOL.phone)}.
          </EmptyState>
        </Section>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {centres.map((centre, index) => {
            const days = Array.from(new Set(centre.batches.flatMap((b) => b.slots.map((s) => s.weekday)))).sort();
            return (
              <Card key={centre.id} as="li" className="flex flex-col overflow-hidden p-0">
                <DojoPhoto position={crops[index % crops.length]} className="h-44" sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" alt="" />
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="type-display text-3xl">
                    <Link href={`/centres/${centreSlug(centre.code)}`} className="hover:text-vermilion">
                      {centre.name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-warm">{[centre.address, centre.city, centre.pincode].filter(Boolean).join(", ")}</p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <dt className="text-warm">Training days</dt>
                      <dd className="font-bold">{days.length ? joinDays(days) : "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-warm">Batches</dt>
                      <dd className="font-bold">{centre.batches.map((b) => b.name).join(", ") || "—"}</dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex flex-wrap gap-2.5 pt-5">
                    <ButtonLink href={`/centres/${centreSlug(centre.code)}`} size="sm">
                      Timetable and directions
                    </ButtonLink>
                    <ButtonLink href={`/admissions?centre=${centreSlug(centre.code)}`} variant="outline" size="sm">
                      Apply here
                    </ButtonLink>
                  </div>
                </div>
              </Card>
            );
          })}
        </ul>
      )}
    </SiteContainer>
  );
}
