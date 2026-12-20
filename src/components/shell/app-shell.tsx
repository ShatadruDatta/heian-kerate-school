import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/dojo/logo";
import { SignOutButton, type SignOutTo } from "@/components/sign-out-button";
import { cn } from "@/lib/utils";
import { BottomTabs, MobileMenu, SideNav, type NavGroup, type TabItem } from "./app-nav";

/**
 * Signed-in frame shared by the Student portal, the Attendance portal and the Admin portal:
 * ivory header, dark sidebar on desktop, a menu sheet on phones. The frame is static; `identity`
 * (who is signed in) streams in behind a Suspense boundary.
 */
export function AppShell({
  area,
  home,
  groups,
  identity,
  signOutTo,
  headerSlot,
  tabs,
  children,
}: {
  area: string;
  home: string;
  groups: NavGroup[];
  identity: ReactNode;
  /** Where signing out from the phone menu leads. */
  signOutTo: SignOutTo;
  headerSlot?: ReactNode;
  tabs?: TabItem[];
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-ivory px-4 py-2 font-semibold text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-washi bg-ivory px-3 sm:px-5 lg:h-[76px] lg:px-6">
        {/* The phone menu isn't rendered on the server, so it gets the data-free sign-out button
            rather than the identity block (which would read the session outside a boundary). */}
        <MobileMenu
          area={area}
          groups={groups}
          footer={
            <SignOutButton
              to={signOutTo}
              className="h-11 w-full rounded-md border border-washi px-3 font-bold text-paper hover:bg-white/10"
            />
          }
        />
        <Logo href={home} />
        <div className="ml-auto flex min-w-0 items-center gap-4">
          {headerSlot}
          <div className="hidden lg:block">
            <Suspense fallback={<span className="text-sm font-semibold text-warm">{area}</span>}>{identity}</Suspense>
          </div>
          <span className="text-sm font-semibold text-warm lg:hidden">{area}</span>
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="hidden w-[220px] shrink-0 bg-ink lg:block">
          <div className="sticky top-[76px] max-h-[calc(100dvh-76px)] overflow-y-auto px-2.5 py-7">
            <SideNav area={area} groups={groups} />
          </div>
        </aside>
        <main
          id="main"
          tabIndex={-1}
          className={cn("min-w-0 flex-1 px-4 pt-6 pb-12 outline-none sm:px-6 lg:px-[3%] lg:pt-[34px]", tabs && "pb-28 lg:pb-12")}
        >
          <div className="mx-auto max-w-[1180px]">{children}</div>
        </main>
      </div>
      {tabs ? <BottomTabs tabs={tabs} /> : null}
    </div>
  );
}
