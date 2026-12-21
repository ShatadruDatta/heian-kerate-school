import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/dojo/page-head";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { SiteContainer } from "@/components/site/parts";
import { getWebsiteGallery } from "@/lib/data/public";
import { galleryByAlbum } from "@/lib/gallery";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photographs and videos from classes, belt examinations and tournaments at HEIAN Karate School.",
};

export default async function GalleryPage() {
  const { items, unavailable } = await getWebsiteGallery();
  const albums = galleryByAlbum(items);

  return (
    <SiteContainer>
      <PageHead
        eyebrow="Gallery"
        title="From the training floor"
        sub="Classes, belt examinations and tournaments. We only publish students whose families have agreed to it."
      />
      {unavailable ? (
        <p role="status" className="rounded-xl border border-washi bg-ivory p-5 text-warm">
          The gallery can’t be shown right now. Please try again in a few minutes.
        </p>
      ) : albums.length === 0 ? (
        <div className="rounded-xl border border-washi bg-ivory p-6 sm:p-8">
          <p className="type-display text-2xl">Photographs are on their way</p>
          <p className="mt-1 max-w-[60ch] text-warm">
            Pictures from classes, gradings and tournaments will appear here. Meanwhile, see what’s coming up on{" "}
            <Link href="/events" className="font-semibold text-ink underline underline-offset-2 hover:text-vermilion">
              Events
            </Link>
            .
          </p>
        </div>
      ) : (
        <>
          {albums.length > 1 ? (
            <nav aria-label="Albums" className="-mt-2 mb-8">
              <ul className="flex flex-wrap gap-2">
                {albums.map((album) => (
                  <li key={album.value}>
                    <a
                      href={`#album-${album.value}`}
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-washi bg-ivory px-4 text-sm font-semibold hover:border-ink"
                    >
                      {album.label}
                      <span className="text-warm tabular-nums">{album.items.length}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <div className="grid gap-10">
            {albums.map((album) => (
              <section key={album.value} id={`album-${album.value}`} aria-labelledby={`album-${album.value}-heading`} className="scroll-mt-28">
                <h2 id={`album-${album.value}-heading`} className="type-display mb-3 text-2xl">
                  {album.label}
                </h2>
                <GalleryGrid items={album.items} />
              </section>
            ))}
          </div>
        </>
      )}
    </SiteContainer>
  );
}
