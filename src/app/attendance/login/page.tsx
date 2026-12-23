import type { Metadata } from "next";
import { Suspense } from "react";
import { TextLink } from "@/components/dojo/actions";
import { AuthShell } from "@/components/auth/auth-shell";
import { CentreLoginForm } from "@/components/auth/centre-login-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getWebsiteData } from "@/lib/data/public";

export const metadata: Metadata = { title: "Attendance portal sign in" };

/**
 * Centre Managers' front door: choose the centre, enter its password, and land on today's batches
 * (/manager). The centres are the open ones the website lists.
 */
export default async function AttendanceLoginPage() {
  const { centres, unavailable } = await getWebsiteData();
  const choices = centres.map((c) => ({ id: c.id, name: c.name, area: c.address || c.city }));

  return (
    <AuthShell
      eyebrow="Attendance portal"
      portal="attendance"
      title="Attendance portal sign in"
      intro="For Centre Managers. Choose your centre and enter its password to see today’s batches and take the register."
      cardTitle="Choose your centre"
      footer={
        <div className="grid gap-1.5">
          <p>
            Super Admin? <TextLink href="/staff/login">Go to the Admin portal</TextLink>
          </p>
          <p>
            Parent or student? <TextLink href="/login">Go to the Student portal</TextLink>
          </p>
        </div>
      }
    >
      {unavailable || choices.length === 0 ? (
        <Alert variant="destructive">
          <AlertDescription>
            {unavailable
              ? "Centres can’t be loaded right now. Try again in a minute."
              : "No centres are open yet. Ask the school office."}
          </AlertDescription>
        </Alert>
      ) : (
        <Suspense>
          <CentreLoginForm centres={choices} />
        </Suspense>
      )}
    </AuthShell>
  );
}
