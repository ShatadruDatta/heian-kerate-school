import Link from "next/link";
import { SignOutButton, type SignOutTo } from "@/components/sign-out-button";

/**
 * Name, role and sign-out. Shown in the header on desktop and at the foot of the phone menu. With
 * `href`, the name and role link to the person's profile page.
 */
export function Identity({ name, role, to, href }: { name: string; role: string; to: SignOutTo; href?: string }) {
  const who = (
    <>
      <span className="block truncate font-bold text-ink group-hover:underline max-lg:text-paper">{name}</span>
      <span className="block text-warm group-hover:text-ink max-lg:text-washi max-lg:group-hover:text-paper">{role}</span>
    </>
  );
  return (
    <div className="flex items-center gap-4 text-sm">
      {href ? (
        <Link
          href={href}
          title="Edit your profile"
          className="group min-w-0 rounded-md text-right underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-vermilion focus-visible:ring-offset-4 focus-visible:ring-offset-ivory max-lg:text-left max-lg:focus-visible:ring-offset-ink"
        >
          <span className="sr-only">Edit your profile: </span>
          {who}
        </Link>
      ) : (
        <div className="min-w-0 text-right max-lg:text-left">{who}</div>
      )}
      <SignOutButton
        to={to}
        className="h-9 shrink-0 rounded-md border border-ink px-3 font-bold text-ink hover:bg-ink hover:text-ivory max-lg:border-washi max-lg:text-paper"
      />
    </div>
  );
}
