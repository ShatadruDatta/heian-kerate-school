import Link from "next/link";
import { LogoMark } from "@/components/dojo/logo";
import { formatPhone } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

const columns = [
  {
    title: "Training",
    links: [
      { href: "/centres", label: "Centres" },
      { href: "/classes", label: "Class timetable" },
      { href: "/instructors", label: "Instructors" },
      { href: "/admissions", label: "Admissions" },
    ],
  },
  {
    title: "School",
    links: [
      { href: "/about", label: "About" },
      { href: "/news", label: "News and achievements" },
      { href: "/events", label: "Events and tournaments" },
      { href: "/gallery", label: "Gallery" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/contact", label: "Contact the office" },
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms of use" },
      { href: "/refund-policy", label: "Refund policy" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-ink text-paper">
      <div className="mx-auto grid max-w-[1500px] gap-10 px-4 py-12 sm:px-[4%] md:grid-cols-[1.3fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="leading-none">
              <span className="block text-xl font-bold tracking-[0.16em]">HEIAN</span>
              <span className="mt-1 block text-[9px] font-bold tracking-[0.3em] text-washi">KARATE SCHOOL</span>
            </span>
          </div>
          <p className="mt-4 text-sm text-washi">
            Traditional Shotokan karate for children and young people at three Kolkata centres: Dum Dum, Lake Town and Salt Lake.
          </p>
          <p className="mt-4 text-sm text-washi">
            Office: {formatPhone(SCHOOL.phone)}
            <br />
            {SCHOOL.email}
          </p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="type-display text-lg text-ivory">{column.title}</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-washi hover:text-ivory hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-5 sm:px-[4%]">
          <p className="text-xs text-washi/80">
            © 2026 HEIAN Karate School. Demo build: names, numbers and photographs are placeholders.
          </p>
          <nav aria-label="Sign in" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
            <Link href="/login" className="text-ivory hover:underline">
              Student portal
            </Link>
            <Link href="/attendance/login" className="text-ivory hover:underline">
              Attendance portal
            </Link>
            <Link href="/staff/login" className="text-ivory hover:underline">
              Admin portal
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
