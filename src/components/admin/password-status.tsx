import { timestampDateLabel, timestampLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";

/**
 * Where a manager's sign-in password stands: when it was last set, or that the invitation is still
 * open. Never the password itself: Supabase Auth keeps only a hash.
 */
export function PasswordStatus({
  invited,
  passwordSetAt,
  className,
}: {
  invited: boolean;
  passwordSetAt: string | null;
  className?: string;
}) {
  if (invited) return <span className={cn("text-sm text-ochre", className)}>Invite pending</span>;
  // Set before 21 Dec 2026, when the date started being recorded.
  if (!passwordSetAt) return <span className={cn("text-sm text-warm", className)}>Password set</span>;
  return (
    <span className={cn("text-sm text-warm", className)} title={`Set ${timestampLabel(passwordSetAt)}`}>
      Set <time dateTime={passwordSetAt}>{timestampDateLabel(passwordSetAt)}</time>
    </span>
  );
}
