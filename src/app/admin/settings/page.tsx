import type { Metadata } from "next";
import { Facts, Section } from "@/components/dojo/blocks";
import { DemoForm } from "@/components/dojo/demo-form";
import { PageHead } from "@/components/dojo/page-head";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = { title: "School settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="School settings" sub="Details that appear on receipts, messages and the website." sample />
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Section title="School">
          <DemoForm
            submitLabel="Save settings"
            fields={[
              { kind: "text", name: "name", label: "School name", required: true, defaultValue: SCHOOL.name },
              { kind: "tel", name: "phone", label: "Office phone", required: true, defaultValue: SCHOOL.phone },
              { kind: "email", name: "email", label: "Office email", required: true, defaultValue: SCHOOL.email },
              { kind: "text", name: "hours", label: "Office hours", defaultValue: SCHOOL.officeHours },
              { kind: "textarea", name: "address", label: "Address on receipts", rows: 2, defaultValue: SCHOOL.address },
              { kind: "heading", label: "Numbering" },
              { kind: "text", name: "studentPrefix", label: "Student ID format", defaultValue: "HKS-YYYY-NNNNN", disabled: true },
              { kind: "text", name: "receiptPrefix", label: "Receipt prefix", defaultValue: "HKS-RCP" },
              { kind: "heading", label: "Register" },
              {
                kind: "select",
                name: "correction",
                label: "Centre Managers can correct a register until",
                defaultValue: "next-day",
                options: [
                  { value: "same-day", label: "Midnight on the day of the class" },
                  { value: "next-day", label: "Midnight the next day" },
                  { value: "3-days", label: "Three days after the class" },
                ],
              },
              { kind: "number", name: "gradingAttendance", label: "Attendance needed to grade", defaultValue: "75", hint: "Percent since the last grading." },
            ]}
            success={{ title: "Settings saved", body: "Sample data: nothing was stored." }}
          />
        </Section>
        <div className="grid content-start gap-5">
          <Section title="Sign-in">
            <Facts
              columns={1}
              items={[
                { label: "Families", value: "Mobile number and SMS one-time code (Twilio)" },
                { label: "Staff", value: "Email and password" },
                { label: "Session length", value: "30 days for families, 12 hours for staff" },
              ]}
            />
          </Section>
          <Section title="Data">
            <Facts
              columns={1}
              items={[
                { label: "Backups", value: "Nightly, kept for 30 days" },
                { label: "Audit history", value: "Kept permanently, can’t be edited" },
                { label: "Hosting region", value: "Mumbai (ap-south-1)" },
              ]}
            />
          </Section>
        </div>
      </div>
    </>
  );
}
