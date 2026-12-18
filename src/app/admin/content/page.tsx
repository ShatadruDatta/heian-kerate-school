import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/dojo/actions";
import { Section } from "@/components/dojo/blocks";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { dateLabel } from "@/lib/dates";
import { GALLERY, STORIES } from "@/lib/demo/content";

export const metadata: Metadata = { title: "Website content" };

const PAGES = [
  { title: "Home", href: "/", updated: "2026-12-16" },
  { title: "About the school", href: "/about", updated: "2026-12-01" },
  { title: "Privacy policy", href: "/privacy", updated: "2026-12-18" },
  { title: "Terms of use", href: "/terms", updated: "2026-12-18" },
  { title: "Refund policy", href: "/refund-policy", updated: "2026-12-18" },
];

export default function ContentPage() {
  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title="Website content"
        sub="News, gallery and page text. Centres, class times and instructors come straight from the school records."
        actions={<ButtonLink href="/admin/content/new">New story</ButtonLink>}
        sample
      />
      <Section title="News and achievements" flush>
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
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        <Section title="Gallery" description="Only students whose families opted in may appear." flush>
          <DataTable
            rows={GALLERY}
            rowKey={(g) => g.title}
            columns={[
              { header: "Photo", cell: (g) => g.title },
              { header: "Album", cell: (g) => g.category, hide: "sm" },
              { header: "Consent", cell: () => <Pill tone="good">Checked</Pill> },
            ]}
          />
        </Section>
        <Section title="Pages" flush>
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
