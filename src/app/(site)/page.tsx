import Link from "next/link";
import { ButtonLink, TextLink } from "@/components/dojo/actions";
import { Card, Section } from "@/components/dojo/blocks";
import { SiteContainer, SplitFeature } from "@/components/site/parts";
import { Timetable, timetableRows } from "@/components/site/timetable";
import { getWebsiteData, websiteToday } from "@/lib/data/public";
import { dateLabel, dayLabel } from "@/lib/dates";
import { STORIES } from "@/lib/demo/content";
import { upcomingEvents } from "@/lib/demo/events";

const ADMISSION_STEPS = [
  { title: "Choose a centre and batch", body: "Pick the class time that suits your child's age and your week." },
  { title: "Apply online", body: "Student details, a guardian's mobile number, medical information and two documents." },
  { title: "Pay the admission fee", body: "₹1,500 by UPI, card or net banking. Your receipt arrives straight away." },
  { title: "Start training", body: "The office confirms the place and your child joins the next class." },
];

export default async function HomePage() {
  const [{ centres, unavailable }, today] = await Promise.all([getWebsiteData(), websiteToday()]);
  const [nextEvent, secondEvent] = upcomingEvents(today);
  const latestNews = STORIES.filter((s) => s.state === "Published").slice(0, 3);

  return (
    <SiteContainer className="grid gap-5 sm:gap-6">
      <SplitFeature eyebrow="Kolkata · Three training centres" title="HEIAN Karate School" display priority>
        <p className="max-w-[46ch] text-[17px]">
          Traditional Shotokan karate for children and young people. Find a class that fits your family.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <ButtonLink href="/centres">Find a centre</ButtonLink>
          <ButtonLink href="/admissions" variant="outline">
            Apply for admission
          </ButtonLink>
        </div>
      </SplitFeature>

      <div className="grid gap-3.5 md:grid-cols-3">
        <Link href="/centres" className="group">
          <Card stripe className="h-full transition-colors group-hover:border-ink">
            <p className="text-[13px] text-warm">Centres</p>
            <h2 className="type-display mt-1 text-[28px]">Find your dojo</h2>
            <p className="mt-1 text-sm text-warm">Dum Dum, Lake Town and Salt Lake: locations and training days.</p>
          </Card>
        </Link>
        {nextEvent ? (
          <Link href={`/events/${nextEvent.slug}`} className="group">
            <Card stripe className="h-full transition-colors group-hover:border-ink">
              <p className="text-[13px] text-warm">{nextEvent.kind} · {dayLabel(nextEvent.date)}</p>
              <h2 className="type-display mt-1 text-[28px]">{nextEvent.title}</h2>
              <p className="mt-1 text-sm text-warm">{nextEvent.venue}</p>
            </Card>
          </Link>
        ) : null}
        {secondEvent ? (
          <Link href={`/events/${secondEvent.slug}`} className="group">
            <Card stripe className="h-full transition-colors group-hover:border-ink">
              <p className="text-[13px] text-warm">{secondEvent.kind} · {dayLabel(secondEvent.date)}</p>
              <h2 className="type-display mt-1 text-[28px]">{secondEvent.title}</h2>
              <p className="mt-1 text-sm text-warm">View the tournament calendar</p>
            </Card>
          </Link>
        ) : null}
      </div>

      <Section
        title="Weekly timetable"
        description="Every batch at every centre. Classes run all year except public holidays."
        actions={<ButtonLink href="/classes" variant="outline" size="sm">Filter by day</ButtonLink>}
        flush
      >
        <Timetable rows={timetableRows(centres)} unavailable={unavailable} />
      </Section>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Section title="How admission works">
          <ol className="grid gap-4 sm:grid-cols-2">
            {ADMISSION_STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-3.5">
                <span className="type-display flex size-9 shrink-0 items-center justify-center rounded-full bg-ink text-lg text-ivory">
                  {index + 1}
                </span>
                <span>
                  <span className="block font-bold">{step.title}</span>
                  <span className="mt-0.5 block text-sm text-warm">{step.body}</span>
                </span>
              </li>
            ))}
          </ol>
          <ButtonLink href="/admissions" className="mt-6">
            Start an application
          </ButtonLink>
        </Section>
        <Section title="School news" actions={<TextLink href="/news" className="text-sm">All news</TextLink>}>
          <ul className="divide-y divide-washi">
            {latestNews.map((story) => (
              <li key={story.slug} className="py-3 first:pt-0">
                <p className="text-xs font-semibold text-warm">
                  {story.category} · {dateLabel(story.published)}
                </p>
                <Link href={`/news/${story.slug}`} className="mt-0.5 block font-bold hover:text-vermilion">
                  {story.title}
                </Link>
                <p className="mt-0.5 text-sm text-warm">{story.excerpt}</p>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </SiteContainer>
  );
}
