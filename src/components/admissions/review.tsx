"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ADMISSION_KEY } from "./steps";

type Answers = Record<string, string>;

const SECTIONS: { title: string; href: string; rows: [string, string][] }[] = [
  { title: "Centre and batch", href: "/admissions", rows: [["batch", "Batch"], ["startMonth", "Start in"]] },
  {
    title: "Student",
    href: "/admissions/student",
    rows: [["studentName", "Name"], ["dob", "Date of birth"], ["gender", "Gender"], ["bloodGroup", "Blood group"], ["school", "School"], ["photo", "Photo"]],
  },
  {
    title: "Guardian",
    href: "/admissions/guardian",
    rows: [["guardianName", "Name"], ["relationship", "Relationship"], ["mobile", "Mobile"], ["email", "Email"], ["address", "Address"], ["pincode", "PIN code"], ["guardian2Name", "Second guardian"]],
  },
  {
    title: "Medical and documents",
    href: "/admissions/medical",
    rows: [["conditions", "Conditions"], ["allergies", "Allergies"], ["emergencyName", "Emergency contact"], ["emergencyPhone", "Emergency mobile"], ["idDocument", "ID document"]],
  },
  { title: "Declarations", href: "/admissions/declarations", rows: [["rules", "Dojo rules"], ["fitness", "Fit to train"], ["consent", "Guardian consent"], ["photos", "Photo publishing"]] },
];

function show(key: string, value: string | undefined) {
  if (["rules", "fitness", "consent", "terms"].includes(key)) return value ? "Agreed" : "Not yet";
  if (key === "photos") return value ? "Opted in" : "Not opted in";
  if (key === "mobile" || key === "emergencyPhone") return value ? `+91 ${value}` : "—";
  return value || "—";
}

/** Everything the family entered, read back from this tab’s storage, with the payment step. */
export function AdmissionReview({ fee }: { fee: string }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    let saved: Answers = {};
    try {
      saved = JSON.parse(sessionStorage.getItem(ADMISSION_KEY) ?? "{}") as Answers;
    } catch {
      // Storage blocked: show the empty review with links back to each step.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this tab's storage after hydration
    setAnswers(saved);
  }, []);

  if (!answers) return <div className="h-64 animate-pulse rounded-md bg-sand" aria-hidden />;
  const missing = !answers.batch || !answers.studentName || !answers.guardianName || !answers.consent;

  async function pay() {
    setPaying(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    router.push("/admissions/confirmed");
  }

  return (
    <div className="grid gap-5">
      {SECTIONS.map((section) => (
        <section key={section.title} aria-labelledby={`r-${section.href}`} className="border-b border-washi pb-4 last:border-0">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h3 id={`r-${section.href}`} className="type-display text-xl">
              {section.title}
            </h3>
            <Link href={section.href} className="text-sm font-bold text-vermilion hover:underline">
              Change<span className="sr-only"> {section.title.toLowerCase()}</span>
            </Link>
          </div>
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {section.rows.map(([key, label]) => (
              <div key={key} className="min-w-0">
                <dt className="text-sm text-warm">{label}</dt>
                <dd className="font-semibold break-words">{show(key, answers[key])}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      {missing ? (
        <p role="alert" className="rounded-md border-l-4 border-ochre bg-ochre-wash p-3 text-sm">
          Some required answers are missing. Use Change to complete each section before paying.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="lg" disabled={missing || paying} onClick={pay}>
          {paying ? "Opening Razorpay…" : `Pay ${fee} and submit`}
        </Button>
        <Link href="/admissions/declarations" className="text-sm font-bold text-warm hover:text-ink">
          Back
        </Link>
      </div>
    </div>
  );
}
