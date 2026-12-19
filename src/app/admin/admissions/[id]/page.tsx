import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CheckCircle2, CircleAlert, Clock3 } from "lucide-react";
import { Facts, PageSkeleton, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { Pill } from "@/components/dojo/pill";
import { dateLabel } from "@/lib/dates";
import { applicationById, applicationTone, APPLICATIONS } from "@/lib/demo/admissions";
import { formatPhone } from "@/lib/format";

export const metadata: Metadata = { title: "Admission review" };

export function generateStaticParams() {
  return APPLICATIONS.map((a) => ({ id: a.id }));
}

const icon = { Verified: CheckCircle2, Pending: Clock3, Missing: CircleAlert };
const iconTone = { Verified: "text-pine", Pending: "text-ochre", Missing: "text-vermilion" };

async function Review({ params }: { params: PageProps<"/admin/admissions/[id]">["params"] }) {
  const { id } = await params;
  const a = applicationById(id);
  if (!a) notFound();
  const ready = a.checks.every((c) => c.state === "Verified");
  const closed = a.status === "Approved" || a.status === "Rejected";
  const back = { href: "/admin/admissions", label: "Admissions" };

  return (
    <>
      <PageHead
        eyebrow="Super Admin"
        title={a.applicant}
        sub={`${a.id} · submitted ${dateLabel(a.submittedOn)}`}
        back={back}
        actions={<Pill tone={applicationTone(a.status)}>{a.status}</Pill>}
        sample
      />
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Application">
          <Facts
            items={[
              { label: "Date of birth", value: dateLabel(a.dob) },
              { label: "Gender", value: a.gender === "female" ? "Female" : "Male" },
              { label: "Centre and batch", value: `${a.centre} · ${a.batch}` },
              { label: "Guardian", value: `${a.guardian} (${a.relationship})` },
              { label: "Mobile", value: formatPhone(a.mobile) },
              { label: "Email", value: a.email ?? "—" },
              { label: "Medical", value: a.medical },
              { label: "Earlier training", value: a.prior ?? "None" },
            ]}
          />
          {a.notes ? <p className="mt-4 rounded-md border-l-4 border-ochre bg-ochre-wash p-3 text-sm">{a.notes}</p> : null}
        </Section>
        <Section title="Checks">
          <ul className="grid gap-2.5">
            {a.checks.map((c) => {
              const Icon = icon[c.state];
              return (
                <li key={c.item} className="flex items-center justify-between gap-3 rounded-md border border-washi bg-field px-3 py-2.5">
                  <span className="flex items-center gap-2.5 font-semibold">
                    <Icon className={`size-5 ${iconTone[c.state]}`} aria-hidden />
                    {c.item}
                  </span>
                  <span className="text-sm text-warm">{c.state}</span>
                </li>
              );
            })}
          </ul>
        </Section>
      </div>
      {closed ? null : (
        <Section title="Decision" className="mt-5">
          <DemoForm
            submitLabel={ready ? "Approve and issue student ID" : "Save decision"}
            secondary={back}
            fields={[
              {
                kind: "radio",
                name: "decision",
                label: "Decision",
                required: true,
                defaultValue: ready ? "approve" : "wait",
                options: [
                  { value: "approve", label: "Approve: issue the student ID" },
                  { value: "wait", label: "Ask the family for something" },
                  { value: "reject", label: "Reject: refund the fee in full" },
                ],
              },
              { kind: "textarea", name: "message", label: "Message to the family", rows: 3, hint: "Sent by SMS and shown in the Student portal." },
            ]}
            success={{
              title: "Decision saved",
              body: "Sample data: nothing was stored. On approval the next student ID (HKS-2026-00100) is issued and the family can sign in.",
              links: [back],
            }}
          />
        </Section>
      )}
    </>
  );
}

export default function AdmissionReviewPage({ params }: PageProps<"/admin/admissions/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={8} />}>
      <Review params={params} />
    </Suspense>
  );
}
