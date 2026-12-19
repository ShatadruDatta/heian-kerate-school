import type { Metadata } from "next";
import { PolicyPage } from "@/components/site/policy-page";

export const metadata: Metadata = { title: "Terms of use", description: "Terms for using the HEIAN Karate School website and Student portal." };

export default function TermsPage() {
  return (
    <PolicyPage title="Terms of use" updated="18 December 2026">
      <h2>The website and portal</h2>
      <p>This website and the Student portal are run by HEIAN Karate School for its students and their families. By signing in you agree to these terms.</p>
      <h2>Your account</h2>
      <ul>
        <li>Sign in with the mobile number registered with the school. Don’t share one-time codes with anyone.</li>
        <li>Keep your contact details up to date using the request form in the portal.</li>
      </ul>
      <h2>Fees</h2>
      <ul>
        <li>The monthly training fee is invoiced on the 1st and due by the 15th.</li>
        <li>Late fees replace each other rather than adding up: ₹10 after one missed month, ₹50 after two, ₹100 after three.</li>
        <li>After three missed months, online payment is paused until the account is settled at the office.</li>
        <li>The admission payment covers the month the student joins.</li>
      </ul>
      <h2>Conduct</h2>
      <p>Students follow the dojo rules their instructor explains at the first class. The school may suspend a student for repeated unsafe behaviour, after speaking to the family.</p>
      <h2>Changes</h2>
      <p>We will post any change to these terms here and tell families through the portal.</p>
    </PolicyPage>
  );
}
