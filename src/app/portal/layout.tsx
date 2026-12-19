import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/shell/app-shell";
import type { NavGroup, TabItem } from "@/components/shell/app-nav";
import { Identity } from "@/components/shell/identity";
import { getFamily } from "@/lib/data/portal";

export const metadata: Metadata = {
  title: { template: "%s | HEIAN Student portal", default: "Student portal | HEIAN Karate School" },
  robots: { index: false, follow: false },
};

const NAV: NavGroup[] = [
  {
    items: [
      { href: "/portal", label: "Dashboard", exact: true },
      { href: "/portal/child", label: "My child" },
      { href: "/portal/centre", label: "Centre and batch" },
      { href: "/portal/fees", label: "Fees and payments" },
      { href: "/portal/payments", label: "Payment history" },
      { href: "/portal/belts", label: "Belt progression" },
      { href: "/portal/attendance", label: "Attendance history" },
      { href: "/portal/events", label: "My events" },
      { href: "/portal/notices", label: "Notices" },
      { href: "/portal/help", label: "Help and support" },
    ],
  },
];

const TABS: TabItem[] = [
  { href: "/portal", label: "Home", icon: "home", exact: true },
  { href: "/portal/fees", label: "Fees", icon: "fees" },
  { href: "/portal/attendance", label: "Attendance", icon: "register" },
  { href: "/portal/belts", label: "Belts", icon: "grading" },
];

async function FamilyIdentity() {
  const { displayName } = await getFamily();
  return <Identity name={displayName} role="Student portal" to="family" />;
}

/** Which child the portal is showing, with a way to switch when there's more than one. */
async function ChildSwitcher() {
  const { students, active } = await getFamily();
  if (!active) return null;
  return (
    <div className="hidden items-center gap-3 border-r border-washi pr-4 sm:flex">
      <div className="text-right text-sm leading-tight">
        <p className="font-bold">{active.name}</p>
        <p className="text-warm tabular-nums">{active.code}</p>
      </div>
      {students.length > 1 ? (
        <Link href="/portal/choose-student" className="text-sm font-bold text-vermilion hover:underline">
          Switch
        </Link>
      ) : null}
    </div>
  );
}

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <AppShell signOutTo="family"
      area="Student portal"
      home="/portal"
      groups={NAV}
      tabs={TABS}
      identity={<FamilyIdentity />}
      headerSlot={
        <Suspense fallback={null}>
          <ChildSwitcher />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
