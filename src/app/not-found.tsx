import Link from "next/link";
import { ButtonLink } from "@/components/dojo/actions";
import { Logo } from "@/components/dojo/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-washi bg-ivory px-4 py-4 sm:px-[4%]">
        <Logo />
      </header>
      <main id="main" className="mx-auto grid w-full max-w-[720px] flex-1 content-center gap-4 px-4 py-16">
        <p className="type-eyebrow text-vermilion">Page not found</p>
        <h1 className="type-display text-5xl sm:text-6xl">This page isn’t here</h1>
        <p className="max-w-prose text-lg text-warm">
          The link may be old, or the page may have moved. Check the address, or start again from one of these.
        </p>
        <div className="mt-2 flex flex-wrap gap-2.5">
          <ButtonLink href="/">School website</ButtonLink>
          <ButtonLink href="/portal" variant="outline">
            Student portal
          </ButtonLink>
          <Link href="/attendance/login" className="inline-flex h-11 items-center px-3 font-semibold text-warm hover:text-ink">
            Attendance portal
          </Link>
          <Link href="/staff/login" className="inline-flex h-11 items-center px-3 font-semibold text-warm hover:text-ink">
            Admin portal
          </Link>
        </div>
      </main>
    </div>
  );
}
