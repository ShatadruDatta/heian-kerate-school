import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton } from "@/components/admin/page-parts";
import { PageHead } from "@/components/dojo/page-head";
import { requireSuperAdmin } from "@/lib/auth/dal";
import { timestampDateLabel } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { ChangePasswordForm, ProfileForm } from "./profile-forms";

export const metadata: Metadata = { title: "Your profile" };

async function Profile() {
  const viewer = await requireSuperAdmin();
  const supabase = await createClient();
  // The sign-in email comes from Supabase Auth, which is what the password check signs in with.
  const [{ data: auth }, { data: profile }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("profiles").select("password_set_at").eq("id", viewer.id).maybeSingle(),
  ]);
  const email = auth.user?.email ?? viewer.email ?? "";
  const passwordSetAt = profile?.password_set_at ?? null;

  return (
    <div className="grid max-w-2xl gap-10">
      <section aria-labelledby="profile-details-heading" className="grid gap-4">
        <h2 id="profile-details-heading" className="type-display text-2xl">
          Your details
        </h2>
        <ProfileForm fullName={viewer.fullName} phone={viewer.phone} email={email} />
      </section>
      <section aria-labelledby="profile-password-heading" className="grid gap-4">
        <div className="grid gap-1">
          <h2 id="profile-password-heading" className="type-display text-2xl">
            Password
          </h2>
          {passwordSetAt ? (
            <p className="text-sm text-warm">
              Last changed <time dateTime={passwordSetAt}>{timestampDateLabel(passwordSetAt)}</time>.
            </p>
          ) : null}
        </div>
        <ChangePasswordForm email={email} />
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageHead eyebrow="Super Admin" title="Your profile" sub="Your name, mobile number and the password you sign in with." />
      <Suspense fallback={<FormSkeleton />}>
        <Profile />
      </Suspense>
    </>
  );
}
