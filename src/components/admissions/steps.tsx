import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { PageHead } from "@/components/dojo/page-head";
import { SiteContainer } from "@/components/site/parts";
import { cn } from "@/lib/utils";

/** sessionStorage key shared by every step, so the review page can show the whole application. */
export const ADMISSION_KEY = "heian-admission";

export const ADMISSION_STEPS = [
  { href: "/admissions", label: "Centre and batch" },
  { href: "/admissions/student", label: "Student" },
  { href: "/admissions/guardian", label: "Guardian" },
  { href: "/admissions/verify", label: "Verify mobile" },
  { href: "/admissions/medical", label: "Medical and documents" },
  { href: "/admissions/declarations", label: "Declarations" },
  { href: "/admissions/review", label: "Review and pay" },
] as const;

export type StepHref = (typeof ADMISSION_STEPS)[number]["href"];

export function nextStep(current: StepHref) {
  const index = ADMISSION_STEPS.findIndex((s) => s.href === current);
  return ADMISSION_STEPS[index + 1]?.href ?? "/admissions/review";
}

export function previousStep(current: StepHref) {
  const index = ADMISSION_STEPS.findIndex((s) => s.href === current);
  return ADMISSION_STEPS[index - 1]?.href;
}

/** Progress through the application. Earlier steps stay reachable. */
export function Stepper({ current }: { current: StepHref }) {
  const index = ADMISSION_STEPS.findIndex((s) => s.href === current);
  return (
    <nav aria-label="Application steps" className="mb-5">
      <p className="mb-2 text-sm font-semibold text-warm sm:hidden">
        Step {index + 1} of {ADMISSION_STEPS.length}: {ADMISSION_STEPS[index].label}
      </p>
      <ol className="flex gap-1.5 sm:flex-wrap sm:gap-2">
        {ADMISSION_STEPS.map((step, i) => {
          const state = i < index ? "done" : i === index ? "current" : "todo";
          const body = (
            <>
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                  state === "done" && "bg-pine text-ivory",
                  state === "current" && "bg-vermilion text-ivory",
                  state === "todo" && "border border-washi text-warm",
                )}
              >
                {state === "done" ? <Check className="size-3.5" aria-hidden /> : i + 1}
              </span>
              <span className="hidden sm:inline">{step.label}</span>
            </>
          );
          return (
            <li key={step.href} className="flex-1 sm:flex-none">
              {state === "done" ? (
                <a
                  href={step.href}
                  className="flex h-9 items-center justify-center gap-2 rounded-md border border-washi bg-ivory px-2 text-sm font-semibold hover:border-ink sm:justify-start sm:px-3"
                >
                  {body}
                  <span className="sr-only">(done, edit)</span>
                </a>
              ) : (
                <span
                  aria-current={state === "current" ? "step" : undefined}
                  className={cn(
                    "flex h-9 items-center justify-center gap-2 rounded-md border px-2 text-sm font-semibold sm:justify-start sm:px-3",
                    state === "current" ? "border-ink bg-ivory" : "border-transparent text-warm",
                  )}
                >
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Frame for one step: heading, progress and the step's card. */
export function AdmissionStep({
  current,
  title,
  sub,
  children,
  aside,
}: {
  current: StepHref;
  title: string;
  sub?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <SiteContainer className="max-w-[1200px]">
      <PageHead eyebrow="Admission application" title={title} sub={sub} />
      <Stepper current={current} />
      <div className={cn("grid gap-5", aside && "lg:grid-cols-[1.6fr_1fr]")}>
        <section className="rounded-xl border border-washi bg-ivory p-4 sm:p-[22px]">{children}</section>
        {aside ? <aside className="grid content-start gap-5">{aside}</aside> : null}
      </div>
    </SiteContainer>
  );
}
