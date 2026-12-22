# HEIAN Karate School

Web application for HEIAN Karate School: public site, admissions, fees, training records and the staff portal.
Scope, phases and open client decisions are in [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).

**Status: Phase 1A built, plus a clickable design of every Phase 1 screen.** The public site, admissions, the
Student portal, the Attendance portal (Centre Managers) and the Admin portal (Super Admin) are all designed and filled with fictional data.
See [What is real and what is sample](#what-is-real-and-what-is-sample) before relying on any screen.

## Stack

- Next.js 16 (App Router, Cache Components, Turbopack), React 19, TypeScript, Tailwind CSS 4, shadcn/ui.
- Supabase: Postgres with row-level security, Auth (SMS OTP through Twilio for families, email and password for
  staff), Storage and Cron. Database access uses `supabase-js` and SQL migrations, with no ORM.
- Zod for validation, Vitest for unit tests, pgTAP for database tests, Playwright for browser tests.

Note: this Next.js version differs from older releases (for example, `middleware.ts` is now `src/proxy.ts`).
Read the guides in `node_modules/next/dist/docs/` before changing framework-level code. See [AGENTS.md](AGENTS.md).

## Run it locally

You need Node 22.18 or later and Docker (for the local Supabase stack).

```bash
npm install
cp supabase/.env.example supabase/.env   # placeholder Twilio values are fine locally
npm run db:start                          # starts Postgres, Auth, Studio and Mailpit; prints the keys
cp .env.example .env.local                # paste the publishable and secret keys from the previous step
npm run dev
```

Then create the first Super Admin. The invitation email arrives in Mailpit (the URL is printed by
`npm run db:start`, usually http://127.0.0.1:54324):

```bash
npm run bootstrap:super-admin -- --email you@example.com --name "Your Name"
```

Families sign in at `/login`. Locally, SMS is never sent: the test numbers in
[supabase/config.jsonc](supabase/config.jsonc) (for example `9000000001`) accept the code `123456`.
Phone numbers that match a guardian record are linked to that guardian's children automatically.

## Demo data

`npm run seed:demo` loads a fictional school into a **development** Supabase project: three centres, five
batches, 99 students with guardians, and about eight weeks of attendance. It needs `ALLOW_DEMO_SEED=true`,
`DEMO_STAFF_PASSWORD`, `SUPABASE_SECRET_KEY` and `SUPABASE_ACCESS_TOKEN` in `.env.local`, and refuses to run
without the first. Never run it against production.

The site has three sign-in pages, linked from the header and footer:

- **Student portal** (`/login`): parents and students, mobile number and one-time code. Opens on `/portal`.
- **Attendance portal** (`/attendance/login`): Centre Managers choose their centre and enter its password.
  Opens on today's batches at their centre (`/manager`), where they take the register.
- **Admin portal** (`/staff/login`): the Super Admin, email and password. Opens on `/admin`.

A Centre Manager who signs in at the Admin portal with their email is sent on to `/manager`.

Demo sign-ins:

| Who | Sign in at | Account |
| --- | --- | --- |
| Super Admin | `/staff/login` | `admin@heian.example` |
| Centre Manager, Dum Dum | `/attendance/login` | `s.sen@heian.example` |
| Centre Manager, Lake Town | `/attendance/login` | `a.roy@heian.example` |
| Centre Manager, Salt Lake | `/attendance/login` | `m.das@heian.example` |
| Sutapa Mitra (Nayan and Tara) | `/login` | `9000000001` |
| Anindita Roy (Maya) | `/login` | `9000000002` |
| Debashis Sen (Aarush) | `/login` | `9000000003` |

Staff accounts use the password in `DEMO_STAFF_PASSWORD`. Family numbers are Supabase test numbers: the code is
always `123456` and no SMS is sent. After the code, choose the child.

## What is real and what is sample

**Real** (read from and written to Supabase, with row-level security):

- Sign-in for staff and families, roles, and which centres a manager can see.
- Centre Manager passwords: the Super Admin can set a new one from the Password column on Centres (or the
  manager's page). It's shown once to pass on; Supabase keeps only a hash, so nobody can see a password later.
  The column shows when each password was last set (`profiles.password_set_at`, kept by a database trigger).
- Attendance portal sign-in (`/attendance/login`): a manager chooses their centre and types that password.
  `POST /api/attendance/sign-in` tries it against the centre's active managers and signs in the one it
  belongs to, so every register still shows who took it. Give each manager at a centre a different
  password. The route signs in with the secret key and sends the visitor's IP in `sb-forwarded-for`, so
  Supabase's sign-in limit (30 attempts per 5 minutes) applies to each visitor rather than to the server.
  This needs "IP address forwarding" (`security_sb_forwarded_for_enabled`) on in the project's Auth
  settings; it was turned on for the hosted project on 22 Dec 2026, and any new project needs it too.
- Centres, batches and class times, Centre Managers, students and guardians. Only the Super Admin creates
  batches or changes class times (Admin portal → Batches); Centre Managers see their schedule read-only.
- Attendance: managers save registers in the Attendance portal (`/manager/register/…`); the Super Admin corrects them on
  `/admin/attendance/…`. Saves go through the `save_attendance` database function. Every change is in the
  audit history.
- The public class timetable, centre pages and instructors.
- The website gallery: the Super Admin uploads photos and videos from Website content (`/admin/content`), and
  they show on `/gallery`. Files go from the browser straight into the public `gallery` storage bucket
  through a one-off upload link. The server then checks each file's type and size and lists it, but only
  after the uploader confirms photo consent. Removing an item deletes the file too.

**Sample** (fixed fictional data in [src/lib/demo](src/lib/demo), marked with a "Sample data" tag on screen):

- Fees, invoices, payments, receipts, late fees, refunds and reconciliation (Phase 1C).
- Admissions applications and the online payment step (Phase 1B).
- Belts, gradings, examinations and events (Phase 2).
- Notices, news and page text on Website content.

Forms on sample screens check what you enter and show the next step, but save nothing to the database
(the admissions wizard keeps answers in the browser tab). Nothing is charged or sent.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on http://localhost:3000 |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates route types, then runs `tsc` |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser smoke tests (Playwright) against a production build: run `npm run build` first |
| `npm run db:start` | Starts the local Supabase stack |
| `npm run db:reset` | Recreates the local database from migrations and `supabase/seed.sql` |
| `npm run db:test` | Runs the pgTAP tests in `supabase/tests/database` |
| `npm run db:types` | Regenerates `src/lib/supabase/database.types.ts` from the local database |
| `npm run bootstrap:super-admin` | Invites the first Super Admin (see above) |
| `npm run seed:demo` | Loads the fictional demo school into a development project (see Demo data) |

## How access control works

Access is checked in three places. The database is the one that matters.

1. **Row-level security** on every table ([supabase/migrations](supabase/migrations)). Policies use helper
   functions in the `private` schema, such as `private.manages_centre(centre_id)` and `private.is_guardian_of(student_id)`.
   The pgTAP tests prove the important rules: a Centre Manager can't see another centre, a guardian sees only
   their own children, and a deactivated account sees nothing.
2. **Server code** ([src/lib/auth/dal.ts](src/lib/auth/dal.ts)): every admin page and Route Handler checks the
   role before reading or writing. Reads and writes run as the signed-in user, so RLS applies.
3. **The proxy** ([src/proxy.ts](src/proxy.ts)) refreshes the session and redirects signed-out visitors.
   It's a convenience, not a security boundary.

The secret key (`SUPABASE_SECRET_KEY`) bypasses RLS. It is used only in [src/lib/supabase/admin.ts](src/lib/supabase/admin.ts),
for actions Supabase reserves for it (inviting and banning users, reading sign-in state, background jobs), and only
after the caller's role has been checked.

## Where things are

```
src/app/            Routes. /login and /portal for families, /staff/* and /admin/* for staff, /api/* for JSON endpoints
src/lib/auth/       Viewer lookup and role checks
src/lib/data/       Server-side reads for pages (admin, manager, portal, public, school)
src/lib/demo/       Fixed sample data for features not built yet (fees, admissions, belts, events, content)
src/components/     dojo/ for the shared design blocks, site/ for the public site, manager/ for the register
src/lib/validation/ Zod schemas shared by forms and Route Handlers
supabase/           Config, migrations, seed data, email templates and pgTAP tests
e2e/                Playwright tests
docs/               Implementation plan
```

## Conventions

- Money will be stored as integer paise (Phase 1C). Times are stored in UTC and shown in Asia/Kolkata.
- Phone numbers are stored in E.164 format (`+919812345678`).
- Every change to a key table is written to `audit_logs` by a trigger. The log can't be edited.
- Outgoing email, WhatsApp and SMS go through `notification_outbox`. `/api/jobs/dispatch-notifications` sends them
  with retries. Until live providers are wired up, set `NOTIFICATIONS_DRIVER=log` locally.
- Copy is in sentence case and plain English. Errors say what happened and what to do next.

## Before going live

These are tracked in the implementation plan:

- Remove the Supabase test phone numbers (`auth.sms.test_otp` in [supabase/config.jsonc](supabase/config.jsonc)),
  and don't load the demo data into production.
- Twilio: register the SMS sender and template under India's DLT rules, then set the Twilio values as
  Supabase project secrets.
- Supabase Auth: configure custom SMTP (Resend) and upload the email templates in `supabase/templates/`.
  Set the Site URL and the redirect URL `https://<domain>/auth/confirm`.
- Sentry: add a DSN. Not yet wired in.
