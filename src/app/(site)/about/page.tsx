import type { Metadata } from "next";
import { ButtonLink } from "@/components/dojo/actions";
import { BeltSwatch } from "@/components/dojo/belt";
import { Card, Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { DataTable } from "@/components/dojo/table";
import { SiteContainer, SplitFeature } from "@/components/site/parts";
import { BELTS } from "@/lib/demo/belts";

export const metadata: Metadata = {
  title: "About the school",
  description: "Traditional Shotokan karate for children and young people at three Kolkata centres.",
};

const PILLARS = [
  { title: "Kihon", body: "Basics first: stances, blocks, strikes and kicks, repeated until they are sharp and safe." },
  { title: "Kata", body: "Set forms practised as a group. They build memory, balance and calm concentration." },
  { title: "Kumite", body: "Controlled partner work, introduced gradually and always supervised, with no contact to the head for juniors." },
];

const PROMISES = [
  { title: "Small batches", body: "At most 30 students a class, so instructors know every child by name." },
  { title: "Progress you can see", body: "Attendance, belt gradings and fees are all in the Student portal, updated after every class." },
  { title: "Safety first", body: "Medical details are on file for every student, and instructors hold first-aid certificates." },
];

export default function AboutPage() {
  return (
    <SiteContainer className="grid gap-5 sm:gap-6">
      <PageHead eyebrow="About the school" title="Discipline, respect and steady progress" className="mb-0 sm:mb-0" />
      <SplitFeature eyebrow="Shotokan karate" title="How we train" photoPosition="40% center">
        <p className="max-w-[52ch]">
          Every class starts and ends with a bow. In between, students work on the three parts of Shotokan karate at a pace
          that suits their age and grade.
        </p>
        <ul className="grid gap-3">
          {PILLARS.map((p) => (
            <li key={p.title}>
              <span className="font-bold text-ink">{p.title}. </span>
              {p.body}
            </li>
          ))}
        </ul>
      </SplitFeature>

      <div className="grid gap-3.5 md:grid-cols-3">
        {PROMISES.map((p) => (
          <Card key={p.title} stripe>
            <h2 className="type-display text-[26px]">{p.title}</h2>
            <p className="mt-1 text-warm">{p.body}</p>
          </Card>
        ))}
      </div>

      <Section
        title="The grading system"
        description="Students grade twice a year, in June and December, once they have trained long enough at their current belt."
        flush
      >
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
            { header: "Minimum training at the previous belt", cell: (b) => (b.minMonths ? `${b.minMonths} months` : "Starting grade") },
          ]}
        />
      </Section>

      <Card className="flex flex-wrap items-center justify-between gap-4 bg-ink text-ivory">
        <div>
          <h2 className="type-display text-3xl">Come and watch a class</h2>
          <p className="mt-1 text-washi">Visitors are welcome at any centre. Call the office and we’ll suggest a good day.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href="/centres">Find a centre</ButtonLink>
          <ButtonLink href="/contact" variant="outline" className="border-ivory text-ivory hover:bg-ivory hover:text-ink">
            Contact the office
          </ButtonLink>
        </div>
      </Card>
    </SiteContainer>
  );
}
