import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/policy-page";
import { formatPhone } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = { title: "Privacy policy", description: "How HEIAN Karate School collects, uses and protects personal information." };

export default function PrivacyPage() {
  return (
    <PolicyPage title="Privacy policy" updated="18 December 2026">
      <h2>What we collect</h2>
      <ul>
        <li>Student details: name, date of birth, gender, blood group, photograph and admission documents.</li>
        <li>Guardian details: name, relationship, mobile number, email and address.</li>
        <li>Medical information and an emergency contact, so instructors can keep students safe.</li>
        <li>Training records: attendance, belt gradings and event entries.</li>
        <li>Payment records. Card and bank details are handled by Razorpay; we never see or store them.</li>
      </ul>
      <h2>How we use it</h2>
      <p>To run admissions and classes, send fee and class notices, issue receipts, and contact you in an emergency. We do not sell personal information or use it for advertising.</p>
      <h2>Who can see it</h2>
      <p>Your family sees only your own children’s records. Centre Managers see the students at their own centres. The school office sees all records. Every change to a record is logged.</p>
      <h2>Photographs</h2>
      <p>We publish photographs of a student on the website only if their family opted in at admission. You can withdraw consent at any time from the Student portal.</p>
      <h2>How long we keep it</h2>
      <p>While the student trains with us, and afterwards for as long as the law requires for financial records. You can ask for a copy of your data or for corrections at any time.</p>
      <h2>Contact</h2>
      <p>
        Questions about privacy: {SCHOOL.email} or {formatPhone(SCHOOL.phone)}.
      </p>
    </PolicyPage>
  );
}
