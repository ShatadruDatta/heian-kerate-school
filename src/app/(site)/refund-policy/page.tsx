import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/policy-page";
import { formatPhone } from "@/lib/format";
import { SCHOOL } from "@/lib/school";

export const metadata: Metadata = { title: "Refund policy", description: "When HEIAN Karate School refunds admission, training and event fees." };

export default function RefundPolicyPage() {
  return (
    <PolicyPage title="Refund and cancellation policy" updated="18 December 2026">
      <h2>Admission</h2>
      <p>If the school does not approve an application, everything paid for it is refunded in full to the original payment method, within 7 working days.</p>
      <h2>Monthly training fees</h2>
      <p>Training fees are not refundable once the month has started, except where the school office approves a refund, for example after a duplicate payment.</p>
      <h2>Events and gradings</h2>
      <p>If the school cancels an event, entry fees are refunded in full. If a student withdraws after entries close, the fee is not refunded.</p>
      <h2>How refunds are paid</h2>
      <ul>
        <li>Online payments go back to the same UPI, card or bank account through Razorpay. Banks usually take 5–7 working days.</li>
        <li>Cash payments are refunded at the office or by bank transfer, with a reversal receipt.</li>
      </ul>
      <h2>Ask for a refund</h2>
      <p>
        Contact the office at {SCHOOL.email} or {formatPhone(SCHOOL.phone)} with the receipt number.
      </p>
    </PolicyPage>
  );
}
