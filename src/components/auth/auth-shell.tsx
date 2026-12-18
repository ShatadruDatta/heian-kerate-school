import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/dojo/logo";
import { DojoPhoto } from "@/components/site/parts";

/**
 * Sign-in and account pages: the reference "Admissions and access" layout (ivory header, page
 * heading, one form card), with the dojo photograph beside the form on wide screens.
 */
export function AuthShell({
  eyebrow = "Admissions and access",
  title,
  intro,
  cardTitle,
  children,
  footer,
}: {
  eyebrow?: string;
  title: string;
  intro: ReactNode;
  cardTitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center border-b border-washi bg-ivory px-4 sm:h-[82px] sm:px-[4%]">
        <Logo />
        <Link href="/" className="ml-auto text-sm font-semibold text-warm hover:text-ink">
          <span className="hidden sm:inline">{eyebrow} · </span>Back to website
        </Link>
      </header>
      <main
        id="main"
        className="mx-auto grid w-full max-w-[1500px] flex-1 gap-8 px-4 py-8 sm:px-[4%] sm:py-[34px] lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)] lg:gap-12"
      >
        <div className="min-w-0">
          <p className="type-eyebrow text-vermilion">{eyebrow}</p>
          <h1 className="type-display mt-2 text-[38px] sm:text-[52px]">{title}</h1>
          <div className="mt-2 text-warm">{intro}</div>
          <section className="mt-6 rounded-xl border border-washi bg-ivory p-4 sm:p-[22px]">
            {cardTitle ? <h2 className="type-display mb-4 text-2xl">{cardTitle}</h2> : null}
            {children}
          </section>
          {footer ? <div className="mt-5 text-sm text-warm">{footer}</div> : null}
        </div>
        <DojoPhoto
          position="72% center"
          sizes="(min-width: 1024px) 45vw, 1px"
          className="hidden min-h-[520px] rounded-xl border border-washi lg:block"
        />
      </main>
    </div>
  );
}
