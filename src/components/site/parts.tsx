import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import dojo from "@/assets/dojo.jpg";

/** Page width and padding for the public website. */
export function SiteContainer({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1500px] px-4 py-8 sm:px-[4%] sm:py-[34px]", className)}>{children}</div>;
}

/** The dojo photograph, cropped by `position`. Placeholder until the school supplies its own. */
export function DojoPhoto({
  position = "70% center",
  className,
  priority,
  alt = "Students practising kata with their instructor in a sunlit dojo",
  sizes = "(min-width: 1024px) 50vw, 100vw",
}: {
  position?: string;
  className?: string;
  priority?: boolean;
  alt?: string;
  sizes?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-sand", className)}>
      <Image src={dojo} alt={alt} fill priority={priority} sizes={sizes} placeholder="blur" className="object-cover" style={{ objectPosition: position }} />
    </div>
  );
}

/** Split card: copy on ivory beside a photograph (reference "hero" and centre pages). */
export function SplitFeature({
  eyebrow,
  title,
  children,
  photoPosition,
  priority,
  display,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  photoPosition?: string;
  priority?: boolean;
  /** Uppercase condensed headline for the home page. */
  display?: boolean;
}) {
  // The display variant is the home page's headline, so it is that page's h1.
  const Heading = display ? "h1" : "h2";
  return (
    <section className="grid overflow-hidden rounded-xl border border-washi bg-ivory lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col justify-center p-6 sm:p-10">
        <p className="type-eyebrow text-vermilion">{eyebrow}</p>
        <Heading
          className={cn(
            "type-display mt-4",
            display ? "text-[54px] leading-[0.94] uppercase sm:text-[64px] lg:text-[76px]" : "text-[34px] sm:text-[42px]",
          )}
        >
          {title}
        </Heading>
        <div className="mt-4 grid gap-5 text-warm">{children}</div>
      </div>
      <DojoPhoto position={photoPosition} priority={priority} className="min-h-[240px] sm:min-h-[320px]" />
    </section>
  );
}

/** Prose block for policies and stories. */
export function Prose({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "max-w-[68ch] text-[16px] leading-relaxed text-ink [&_h2]:type-display [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-2xl [&_li]:mt-1.5 [&_p]:mt-3 [&_p]:text-warm [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-warm",
        className,
      )}
    >
      {children}
    </div>
  );
}
