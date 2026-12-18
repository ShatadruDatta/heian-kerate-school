import type { Metadata } from "next";
import { Suspense } from "react";
import { AdmissionStep, ADMISSION_KEY, nextStep } from "@/components/admissions/steps";
import { Section, Skeleton, SummaryRows } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { centreSlug, getWebsiteData } from "@/lib/data/public";
import { addMonths, monthLabel } from "@/lib/dates";
import { websiteToday } from "@/lib/data/public";
import { ADMISSION_FEE, monthlyFee } from "@/lib/demo/finance";
import { formatINR, summarizeSchedule } from "@/lib/format";

export const metadata: Metadata = {
  title: "Admissions",
  description: "Apply for a place at a HEIAN Karate School centre.",
};

async function BatchForm({ searchParams }: { searchParams: PageProps<"/admissions">["searchParams"] }) {
  const query = await searchParams;
  const [{ centres, unavailable }, today] = await Promise.all([getWebsiteData(), websiteToday()]);
  const wanted = typeof query.centre === "string" ? query.centre : undefined;
  const options = centres.flatMap((centre) =>
    centre.batches.map((batch) => ({
      centre: centreSlug(centre.code),
      label: `${centre.name} · ${batch.name} (${batch.ageGroup ?? "all ages"}) · ${summarizeSchedule(batch.slots)}`,
    })),
  );
  const preferred = options.find((o) => o.centre === wanted)?.label;
  const months = [0, 1, 2].map((n) => monthLabel(addMonths(`${today.slice(0, 7)}-01`, n).slice(0, 7)));

  if (unavailable || options.length === 0) {
    return <p className="text-warm">Batches can’t be shown right now. Please call the office to apply.</p>;
  }

  return (
    <DemoForm
      persistKey={ADMISSION_KEY}
      next={nextStep("/admissions")}
      submitLabel="Save and continue"
      fields={[
        {
          kind: "select",
          name: "batch",
          label: "Centre and batch",
          required: true,
          span: 2,
          defaultValue: preferred,
          options: options.map((o) => o.label),
          hint: "Batches are grouped by age. Full batches aren’t listed.",
        },
        { kind: "select", name: "startMonth", label: "Start in", required: true, options: months, defaultValue: months[0] },
        {
          kind: "select",
          name: "heardFrom",
          label: "How did you hear about us?",
          options: ["A friend or family member", "Saw a class at the centre", "School notice board", "Search or social media", "Other"],
        },
      ]}
    />
  );
}

export default function AdmissionsPage({ searchParams }: PageProps<"/admissions">) {
  return (
    <AdmissionStep
      current="/admissions"
      title="Apply for admission"
      sub="About 10 minutes. Your answers stay in this browser tab until you submit."
      aside={
        <>
          <Section title="You’ll need">
            <ul className="grid list-disc gap-1.5 pl-5 text-warm">
              <li>The guardian’s mobile phone, for a one-time code</li>
              <li>A recent photo of the student (JPEG or PNG, up to 2 MB)</li>
              <li>Birth certificate or Aadhaar (PDF, JPEG or PNG, up to 5 MB)</li>
              <li>Medical details and an emergency contact</li>
            </ul>
          </Section>
          <Section title="Fees">
            <SummaryRows
              rows={[
                { label: "Admission (covers the first month)", value: formatINR(ADMISSION_FEE) },
                { label: "Monthly: Foundation", value: formatINR(monthlyFee("Foundation")) },
                { label: "Monthly: Junior kata", value: formatINR(monthlyFee("Junior kata")) },
                { label: "Monthly: Intermediate", value: formatINR(monthlyFee("Intermediate")) },
              ]}
            />
            <p className="mt-2 text-sm text-warm">If the school can’t offer a place, the admission fee is refunded in full.</p>
          </Section>
        </>
      }
    >
      <h2 className="type-display mb-4 text-2xl">Choose a centre and batch</h2>
      <Suspense fallback={<Skeleton className="h-48" />}>
        <BatchForm searchParams={searchParams} />
      </Suspense>
    </AdmissionStep>
  );
}
