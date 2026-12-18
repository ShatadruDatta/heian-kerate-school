import type { IsoDate } from "@/lib/dates";

export type EventKind = "Grading" | "Tournament" | "Camp" | "Seminar";

export type SchoolEvent = {
  slug: string;
  title: string;
  kind: EventKind;
  date: IsoDate;
  endDate?: IsoDate;
  time: string;
  venue: string;
  address: string;
  fee: number;
  closesOn: IsoDate;
  eligibility: string;
  summary: string;
  details: string[];
  capacity: number;
  entries: number;
  published: boolean;
};

/** Sample events. Dates are fixed around the demo period (December 2026). */
export const EVENTS: SchoolEvent[] = [
  {
    slug: "winter-grading-2026",
    title: "Winter grading 2026",
    kind: "Grading",
    date: "2026-12-27",
    time: "08:30–13:00",
    venue: "Salt Lake indoor court",
    address: "CK Market, Sector II, Salt Lake, Kolkata 700091",
    fee: 600,
    closesOn: "2026-12-22",
    eligibility: "Students recommended by their Centre Manager, with 75% attendance since their last grading.",
    summary: "Kyu grading for all three centres. Students show kihon, kata and kumite to a panel of senior examiners.",
    details: [
      "Report by 08:15 in a clean, pressed gi with your current belt. Bring your record book.",
      "White to orange belts grade first (08:30). Green belts and above from 10:45.",
      "Parents may watch from the gallery. Please keep the floor clear.",
      "Results and certificates are given out at your centre in the first week of January.",
    ],
    capacity: 80,
    entries: 54,
    published: true,
  },
  {
    slug: "inter-centre-kata-meet",
    title: "Inter-centre kata meet",
    kind: "Tournament",
    date: "2027-01-17",
    time: "09:00–15:00",
    venue: "Lake Town community hall",
    address: "Block A, Lake Town, Kolkata 700089",
    fee: 500,
    closesOn: "2027-01-08",
    eligibility: "Open to all students from yellow belt. Age groups: under 10, 10–13, 14 and over.",
    summary: "A friendly team and individual kata competition between Dum Dum, Lake Town and Salt Lake.",
    details: [
      "Individual kata: one compulsory and one free-choice kata per round.",
      "Team kata: three students from the same centre and age group.",
      "Medals for the top three in each category. Every entrant gets a participation certificate.",
      "Lunch is provided for competitors. Families can buy snacks at the hall.",
    ],
    capacity: 120,
    entries: 37,
    published: true,
  },
  {
    slug: "bengal-state-championship-2027",
    title: "Bengal State Karate Championship",
    kind: "Tournament",
    date: "2027-02-14",
    endDate: "2027-02-15",
    time: "From 08:00 both days",
    venue: "Netaji Indoor Stadium",
    address: "Eden Gardens, B.B.D. Bagh, Kolkata 700021",
    fee: 1200,
    closesOn: "2027-01-25",
    eligibility: "Selected students only: invitations go out after the inter-centre meet.",
    summary: "The state association's annual championship in kata and kumite. HEIAN enters a selected squad.",
    details: [
      "Squad training on Saturdays at Salt Lake from 23 January.",
      "Entry includes the association's registration and insurance.",
      "Students travel with their Centre Manager. Consent forms are required.",
    ],
    capacity: 24,
    entries: 9,
    published: true,
  },
  {
    slug: "summer-camp-2027",
    title: "Summer training camp",
    kind: "Camp",
    date: "2027-05-20",
    endDate: "2027-05-24",
    time: "07:00–10:00 daily",
    venue: "Salt Lake indoor court",
    address: "CK Market, Sector II, Salt Lake, Kolkata 700091",
    fee: 2500,
    closesOn: "2027-05-05",
    eligibility: "All students aged 8 and over.",
    summary: "Five mornings of kata, conditioning and self-defence before the summer break.",
    details: ["Includes a camp T-shirt and a closing demonstration for families on the last day."],
    capacity: 60,
    entries: 0,
    published: false,
  },
  {
    slug: "district-kumite-cup-2026",
    title: "North 24 Parganas kumite cup",
    kind: "Tournament",
    date: "2026-11-22",
    time: "09:00–17:00",
    venue: "Barasat stadium hall",
    address: "Barasat, North 24 Parganas 700124",
    fee: 700,
    closesOn: "2026-11-10",
    eligibility: "Green belt and above, aged 10 and over.",
    summary: "District kumite competition. HEIAN entered 14 students and brought home 6 medals.",
    details: ["Results are listed below."],
    capacity: 20,
    entries: 14,
    published: true,
  },
  {
    slug: "self-defence-seminar-2026",
    title: "Self-defence seminar for girls",
    kind: "Seminar",
    date: "2026-10-04",
    time: "10:00–12:30",
    venue: "Dum Dum hall 2",
    address: "41 Nagerbazar Road, Kolkata 700028",
    fee: 0,
    closesOn: "2026-10-01",
    eligibility: "Free and open to students and their friends aged 10 and over.",
    summary: "Practical safety and awareness session run with a visiting instructor.",
    details: ["Thank you to the 38 students and parents who came."],
    capacity: 40,
    entries: 38,
    published: true,
  },
];

export function eventBySlug(slug: string) {
  return EVENTS.find((event) => event.slug === slug);
}

export function upcomingEvents(today: IsoDate) {
  return EVENTS.filter((e) => e.published && (e.endDate ?? e.date) >= today).sort((a, b) => a.date.localeCompare(b.date));
}

export function pastEvents(today: IsoDate) {
  return EVENTS.filter((e) => e.published && (e.endDate ?? e.date) < today).sort((a, b) => b.date.localeCompare(a.date));
}

export const KUMITE_CUP_RESULTS = [
  { place: "Gold", category: "Boys 12–13, −40 kg", name: "Arnav Chakraborty", centre: "Salt Lake" },
  { place: "Gold", category: "Girls 14–15, −48 kg", name: "Ananya Sinha", centre: "Salt Lake" },
  { place: "Silver", category: "Boys 10–11, −35 kg", name: "Rudra Majumdar", centre: "Dum Dum" },
  { place: "Silver", category: "Girls 12–13, −42 kg", name: "Ishani Haldar", centre: "Salt Lake" },
  { place: "Bronze", category: "Boys 14–15, −55 kg", name: "Soham Guha", centre: "Lake Town" },
  { place: "Bronze", category: "Girls 10–11, −32 kg", name: "Pihu Lahiri", centre: "Dum Dum" },
];

export const EVENT_KIND_TONE: Record<EventKind, "good" | "warn" | "neutral" | "ink"> = {
  Grading: "ink",
  Tournament: "warn",
  Camp: "good",
  Seminar: "neutral",
};
