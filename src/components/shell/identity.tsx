import { SignOutButton, type SignOutTo } from "@/components/sign-out-button";

/** Name, role and sign-out. Shown in the header on desktop and at the foot of the phone menu. */
export function Identity({ name, role, to }: { name: string; role: string; to: SignOutTo }) {
  return (
    <div className="flex items-center gap-4 text-sm">
      <div className="min-w-0 text-right max-lg:text-left">
        <p className="truncate font-bold text-ink max-lg:text-paper">{name}</p>
        <p className="text-warm max-lg:text-washi">{role}</p>
      </div>
      <SignOutButton
        to={to}
        className="h-9 shrink-0 rounded-md border border-ink px-3 font-bold text-ink hover:bg-ink hover:text-ivory max-lg:border-washi max-lg:text-paper"
      />
    </div>
  );
}
