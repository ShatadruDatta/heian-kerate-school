import type { Metadata } from "next";
import { AppShell } from "@/components/shell/app-shell";
import type { NavGroup, TabItem } from "@/components/shell/app-nav";
import { Identity } from "@/components/shell/identity";
import { requireManager } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: { template: "%s | HEIAN Attendance portal", default: "Attendance portal | HEIAN Karate School" },
  robots: { index: false, follow: false },
};

const NAV: NavGroup[] = [
  {
    items: [
      { href: "/manager", label: "Training day", exact: true },
      { href: "/manager/registers", label: "Saved registers" },
      { href: "/manager/students", label: "Assigned students" },
      { href: "/manager/schedule", label: "Batch schedule" },
      { href: "/manager/grading", label: "Record grading" },
    ],
  },
];

const TABS: TabItem[] = [
  { href: "/manager", label: "Today", icon: "register", exact: true },
  { href: "/manager/students", label: "Students", icon: "students" },
  { href: "/manager/schedule", label: "Schedule", icon: "schedule" },
  { href: "/manager/grading", label: "Grading", icon: "grading" },
];

async function ManagerIdentity() {
  const viewer = await requireManager();
  return <Identity name={viewer.fullName || viewer.email || "Centre Manager"} role="Centre Manager" to="attendance" />;
}

export default function ManagerLayout({ children }: LayoutProps<"/manager">) {
  return (
    <AppShell signOutTo="attendance" area="Attendance portal" home="/manager" groups={NAV} tabs={TABS} identity={<ManagerIdentity />}>
      {children}
    </AppShell>
  );
}
