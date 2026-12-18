import type { Metadata } from "next";
import { Card, EmptyState, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { SiteContainer } from "@/components/site/parts";
import { getWebsiteData } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Instructors",
  description: "The instructors who teach at HEIAN Karate School centres.",
};

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");
}

export default async function InstructorsPage() {
  const { instructors, unavailable } = await getWebsiteData();
  return (
    <SiteContainer>
      <PageHead eyebrow="Instructors" title="Who teaches your child" sub="Each centre has its own instructor, who also manages the centre’s registers and gradings." />
      {instructors.length === 0 ? (
        <Section>
          <EmptyState title={unavailable ? "Instructor details aren’t available right now" : "Instructor profiles are coming soon"} />
        </Section>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {instructors.map((person) => (
            <Card key={person.id} as="li" stripe className="p-6">
              <div className="flex items-center gap-4">
                <span aria-hidden className="type-display grid size-16 shrink-0 place-items-center rounded-full bg-ink text-2xl text-ivory">
                  {initials(person.name)}
                </span>
                <div>
                  <h2 className="type-display text-[28px] leading-none">{person.name}</h2>
                  <p className="mt-1 text-sm font-semibold text-vermilion">{[person.rank, person.title].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              {person.bio ? <p className="mt-4 text-warm">{person.bio}</p> : null}
              <dl className="mt-4 grid gap-2 text-sm">
                {person.qualifications ? (
                  <div>
                    <dt className="text-warm">Qualifications</dt>
                    <dd className="font-semibold">{person.qualifications}</dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-warm">Teaches at</dt>
                  <dd className="font-semibold">{person.centres.join(", ") || "—"}</dd>
                </div>
              </dl>
            </Card>
          ))}
        </ul>
      )}
    </SiteContainer>
  );
}
