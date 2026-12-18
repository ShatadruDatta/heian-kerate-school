import type { Metadata } from "next";
import { Facts, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { SiteContainer } from "@/components/site/parts";
import { getWebsiteData } from "@/lib/data/public";
import { formatPhone } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = {
  title: "Contact the office",
  description: "Phone, email and address for HEIAN Karate School and each of its centres.",
};

export default async function ContactPage() {
  const { centres } = await getWebsiteData();
  return (
    <SiteContainer>
      <PageHead eyebrow="Contact" title="Contact the office" sub="For admissions, fees and anything else. We reply within one working day." />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <div className="grid content-start gap-5">
          <Section title="School office">
            <Facts
              columns={1}
              items={[
                { label: "Phone", value: formatPhone(SCHOOL.phone) },
                { label: "Email", value: SCHOOL.email },
                { label: "Address", value: SCHOOL.address },
                { label: "Office hours", value: SCHOOL.officeHours },
              ]}
            />
          </Section>
          {centres.length ? (
            <Section title="Centres">
              <ul className="divide-y divide-washi">
                {centres.map((c) => (
                  <li key={c.id} className="py-3 first:pt-0">
                    <p className="font-bold">{c.name}</p>
                    <p className="text-sm text-warm">
                      {formatPhone(c.phone)} · {c.address}
                    </p>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>
        <Section title="Send a message">
          <DemoForm
            submitLabel="Send message"
            fields={[
              { kind: "text", name: "name", label: "Your name", required: true },
              { kind: "tel", name: "phone", label: "Mobile number", required: true, inputMode: "tel", prefix: "+91" },
              { kind: "email", name: "email", label: "Email" },
              {
                kind: "select",
                name: "topic",
                label: "About",
                required: true,
                options: ["Admissions", "Class timings", "Fees and payments", "Events and gradings", "Something else"],
              },
              { kind: "textarea", name: "message", label: "Message", required: true, rows: 5 },
            ]}
            success={{ title: "Message sent", body: "Thank you. The office will call or email you within one working day." }}
          />
        </Section>
      </div>
    </SiteContainer>
  );
}
