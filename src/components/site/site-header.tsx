"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Menu } from "lucide-react";
import { Logo } from "@/components/dojo/logo";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/centres", label: "Centres" },
  { href: "/classes", label: "Classes" },
  { href: "/admissions", label: "Admissions" },
  { href: "/events", label: "Events" },
  { href: "/about", label: "About" },
];

function current(pathname: string, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** The active link needs the current path, which streams in on dynamic routes. */
export function SiteHeader() {
  return (
    <Suspense fallback={<SiteHeaderView pathname="" />}>
      <LiveSiteHeader />
    </Suspense>
  );
}

function LiveSiteHeader() {
  return <SiteHeaderView pathname={usePathname()} />;
}

function SiteHeaderView({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-washi bg-ivory">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-6 px-4 sm:h-[82px] sm:px-[4%]">
        <Logo />
        <nav aria-label="Main" className="mx-auto hidden lg:block">
          <ul className="flex gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current(pathname, item.href) ? "page" : undefined}
                  className="relative block rounded-md px-3 py-2 font-semibold text-ink hover:bg-sand aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3 aria-[current=page]:after:-bottom-[2px] aria-[current=page]:after:h-[3px] aria-[current=page]:after:bg-vermilion"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">
          {/* The staff portals appear once they fit beside the main links without wrapping: the
              Attendance portal from 1140px (tablets in landscape), the Admin portal from 1280px. The
              footer links all three on every page, and the menu does below 1024px. */}
          <Link
            href="/staff/login"
            className="hidden rounded-md px-3 py-2 text-sm font-semibold whitespace-nowrap text-warm hover:text-ink xl:block"
          >
            Admin portal
          </Link>
          <Link
            href="/attendance/login"
            className="hidden rounded-md px-3 py-2 text-sm font-semibold whitespace-nowrap text-warm hover:text-ink min-[1140px]:block"
          >
            Attendance portal
          </Link>
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            Student portal
          </Link>
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className="ml-auto inline-flex h-11 items-center gap-2 rounded-md border border-washi px-3 font-semibold lg:hidden">
            <Menu className="size-5" aria-hidden />
            Menu
          </SheetTrigger>
          <SheetContent side="right" className="w-[300px] border-washi bg-ivory p-6">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Pages on the HEIAN Karate School website</SheetDescription>
            <nav aria-label="Main" className="mt-8">
              <ul className="grid gap-1">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-current={current(pathname, item.href) ? "page" : undefined}
                      className="type-display block rounded-md px-3 py-2.5 text-2xl hover:bg-sand aria-[current=page]:text-vermilion"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                {[
                  { href: "/instructors", label: "Instructors" },
                  { href: "/news", label: "News" },
                  { href: "/gallery", label: "Gallery" },
                  { href: "/contact", label: "Contact" },
                ].map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} onClick={() => setOpen(false)} className="block rounded-md px-3 py-2 font-semibold text-warm hover:bg-sand">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-8 grid gap-2.5">
              <Link href="/login" onClick={() => setOpen(false)} className={cn(buttonVariants(), "w-full")}>
                Student portal
              </Link>
              <Link href="/attendance/login" onClick={() => setOpen(false)} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                Attendance portal
              </Link>
              <Link href="/staff/login" onClick={() => setOpen(false)} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
                Admin portal
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
