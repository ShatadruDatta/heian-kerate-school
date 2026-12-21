import type { Metadata } from "next";
import { AppShell } from "@/components/shell/app-shell";
import type { NavGroup } from "@/components/shell/app-nav";
import { Identity } from "@/components/shell/identity";
import { requireSuperAdmin } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: { template: "%s | HEIAN Super Admin", default: "Super Admin | HEIAN Karate School" },
  robots: { index: false, follow: false },
};

const NAV: NavGroup[] = [
  { items: [{ href: "/admin", label: "Overview", exact: true }] },
  {
    label: "People",
    items: [
      { href: "/admin/admissions", label: "Admissions" },
      { href: "/admin/students", label: "Students" },
      { href: "/admin/managers", label: "Centre managers" },
      { href: "/admin/users", label: "Users and roles" },
    ],
  },
  {
    label: "Training",
    items: [
      { href: "/admin/centres", label: "Training centres" },
      { href: "/admin/batches", label: "Batches" },
      { href: "/admin/attendance", label: "Attendance" },
      { href: "/admin/belts", label: "Belts and gradings" },
      { href: "/admin/examinations", label: "Examinations" },
      { href: "/admin/events", label: "Events" },
    ],
  },
  {
    label: "Fees",
    items: [
      { href: "/admin/collections", label: "Collections" },
      { href: "/admin/invoices", label: "Invoices" },
      { href: "/admin/overdue", label: "Overdue accounts" },
      { href: "/admin/fees", label: "Fee structures" },
      { href: "/admin/billing", label: "Billing and penalties" },
      { href: "/admin/reconciliation", label: "Reconciliation" },
      { href: "/admin/receipts", label: "Receipts" },
    ],
  },
  {
    label: "School",
    items: [
      { href: "/admin/notifications", label: "Notifications" },
      { href: "/admin/content", label: "Website content" },
      { href: "/admin/reports", label: "Reports" },
      { href: "/admin/settings", label: "School settings" },
      { href: "/admin/audit", label: "Audit history" },
    ],
  },
];

async function AdminIdentity() {
  const viewer = await requireSuperAdmin();
  return <Identity name={viewer.fullName || viewer.email || "Super Admin"} role="Super Admin" to="staff" href="/admin/profile" />;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <AppShell signOutTo="staff" area="Super Admin" home="/admin" groups={NAV} identity={<AdminIdentity />}>
      {children}
    </AppShell>
  );
}
