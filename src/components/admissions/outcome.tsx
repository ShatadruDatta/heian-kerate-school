import type { ReactNode } from "react";
import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import { PageHead } from "@/components/dojo/page-head";
import { SiteContainer } from "@/components/site/parts";
import { cn } from "@/lib/utils";

const icons = { good: CheckCircle2, warn: Clock3, bad: XCircle };
const tones = { good: "text-pine", warn: "text-ochre", bad: "text-vermilion" };

/** Result page after the admission payment: confirmed, pending or unsuccessful. */
export function AdmissionOutcome({
  tone,
  eyebrow,
  title,
  sub,
  children,
}: {
  tone: keyof typeof icons;
  eyebrow: string;
  title: string;
  sub: string;
  children: ReactNode;
}) {
  const Icon = icons[tone];
  return (
    <SiteContainer className="max-w-[900px]">
      <Icon className={cn("mb-3 size-12", tones[tone])} aria-hidden />
      <PageHead eyebrow={eyebrow} title={title} sub={sub} />
      <div className="grid gap-5">{children}</div>
    </SiteContainer>
  );
}
