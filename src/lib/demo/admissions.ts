import type { IsoDate } from "@/lib/dates";

export type ApplicationStatus = "Submitted" | "Payment pending" | "Documents pending" | "Approved" | "Rejected";

export type Application = {
  id: string;
  applicant: string;
  dob: IsoDate;
  gender: "female" | "male";
  centre: string;
  batch: string;
  guardian: string;
  relationship: string;
  mobile: string;
  email: string | null;
  submittedOn: IsoDate;
  payment: "Verified" | "Pending" | "Failed" | "Not started";
  status: ApplicationStatus;
  checks: { item: string; state: "Verified" | "Pending" | "Missing" }[];
  medical: string;
  prior: string | null;
  notes?: string;
};

const checks = (photo: "Verified" | "Pending" | "Missing", payment: "Verified" | "Pending" | "Missing", birth: "Verified" | "Pending" | "Missing" = "Verified") => [
  { item: "Guardian details and mobile (OTP)", state: "Verified" as const },
  { item: "Birth certificate", state: birth },
  { item: "Student photograph", state: photo },
  { item: "Medical declaration", state: "Verified" as const },
  { item: "Admission fee (₹1,500)", state: payment },
];

/** Sample applications waiting in the admissions queue. */
export const APPLICATIONS: Application[] = [
  {
    id: "A-2026-0118",
    applicant: "Anya Sen",
    dob: "2017-05-09",
    gender: "female",
    centre: "Lake Town",
    batch: "Foundation",
    guardian: "Rituparna Sen",
    relationship: "Mother",
    mobile: "+919000031118",
    email: "rituparna.sen@heian.example",
    submittedOn: "2026-12-17",
    payment: "Pending",
    status: "Payment pending",
    checks: checks("Verified", "Pending"),
    medical: "No conditions declared.",
    prior: null,
    notes: "Razorpay order created 17 Dec 19:42. Payment not captured yet.",
  },
  {
    id: "A-2026-0117",
    applicant: "Vihaan Basu",
    dob: "2014-08-22",
    gender: "male",
    centre: "Salt Lake",
    batch: "Intermediate",
    guardian: "Indranil Basu",
    relationship: "Father",
    mobile: "+919000031117",
    email: null,
    submittedOn: "2026-12-16",
    payment: "Verified",
    status: "Submitted",
    checks: checks("Verified", "Verified"),
    medical: "Mild asthma; carries an inhaler.",
    prior: "Orange belt from another Shotokan dojo (certificate attached).",
  },
  {
    id: "A-2026-0116",
    applicant: "Diya Mukherjee",
    dob: "2019-01-30",
    gender: "female",
    centre: "Dum Dum",
    batch: "Foundation",
    guardian: "Sudeshna Mukherjee",
    relationship: "Mother",
    mobile: "+919000031116",
    email: "sudeshna.m@heian.example",
    submittedOn: "2026-12-15",
    payment: "Verified",
    status: "Documents pending",
    checks: checks("Missing", "Verified", "Pending"),
    medical: "No conditions declared.",
    prior: null,
    notes: "Asked the family for a clearer birth certificate scan on 16 Dec.",
  },
  {
    id: "A-2026-0115",
    applicant: "Reyansh Pal",
    dob: "2016-11-12",
    gender: "male",
    centre: "Dum Dum",
    batch: "Junior kata",
    guardian: "Tapas Pal",
    relationship: "Father",
    mobile: "+919000031115",
    email: null,
    submittedOn: "2026-12-12",
    payment: "Failed",
    status: "Payment pending",
    checks: checks("Verified", "Pending"),
    medical: "Allergic to peanuts.",
    prior: null,
    notes: "UPI payment failed twice (bank declined). Family will pay cash at the centre.",
  },
  {
    id: "A-2026-0112",
    applicant: "Oishi Bhattacharya",
    dob: "2018-03-03",
    gender: "female",
    centre: "Lake Town",
    batch: "Foundation",
    guardian: "Madhumita Bhattacharya",
    relationship: "Mother",
    mobile: "+919000031112",
    email: "madhumita.b@heian.example",
    submittedOn: "2026-12-04",
    payment: "Verified",
    status: "Approved",
    checks: checks("Verified", "Verified"),
    medical: "No conditions declared.",
    prior: null,
  },
  {
    id: "A-2026-0109",
    applicant: "Kunal Dey",
    dob: "2011-07-19",
    gender: "male",
    centre: "Salt Lake",
    batch: "Intermediate",
    guardian: "Prasenjit Dey",
    relationship: "Father",
    mobile: "+919000031109",
    email: null,
    submittedOn: "2026-11-27",
    payment: "Not started",
    status: "Rejected",
    checks: checks("Missing", "Missing", "Missing"),
    medical: "—",
    prior: null,
    notes: "Duplicate of an existing record (already enrolled at Salt Lake).",
  },
];

export function applicationById(id: string) {
  return APPLICATIONS.find((a) => a.id === id);
}

export function applicationTone(status: ApplicationStatus) {
  return status === "Approved" ? "good" : status === "Rejected" ? "bad" : status === "Submitted" ? "ink" : "warn";
}
