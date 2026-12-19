import type { IsoDate } from "@/lib/dates";

/** Sample website stories, notices and message logs. */

export type Story = {
  slug: string;
  title: string;
  category: "Examinations" | "Achievements" | "Classes" | "School";
  published: IsoDate;
  excerpt: string;
  body: string[];
  state: "Published" | "Draft";
};

export const STORIES: Story[] = [
  {
    slug: "winter-grading-schedule",
    title: "Winter grading schedule",
    category: "Examinations",
    published: "2026-12-16",
    excerpt: "Kyu grading for all centres on Sunday 27 December at Salt Lake. Recommended students can register in the Student portal.",
    body: [
      "Our winter grading takes place on Sunday 27 December at the Salt Lake indoor court. White to orange belts grade from 08:30; green belts and above from 10:45.",
      "Centre Managers have recommended students who are ready. If your child is recommended, you'll see the grading under Events in the Student portal, where you can register and pay the ₹600 fee before 22 December.",
    ],
    state: "Published",
  },
  {
    slug: "junior-kata-results",
    title: "Six medals at the district kumite cup",
    category: "Achievements",
    published: "2026-12-12",
    excerpt: "Fourteen HEIAN students competed in Barasat. Arnav and Ananya took gold in their categories.",
    body: [
      "Fourteen students from all three centres competed at the North 24 Parganas kumite cup on 22 November, returning with two gold, two silver and two bronze medals.",
      "Well done to every competitor, and thank you to the parents who travelled with the team.",
    ],
    state: "Published",
  },
  {
    slug: "holiday-timetable",
    title: "Holiday timetable",
    category: "Classes",
    published: "2026-12-10",
    excerpt: "No classes from 31 December to 2 January. Training resumes on the next scheduled class.",
    body: [
      "All centres close from Thursday 31 December to Saturday 2 January. Classes resume on each batch's next scheduled day.",
      "January fees are due by 15 January as usual.",
    ],
    state: "Published",
  },
  {
    slug: "dojo-photographs",
    title: "New photographs from the training floor",
    category: "School",
    published: "2026-12-18",
    excerpt: "Pictures from junior kata practice at Dum Dum.",
    body: ["A short album from Thursday's junior kata class."],
    state: "Draft",
  },
];

export function storyBySlug(slug: string) {
  return STORIES.find((story) => story.slug === slug);
}

export const GALLERY = [
  { title: "Kata practice", caption: "Junior batch · Dum Dum", category: "Class photographs", centre: "Dum Dum", position: "70% center" },
  { title: "Kiai", caption: "Foundation batch · Lake Town", category: "Class photographs", centre: "Lake Town", position: "40% center" },
  { title: "Winter grading", caption: "Belt examination · Salt Lake", category: "Belt examinations", centre: "Salt Lake", position: "85% center" },
  { title: "Kumite cup squad", caption: "District cup · Barasat", category: "Tournaments", centre: "All centres", position: "55% center" },
  { title: "Bow-in", caption: "Intermediate batch · Salt Lake", category: "Class photographs", centre: "Salt Lake", position: "20% center" },
  { title: "Self-defence seminar", caption: "Open session · Dum Dum", category: "Events", centre: "Dum Dum", position: "62% center" },
];

export type Notice = {
  id: string;
  subject: string;
  channel: "Portal" | "Email" | "WhatsApp" | "SMS";
  date: IsoDate;
  from: string;
  body: string;
  unread?: boolean;
};

export const FAMILY_NOTICES: Notice[] = [
  {
    id: "N-0412",
    subject: "Winter grading schedule",
    channel: "Portal",
    date: "2026-12-16",
    from: "School office",
    body: "Winter grading is on Sunday 27 December at Salt Lake. If your child is recommended, register under Events before 22 December.",
    unread: true,
  },
  {
    id: "N-0405",
    subject: "Holiday timetable",
    channel: "Portal",
    date: "2026-12-10",
    from: "School office",
    body: "No classes from 31 December to 2 January. Training resumes on the next scheduled class.",
  },
  {
    id: "N-0401",
    subject: "Training fee reminder",
    channel: "Email",
    date: "2026-12-10",
    from: "Accounts",
    body: "December training fees are due by 15 December. Pay online in the Student portal or at your centre.",
  },
  {
    id: "N-0377",
    subject: "Receipt available",
    channel: "WhatsApp",
    date: "2026-11-10",
    from: "Accounts",
    body: "Thank you. Your November receipt is ready to download in the Student portal.",
  },
];

export type MessageLog = {
  id: string;
  message: string;
  channel: "Email" | "WhatsApp" | "SMS" | "Portal";
  audience: string;
  recipients: number;
  delivered: number;
  failed: number;
  status: "Delivered" | "Sending" | "Scheduled" | "Published" | "Partly failed";
  sentAt: string;
};

export const MESSAGE_LOG: MessageLog[] = [
  { id: "M-2291", message: "Upcoming grading", channel: "WhatsApp", audience: "Recommended students' guardians", recipients: 24, delivered: 17, failed: 0, status: "Sending", sentAt: "2026-12-18T10:30:00+05:30" },
  { id: "M-2288", message: "Winter grading schedule", channel: "Portal", audience: "All families", recipients: 96, delivered: 96, failed: 0, status: "Published", sentAt: "2026-12-16T09:00:00+05:30" },
  { id: "M-2284", message: "Overdue notice (16th)", channel: "SMS", audience: "Families with overdue fees", recipients: 19, delivered: 18, failed: 1, status: "Partly failed", sentAt: "2026-12-16T08:00:00+05:30" },
  { id: "M-2279", message: "Final fee reminder (14th)", channel: "WhatsApp", audience: "Families with unpaid December fees", recipients: 31, delivered: 31, failed: 0, status: "Delivered", sentAt: "2026-12-14T08:00:00+05:30" },
  { id: "M-2266", message: "Fee reminder (10th)", channel: "Email", audience: "Families with unpaid December fees", recipients: 52, delivered: 50, failed: 2, status: "Partly failed", sentAt: "2026-12-10T08:00:00+05:30" },
  { id: "M-2251", message: "December invoice available", channel: "Email", audience: "All families", recipients: 96, delivered: 96, failed: 0, status: "Delivered", sentAt: "2026-12-01T07:00:00+05:30" },
  { id: "M-2300", message: "Holiday timetable reminder", channel: "SMS", audience: "All families", recipients: 96, delivered: 0, failed: 0, status: "Scheduled", sentAt: "2026-12-29T18:00:00+05:30" },
];

export const WHATSAPP_TEMPLATES = [
  "fee_reminder_v2 (approved)",
  "overdue_notice_v1 (approved)",
  "grading_invitation_v1 (approved)",
  "receipt_ready_v3 (approved)",
  "class_cancelled_v1 (pending approval)",
];

export const FAQS = [
  { q: "How do I pay the monthly fee?", a: "Open Fees and payments, check the invoice and choose Pay. UPI, cards and net banking work through Razorpay. You can also pay cash at your centre; the receipt appears here once the office confirms it." },
  { q: "What happens if a payment is late?", a: "Fees are due by the 15th. After that a late fee applies: ₹10 for one missed month, ₹50 for two. After three missed months online payment is paused and the office will contact you." },
  { q: "Where are my receipts?", a: "Under Payment history. Every confirmed payment has a receipt you can open and print." },
  { q: "My child moved centre. What changes?", a: "The student ID stays the same. The new centre, batch and timetable show here from the transfer date; earlier attendance stays in the history." },
  { q: "How do I update a phone number or medical details?", a: "Use Request profile update on the My child page. The office checks changes to contact numbers before they apply." },
];
