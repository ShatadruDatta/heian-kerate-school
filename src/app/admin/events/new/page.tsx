import type { Metadata } from "next";
import { Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";

export const metadata: Metadata = { title: "New event" };

export default function NewEventPage() {
  const back = { href: "/admin/events", label: "Events" };
  return (
    <>
      <PageHead eyebrow="Super Admin" title="New event" back={back} sample />
      <Section>
        <DemoForm
          submitLabel="Save event"
          secondary={back}
          fields={[
            { kind: "text", name: "title", label: "Title", required: true },
            { kind: "select", name: "kind", label: "Type", required: true, options: ["Grading", "Tournament", "Camp", "Seminar"] },
            { kind: "date", name: "date", label: "Date", required: true },
            { kind: "date", name: "endDate", label: "Ends (for events over several days)" },
            { kind: "text", name: "time", label: "Time", placeholder: "09:00–15:00" },
            { kind: "text", name: "venue", label: "Venue", required: true },
            { kind: "number", name: "fee", label: "Entry fee", prefix: "₹", inputMode: "numeric" },
            { kind: "number", name: "capacity", label: "Places", inputMode: "numeric" },
            { kind: "date", name: "closes", label: "Entries close", required: true },
            { kind: "text", name: "eligibility", label: "Who can enter", placeholder: "From yellow belt, ages 10–13" },
            { kind: "textarea", name: "summary", label: "Summary for the website", rows: 3, required: true },
            { kind: "file", name: "poster", label: "Poster or photo", accept: "image/jpeg,image/png" },
            { kind: "checkbox", name: "publish", label: "Publish on the website and in the Student portal now" },
          ]}
          success={{ title: "Event saved", body: "Sample data: nothing was stored.", links: [back] }}
        />
      </Section>
    </>
  );
}
