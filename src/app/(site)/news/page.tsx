import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { SiteContainer } from "@/components/site/parts";
import { dateLabel } from "@/lib/dates";
import { STORIES } from "@/lib/demo/content";

export const metadata: Metadata = {
  title: "News and achievements",
  description: "Gradings, tournament results and school notices from HEIAN Karate School.",
};

export default function NewsPage() {
  const [lead, ...rest] = STORIES.filter((s) => s.state === "Published");
  return (
    <SiteContainer>
      <PageHead eyebrow="News" title="News and achievements" sub="Gradings, results and notices from all three centres." />
      {lead ? (
        <Link href={`/news/${lead.slug}`} className="group block">
          <Card stripe className="p-6 transition-colors group-hover:border-ink sm:p-8">
            <p className="text-sm text-warm">
              {lead.category} · {dateLabel(lead.published)}
            </p>
            <h2 className="type-display mt-2 text-4xl group-hover:text-vermilion sm:text-5xl">{lead.title}</h2>
            <p className="mt-3 max-w-[62ch] text-lg text-warm">{lead.excerpt}</p>
          </Card>
        </Link>
      ) : null}
      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {rest.map((story) => (
          <li key={story.slug}>
            <Link href={`/news/${story.slug}`} className="group block h-full">
              <Card className="h-full transition-colors group-hover:border-ink">
                <div className="flex items-center gap-2 text-sm text-warm">
                  <Pill tone={story.category === "Achievements" ? "good" : "neutral"}>{story.category}</Pill>
                  {dateLabel(story.published)}
                </div>
                <h2 className="type-display mt-2 text-[28px] group-hover:text-vermilion">{story.title}</h2>
                <p className="mt-1 text-warm">{story.excerpt}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </SiteContainer>
  );
}
