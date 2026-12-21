"use client";

import Image from "next/image";
import { useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { GalleryItem } from "@/lib/gallery";

/** What a photo shows, for its alt text: the title and, when there is one, the caption. */
function describe(item: GalleryItem) {
  return item.caption ? `${item.title}: ${item.caption}` : item.title;
}

/**
 * One album: photos open larger in a viewer that steps through the album's photos (arrow keys too);
 * videos play in place.
 */
export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const photos = items.filter((item) => item.media === "photo");
  const [openId, setOpenId] = useState<string | null>(null);
  const index = photos.findIndex((photo) => photo.id === openId);
  const open = index >= 0 ? photos[index] : null;

  function step(by: number) {
    if (index < 0 || photos.length < 2) return;
    setOpenId(photos[(index + by + photos.length) % photos.length].id);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  }

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <figure className="overflow-hidden rounded-xl border border-washi bg-ivory">
              {item.media === "photo" ? (
                <button
                  type="button"
                  onClick={() => setOpenId(item.id)}
                  className="group relative block aspect-[4/3] w-full cursor-zoom-in overflow-hidden bg-sand focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-vermilion"
                >
                  <Image
                    src={item.url}
                    alt={describe(item)}
                    fill
                    sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-md bg-ink/75 px-2 py-1 text-xs font-semibold text-ivory opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Expand className="size-3.5" aria-hidden />
                    View larger
                  </span>
                </button>
              ) : (
                <video
                  src={`${item.url}#t=0.1`}
                  controls
                  preload="metadata"
                  playsInline
                  aria-label={describe(item)}
                  className="aspect-[4/3] w-full bg-ink object-contain"
                />
              )}
              <figcaption className="p-4">
                <p className="font-bold">{item.title}</p>
                {item.caption ? <p className="text-sm text-warm">{item.caption}</p> : null}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>

      <Dialog open={open !== null} onOpenChange={(next) => (next ? null : setOpenId(null))}>
        <DialogContent className="max-w-5xl gap-4" onKeyDown={onKeyDown}>
          {open ? (
            <>
              <div className="grid gap-1 pr-8">
                <DialogTitle className="text-xl sm:text-2xl">{open.title}</DialogTitle>
                <DialogDescription className={open.caption ? undefined : "sr-only"}>
                  {open.caption ?? `Photo ${index + 1} of ${photos.length}`}
                </DialogDescription>
              </div>
              <div className="relative h-[min(68dvh,760px)] w-full overflow-hidden rounded-md bg-sand">
                <Image
                  key={open.id}
                  src={open.url}
                  alt={describe(open)}
                  fill
                  sizes="(min-width: 1100px) 1024px, 100vw"
                  className="object-contain"
                />
              </div>
              {photos.length > 1 ? (
                <div className="flex items-center justify-between gap-3">
                  <Button type="button" variant="outline" onClick={() => step(-1)}>
                    <ChevronLeft aria-hidden />
                    Previous
                  </Button>
                  <p className="text-sm text-warm tabular-nums" aria-live="polite">
                    {index + 1} of {photos.length}
                  </p>
                  <Button type="button" variant="outline" onClick={() => step(1)}>
                    Next
                    <ChevronRight aria-hidden />
                  </Button>
                </div>
              ) : null}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
