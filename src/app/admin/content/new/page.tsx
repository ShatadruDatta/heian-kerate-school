import type { Metadata } from "next";
import { Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";

export const metadata: Metadata = { title: "New story" };

export default function NewStoryPage() {
  const back = { href: "/admin/content", label: "Website content" };
  return (
    <>
      <PageHead eyebrow="Super Admin" title="New story" back={back} sample />
      <Section>
        <DemoForm
          submitLabel="Save story"
          secondary={back}
          fields={[
            { kind: "text", name: "title", label: "Headline", required: true, span: 2 },
            { kind: "select", name: "category", label: "Category", required: true, options: ["Examinations", "Achievements", "Classes", "School"] },
            { kind: "date", name: "date", label: "Publish on" },
            { kind: "textarea", name: "excerpt", label: "Summary", required: true, rows: 2, hint: "One or two sentences for the news list." },
            { kind: "textarea", name: "body", label: "Story", required: true, rows: 8 },
            { kind: "file", name: "photo", label: "Photo", accept: "image/jpeg,image/png" },
            { kind: "checkbox", name: "consent", label: "Everyone pictured has photo consent on file" },
            { kind: "checkbox", name: "publish", label: "Publish now" },
          ]}
          success={{ title: "Story saved", body: "Sample data: nothing was stored.", links: [back] }}
        />
      </Section>
    </>
  );
}
