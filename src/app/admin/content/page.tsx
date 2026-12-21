import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/dojo/actions";
import { Section, Skeleton } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill, SampleData } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { dateLabel } from "@/lib/dates";
import { STORIES } from "@/lib/demo/content";
import { GallerySection } from "./gallery-section";

export const metadata: Metadata = { title: "Website content" };

const PAGES = [
  { title: "Home", href: "/", updated: "2026-12-16" },
  { title: "About the school", href: "/about", updated: "2026-12-01" },
  { title: "Privacy policy", href: "/privacy", updated: "2026-12-18" },
  { title: "Terms of use", href: "/terms", updated: "2026-12-18" },
  { title: "Refund policy", href: "/refund-policy", updated: "2026-12-18" },
];

export default function ContentPage({ searchParams }: PageProps<"/admin/content">) {
  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Website content"
        sub="News, gallery and page text. Centres, class times and instructors come straight from the school records."
        actions={<ButtonLink href="/admin/content/new">New story</ButtonLink>}
      />
      <Section title="News and achievements" description={<SampleData />} flush>
        <DataTable
          rows={STORIES}
          rowKey={(s) => s.slug}
          columns={[
            { header: "Title", cell: (s) => (s.state === "Published" ? <Link href={`/news/${s.slug}`} className="hover:text-vermilion hover:underline">{s.title}</Link> : s.title) },
            { header: "Category", cell: (s) => s.category, hide: "sm" },
            { header: "Date", cell: (s) => dateLabel(s.published), hide: "md" },
            { header: "Status", cell: (s) => <Pill tone={s.state === "Published" ? "good" : "neutral"}>{s.state}</Pill> },
          ]}
        />
      </Section>
      <div className="mt-5 grid gap-5">
        <Suspense fallback={<GallerySkeleton />}>
          <GallerySection searchParams={searchParams} />
        </Suspense>
        <Section title="Pages" description={<SampleData />} flush>
          <DataTable
            rows={PAGES}
            rowKey={(p) => p.href}
            columns={[
              { header: "Page", cell: (p) => <Link href={p.href} className="hover:text-vermilion hover:underline">{p.title}</Link> },
              { header: "Updated", cell: (p) => dateLabel(p.updated) },
            ]}
          />
        </Section>
      </div>
    </>
  );
}

function GallerySkeleton() {
  return (
    <div className="grid gap-3 rounded-xl border border-washi bg-ivory p-4 sm:p-[22px]" aria-busy="true" aria-label="Loading the gallery">
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-4 w-3/4" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}
