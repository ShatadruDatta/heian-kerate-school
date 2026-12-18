/**
 * Loads the fictional demo dataset into a DEVELOPMENT Supabase project:
 *
 *   npm run seed:demo
 *
 * 1. Creates the demo staff sign-ins (one Super Admin, three Centre Managers) through the Auth
 *    admin API, or resets their password if they already exist.
 * 2. Runs supabase/demo/demo-data.sql through the Supabase Management API.
 *
 * Reads from .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_ACCESS_TOKEN,
 * DEMO_STAFF_PASSWORD and ALLOW_DEMO_SEED=true (a guard so it never runs against production).
 */
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

function exit(message: string): never {
  console.error(`\n${message}\n`);
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const accessToken = process.env.SUPABASE_ACCESS_TOKEN;
const password = process.env.DEMO_STAFF_PASSWORD;

if (process.env.ALLOW_DEMO_SEED !== "true") {
  exit("Demo data is only for development projects. Set ALLOW_DEMO_SEED=true in .env.local to continue.");
}
if (!url || !secret || !accessToken) {
  exit("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_ACCESS_TOKEN in .env.local first.");
}
if (!password || password.length < 12 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
  exit("Set DEMO_STAFF_PASSWORD in .env.local: at least 12 characters with lower case, upper case and a digit.");
}

const projectRef = new URL(url).hostname.split(".")[0];
const supabase = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });

// Ids match supabase/demo/demo-data.sql.
const staff = [
  { id: "a1000000-0000-4000-8000-000000000001", email: "admin@heian.example", name: "Demo Admin" },
  { id: "a1000000-0000-4000-8000-000000000011", email: "s.sen@heian.example", name: "Subhajit Sen" },
  { id: "a1000000-0000-4000-8000-000000000012", email: "a.roy@heian.example", name: "Anjali Roy" },
  { id: "a1000000-0000-4000-8000-000000000013", email: "m.das@heian.example", name: "Mitali Das" },
];

for (const person of staff) {
  const { data: found } = await supabase.auth.admin.getUserById(person.id);
  if (found.user) {
    const { error } = await supabase.auth.admin.updateUserById(person.id, { password });
    if (error) exit(`Couldn't update ${person.email}: ${error.message}`);
    continue;
  }
  const { error } = await supabase.auth.admin.createUser({
    id: person.id,
    email: person.email,
    password,
    email_confirm: true,
    user_metadata: { full_name: person.name },
  });
  if (error) exit(`Couldn't create ${person.email}: ${error.message}`);
}
console.log(`Demo staff sign-ins ready (${staff.length}).`);

const sql = await readFile(new URL("../supabase/demo/demo-data.sql", import.meta.url), "utf8");
const response = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query: sql }),
});
const body = await response.text();
if (!response.ok) exit(`Loading demo data failed (${response.status}): ${body.slice(0, 500)}`);

const [counts] = JSON.parse(body) as Record<string, number>[];
console.log("Demo data loaded:", counts);
console.log(`
Sign in at /staff/login with the password in DEMO_STAFF_PASSWORD:
  Super Admin       admin@heian.example
  Dum Dum manager   s.sen@heian.example
  Lake Town manager a.roy@heian.example
  Salt Lake manager m.das@heian.example

Families sign in at /login with a test number and code 123456:
  +91 90000 00001  Sutapa Mitra   (Nayan, DOB 12 Jun 2015 · Tara, DOB 3 Sep 2019)
  +91 90000 00002  Anindita Roy   (Maya, DOB 20 Feb 2014: three months overdue, checkout frozen)
  +91 90000 00003  Debashis Sen   (Aarush, DOB 8 Nov 2016: one month overdue)
`);
