import type { Metadata } from "next";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { Section } from "@/components/dojo/blocks";
import { dateLabel } from "@/lib/dates";
import { FAMILY_NOTICES } from "@/lib/demo/content";

export const metadata: Metadata = { title: "Notices" };

export default function NoticesPage() {
  const unread = FAMILY_NOTICES.filter((n) => n.unread).length;
  return (
    <>
      <PageHead
        eyebrow="Student portal"
        title="Notices"
        sub={unread ? `${unread} unread · Messages from the school by portal, email, WhatsApp and SMS` : "Messages from the school"}
        sample
      />
      <Section flush className="pt-1">
        <ul className="divide-y divide-washi">
          {FAMILY_NOTICES.map((notice) => (
            <li key={notice.id} className="px-4 py-4 sm:px-[22px]">
              <article aria-labelledby={`n-${notice.id}`}>
                <div className="flex flex-wrap items-center gap-2 text-sm text-warm">
                  {notice.unread ? (
                    <span className="flex items-center gap-1.5 font-bold text-vermilion">
                      <span aria-hidden className="size-2 rounded-full bg-vermilion" />
                      New
                    </span>
                  ) : null}
                  <Pill tone="neutral">{notice.channel}</Pill>
                  <span>
                    {notice.from} · {dateLabel(notice.date)}
                  </span>
                </div>
                <h2 id={`n-${notice.id}`} className="mt-1.5 text-lg font-bold">
                  {notice.subject}
                </h2>
                <p className="mt-1 max-w-prose">{notice.body}</p>
              </article>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
