import Image from "next/image";
import { Film } from "lucide-react";
import { Section } from "@/components/dojo/blocks";
import { Pager, pageOf } from "@/components/dojo/pager";
import { Pill } from "@/components/dojo/pill";
import { DataTable } from "@/components/dojo/table";
import { requireSuperAdmin } from "@/lib/auth/dal";
import { timestampDateLabel } from "@/lib/dates";
import { publicEnv } from "@/lib/env";
import { albumLabel, GALLERY_COLUMNS, galleryItemFromRow } from "@/lib/gallery";
import { createClient } from "@/lib/supabase/server";
import { GalleryUploadDialog, RemoveGalleryItem } from "./gallery-forms";

const PAGE_SIZE = 8;

/** The real gallery: what's on /gallery, newest first, with Upload and Remove. */
export async function GallerySection({ searchParams }: { searchParams: PageProps<"/admin/content">["searchParams"] }) {
  await requireSuperAdmin();
  const query = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gallery_items")
    .select(GALLERY_COLUMNS)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Couldn't load the gallery: ${error.message}`);

  const items = data.map((row) => galleryItemFromRow(row, publicEnv().NEXT_PUBLIC_SUPABASE_URL));
  const { page, pages, start, end } = pageOf(query, items.length, PAGE_SIZE);

  return (
    <Section
      title="Gallery"
      description="Photos and videos on the website’s Gallery page. Only students whose families opted in may appear."
      actions={<GalleryUploadDialog />}
      flush
    >
      <DataTable
        rows={items.slice(start, end)}
        rowKey={(item) => item.id}
        empty={<p className="py-4 text-warm">Nothing in the gallery yet. Upload photos or videos to show them on the website.</p>}
        columns={[
          {
            header: "Photo or video",
            cell: (item) => (
              <span className="flex items-center gap-3">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="relative grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded bg-sand"
                >
                  {item.media === "photo" ? (
                    <Image src={item.url} alt="" fill sizes="64px" className="object-cover" />
                  ) : (
                    <Film className="size-5 text-warm" aria-hidden />
                  )}
                  <span className="sr-only">Open {item.media === "photo" ? "the photo" : "the video"}: {item.title}</span>
                </a>
                <span className="min-w-40">
                  <span className="block">{item.title}</span>
                  <span className="block text-[13px] font-normal text-warm">
                    {item.media === "photo" ? "Photo" : "Video"}
                    {item.caption ? `, ${item.caption}` : ""}
                  </span>
                </span>
              </span>
            ),
          },
          { header: "Album", cell: (item) => albumLabel(item.album), hide: "sm" },
          { header: "Added", cell: (item) => <span className="whitespace-nowrap">{timestampDateLabel(item.createdAt)}</span>, hide: "lg" },
          { header: "Consent", cell: () => <Pill tone="good">Confirmed</Pill>, hide: "md" },
          { header: <span className="sr-only">Actions</span>, cell: (item) => <RemoveGalleryItem id={item.id} title={item.title} />, align: "right" },
        ]}
      />
      {pages > 1 ? (
        <div className="pb-3">
          <Pager path="/admin/content" query={query} page={page} pages={pages} start={start} end={end} total={items.length} noun="Gallery" />
        </div>
      ) : null}
    </Section>
  );
}
