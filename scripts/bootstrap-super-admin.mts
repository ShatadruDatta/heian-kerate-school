/**
 * Creates the first Super Admin. Run once per environment:
 *
 *   npm run bootstrap:super-admin -- --email owner@example.com --name "Full Name"
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SITE_URL and SUPABASE_SECRET_KEY from .env.local.
 * Sends a Supabase invitation (the person chooses a password from the email), then grants the
 * super_admin role. Refuses if a Super Admin already exists unless --additional is passed.
 */
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";

const { values } = parseArgs({
  options: {
    email: { type: "string" },
    name: { type: "string" },
    additional: { type: "boolean", default: false },
  },
});

function exit(message: string): never {
  console.error(`\n${message}\n`);
  process.exit(1);
}

const email = values.email?.trim().toLowerCase();
const fullName = values.name?.trim();
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !fullName) {
  exit('Usage: npm run bootstrap:super-admin -- --email owner@example.com --name "Full Name"');
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
if (!url || !secret) exit("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");

const supabase = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });

const { data: org, error: orgError } = await supabase
  .from("organizations")
  .select("id, name")
  .eq("is_default", true)
  .single();
if (orgError || !org) exit(`Couldn't find the school record. Have the migrations run? (${orgError?.message})`);

const { count: existingAdmins, error: countError } = await supabase
  .from("user_roles")
  .select("user_id", { count: "exact", head: true })
  .eq("organization_id", org.id)
  .eq("role", "super_admin");
if (countError) exit(`Couldn't check existing Super Admins: ${countError.message}`);
if ((existingAdmins ?? 0) > 0 && !values.additional) {
  exit("A Super Admin already exists. Pass --additional to add another one deliberately.");
}

// Reuse an existing account with this email (for example, someone already invited), otherwise invite.
const { data: existing } = await supabase.from("profiles").select("id").eq("email", email).maybeSingle();
let userId = existing?.id as string | undefined;
let invited = false;

if (!userId) {
  const { data, error } = await supabase.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName },
    redirectTo: `${site}/staff/set-password`,
  });
  if (error || !data.user) exit(`The invitation couldn't be sent: ${error?.message}`);
  userId = data.user.id;
  invited = true;
}

const { data: familyRoles } = await supabase
  .from("user_roles")
  .select("role")
  .eq("user_id", userId)
  .in("role", ["guardian", "student"]);
if (familyRoles?.length) exit("This account belongs to a family. Use a separate email for staff access.");

const steps = [
  supabase.from("profiles").update({ full_name: fullName, is_active: true }).eq("id", userId),
  supabase
    .from("user_roles")
    .upsert({ user_id: userId, organization_id: org.id, role: "super_admin" }, { ignoreDuplicates: true }),
  supabase.from("staff_profiles").upsert({ user_id: userId, organization_id: org.id, title: "Super Admin" }),
];
for (const step of steps) {
  const { error } = await step;
  if (error) exit(`Setup failed: ${error.message}`);
}

await supabase.from("audit_logs").insert({
  organization_id: org.id,
  actor_id: null,
  action: "staff.super_admin_bootstrapped",
  entity_type: "profiles",
  entity_id: userId,
  context: { email, via: "scripts/bootstrap-super-admin.mts" },
});

console.log(
  invited
    ? `\n${fullName} is now Super Admin of ${org.name}. An invitation email is on its way to ${email}.\n`
    : `\n${fullName} (${email}) is now Super Admin of ${org.name}. They can sign in at ${site}/staff/login.\n`,
);
