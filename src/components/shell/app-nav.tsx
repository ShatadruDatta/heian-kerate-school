"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import {
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  Home,
  Medal,
  Menu,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; exact?: boolean };
export type NavGroup = { label?: string; items: NavItem[] };
export type TabIcon = "home" | "register" | "students" | "schedule" | "grading" | "fees";
export type TabItem = { href: string; label: string; icon: TabIcon; exact?: boolean };

const icons: Record<TabIcon, LucideIcon> = {
  home: Home,
  register: ClipboardCheck,
  students: Users,
  schedule: CalendarDays,
  grading: Medal,
  fees: CreditCard,
};

function isCurrent(pathname: string, item: { href: string; exact?: boolean }) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** The best match wins, so /admin/students/x highlights Students, not Overview. */
function currentHref(pathname: string, groups: NavGroup[]) {
  const matches = groups.flatMap((g) => g.items).filter((item) => isCurrent(pathname, item));
  return matches.sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

type NavListProps = { area: string; groups: NavGroup[]; onNavigate?: () => void };

function NavListView({ area, groups, onNavigate, pathname }: NavListProps & { pathname: string | null }) {
  const active = pathname ? currentHref(pathname, groups) : undefined;
  return (
    <nav aria-label={area}>
      <p className="type-eyebrow mx-2.5 mb-4 text-[#CABBAC]">{area}</p>
      {groups.map((group, index) => (
        <div key={group.label ?? index} className={cn(index > 0 && "mt-5")}>
          {group.label ? <p className="mx-3 mb-1.5 text-[11px] font-semibold text-[#9C8F82]">{group.label}</p> : null}
          <ul className="grid gap-0.5">
            {group.items.map((item) => {
              const current = item.href === active;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-semibold text-paper/90 hover:bg-white/8 hover:text-white",
                      current && "bg-vermilion text-white hover:bg-vermilion",
                    )}
                  >
                    <span aria-hidden className={cn("text-xs text-[#9C8F82]", current && "text-white/80")}>
                      ›
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function LiveNavList(props: NavListProps) {
  return <NavListView {...props} pathname={usePathname()} />;
}

/**
 * The current path is request data on dynamic routes, so it streams in behind Suspense; until
 * then the same list renders without a highlighted item.
 */
function NavList(props: NavListProps) {
  return (
    <Suspense fallback={<NavListView {...props} pathname={null} />}>
      <LiveNavList {...props} />
    </Suspense>
  );
}

export function SideNav({ area, groups }: { area: string; groups: NavGroup[] }) {
  return <NavList area={area} groups={groups} />;
}

export function MobileMenu({ area, groups, footer }: { area: string; groups: NavGroup[]; footer?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="-ml-1 inline-flex size-11 items-center justify-center rounded-md text-ink hover:bg-sand lg:hidden"
      >
        <Menu className="size-6" aria-hidden />
      </SheetTrigger>
      <SheetContent side="left" className="w-[284px] overflow-y-auto border-none bg-ink px-3 py-6 text-paper">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Pages in the {area}</SheetDescription>
        <NavList area={area} groups={groups} onNavigate={() => setOpen(false)} />
        {footer ? <div className="mt-auto border-t border-white/10 px-2.5 pt-5">{footer}</div> : null}
      </SheetContent>
    </Sheet>
  );
}

/** Phone tab bar for the screens used on the training floor. */
export function BottomTabs({ tabs }: { tabs: TabItem[] }) {
  return (
    <Suspense fallback={<BottomTabsView tabs={tabs} pathname={null} />}>
      <LiveBottomTabs tabs={tabs} />
    </Suspense>
  );
}

function LiveBottomTabs({ tabs }: { tabs: TabItem[] }) {
  return <BottomTabsView tabs={tabs} pathname={usePathname()} />;
}

function BottomTabsView({ tabs, pathname }: { tabs: TabItem[]; pathname: string | null }) {
  const active = pathname
    ? tabs.filter((tab) => isCurrent(pathname, tab)).sort((a, b) => b.href.length - a.href.length)[0]?.href
    : undefined;
  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-washi bg-ivory pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((tab) => {
          const Icon = icons[tab.icon];
          const current = tab.href === active;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-bold text-warm",
                  current && "text-vermilion",
                )}
              >
                {current ? <span aria-hidden className="absolute top-0 h-[3px] w-10 bg-vermilion" /> : null}
                <Icon className="size-5" aria-hidden />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
