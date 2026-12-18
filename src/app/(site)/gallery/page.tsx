import type { Metadata } from "next";
import { PageHead } from "@/components/dojo/page-head";
import { DojoPhoto, SiteContainer } from "@/components/site/parts";
import { GALLERY } from "@/lib/demo/content";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photographs from classes, gradings and tournaments at HEIAN Karate School.",
};

export default function GalleryPage() {
  const categories = Array.from(new Set(GALLERY.map((g) => g.category)));
  return (
    <SiteContainer>
      <PageHead
        eyebrow="Gallery"
        title="From the training floor"
        sub="We only publish photographs of students whose families have agreed to it."
      />
      <div className="grid gap-8">
        {categories.map((category) => (
          <section key={category} aria-labelledby={`g-${category}`}>
            <h2 id={`g-${category}`} className="type-display mb-3 text-2xl">
              {category}
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {GALLERY.filter((g) => g.category === category).map((item) => (
                <li key={item.title}>
                  <figure className="overflow-hidden rounded-xl border border-washi bg-ivory">
                    <DojoPhoto position={item.position} className="aspect-[4/3]" sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw" alt={`${item.title}: ${item.caption}`} />
                    <figcaption className="p-4">
                      <p className="font-bold">{item.title}</p>
                      <p className="text-sm text-warm">{item.caption}</p>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-8 text-sm text-warm">Sample gallery: every picture uses the same placeholder photograph until the school supplies its own.</p>
    </SiteContainer>
  );
}
