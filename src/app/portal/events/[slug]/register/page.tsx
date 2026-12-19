import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, Facts, PageSkeleton, Section, SummaryRows } from "@/components/dojo/blocks";
import { DemoForm, type DemoField } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { requireActiveStudent, studentRef } from "@/lib/data/portal";
import { ageOn, dateLabel, longDateLabel } from "@/lib/dates";
import { beltFor } from "@/lib/demo/belts";
import { eventBySlug } from "@/lib/demo/events";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Register for an event" };

async function Register({ params }: { params: PageProps<"/portal/events/[slug]/register">["params"] }) {
  const { slug } = await params;
  const event = eventBySlug(slug);
  if (!event || !event.published) notFound();
  const { student, today } = await requireActiveStudent();
  const belt = beltFor(studentRef(student));
  const back = { href: "/portal/events", label: "My events" };
  const age = ageOn(student.dob, event.date);

  if (event.closesOn < today || event.date < today) {
    return (
      <>
        <PageHead eyebrow="Student portal" title={event.title} back={back} />
        <Section>
          <EmptyState title="Entries are closed">Entries closed on {dateLabel(event.closesOn)}.</EmptyState>
        </Section>
      </>
    );
  }

  const fields: DemoField[] = [
    { kind: "text", name: "participant", label: "Participant", defaultValue: `${student.name} (${student.code})`, disabled: true },
    { kind: "text", name: "grade", label: "Current grade", defaultValue: `${belt.name} belt, ${belt.kyu}`, disabled: true },
  ];
  if (event.kind === "Tournament") {
    fields.push(
      {
        kind: "select",
        name: "category",
        label: "Category",
        required: true,
        options: ["Individual kata", "Team kata", "Kumite", "Kata and kumite"],
      },
      { kind: "number", name: "weight", label: "Weight in kg", hint: "Needed for kumite. Weigh-in on the day.", inputMode: "decimal" },
    );
  }
  if (event.kind === "Camp") {
    fields.push({ kind: "select", name: "tshirt", label: "T-shirt size", required: true, options: ["XS", "S", "M", "L", "XL"] });
  }
  fields.push(
    { kind: "textarea", name: "notes", label: "Anything the organisers should know", rows: 3, span: 2 },
    {
      kind: "checkbox",
      name: "medical",
      label: `${student.name.split(" ")[0]}’s medical details in the portal are up to date`,
      required: true,
      span: 2,
    },
    {
      kind: "checkbox",
      name: "consent",
      label: "I give permission to take part and agree to the event rules",
      required: true,
      span: 2,
    },
  );

  return (
    <>
      <PageHead eyebrow="Student portal" title={`Register for ${event.title.toLowerCase()}`} back={back} sample />
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Section title="Entry details">
          <DemoForm
            fields={fields}
            submitLabel={event.fee ? `Register and pay ${formatINR(event.fee)}` : "Register"}
            secondary={back}
            success={{
              title: "Registration sent",
              body: `${student.name} is on the entry list for ${event.title}. In the live portal the entry fee is paid through Razorpay and the receipt appears under Payment history.`,
              links: [{ href: "/portal/events", label: "Back to my events" }],
            }}
          />
        </Section>
        <div className="grid content-start gap-5">
          <Section title="Event">
            <Facts
              columns={1}
              items={[
                { label: "Date", value: event.endDate ? `${dateLabel(event.date)} to ${dateLabel(event.endDate)}` : longDateLabel(event.date) },
                { label: "Time", value: event.time },
                { label: "Venue", value: `${event.venue}, ${event.address}` },
                { label: "Age on the day", value: `${age} years` },
                { label: "Who can enter", value: event.eligibility },
              ]}
            />
          </Section>
          <Section title="Fee">
            <SummaryRows
              rows={[{ label: "Entry fee", value: formatINR(event.fee) }]}
              total={{ label: "To pay", value: event.fee ? formatINR(event.fee) : "Free" }}
            />
            <p className="mt-2 text-sm text-warm">Entries close {dateLabel(event.closesOn)}.</p>
          </Section>
        </div>
      </div>
    </>
  );
}

export default function RegisterPage({ params }: PageProps<"/portal/events/[slug]/register">) {
  return (
    <Suspense fallback={<PageSkeleton tiles={0} rows={6} />}>
      <Register params={params} />
    </Suspense>
  );
}
