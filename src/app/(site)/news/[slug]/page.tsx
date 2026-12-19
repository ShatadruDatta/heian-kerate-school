import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { PageSkeleton } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { DojoPhoto, Prose, SiteContainer } from "@/components/site/parts";
import { dateLabel } from "@/lib/dates";
import { STORIES, storyBySlug } from "@/lib/demo/content";

export function generateStaticParams() {
  return STORIES.filter((s) => s.state === "Published").map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/news/[slug]">): Promise<Metadata> {
  const story = storyBySlug((await params).slug);
  return story ? { title: story.title, description: story.excerpt } : { title: "News" };
}

async function StoryDetail({ params }: { params: PageProps<"/news/[slug]">["params"] }) {
  const story = storyBySlug((await params).slug);
  if (!story || story.state !== "Published") notFound();
  return (
    <>
      <PageHead
        eyebrow={story.category}
        title={story.title}
        sub={`Published ${dateLabel(story.published)}`}
        back={{ href: "/news", label: "All news" }}
      />
      <DojoPhoto className="aspect-[16/7] rounded-xl" sizes="(min-width: 1100px) 1100px, 100vw" alt="" />
      <Prose className="mt-6">
        <p className="!text-ink text-lg">{story.excerpt}</p>
        {story.body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </Prose>
      {story.category === "Examinations" ? (
        <ButtonLink href="/login?next=/portal/events" className="mt-6">
          Register in the Student portal
        </ButtonLink>
      ) : null}
    </>
  );
}

export default function StoryPage({ params }: PageProps<"/news/[slug]">) {
  return (
    <SiteContainer className="max-w-[1100px]">
      <Suspense fallback={<PageSkeleton tiles={0} rows={4} />}>
        <StoryDetail params={params} />
      </Suspense>
    </SiteContainer>
  );
}
