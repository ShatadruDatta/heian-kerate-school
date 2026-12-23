# HEIAN KARATE SCHOOL: Phased Implementation Plan

**Version:** 0.2 (draft for internal review) · **Date:** 23 December 2026 (version 0.1: 17 December 2026)
**Based on:** SRS v1.1 (17 Dec 2026, including the handwritten client sheets dated 30–31 Dec 2022), Tech-Stack.docx, the PlanModePrompt method, and the client's modification points (19 Dec 2026)
**Estimates assume:** one experienced AI-assisted full-stack developer, as in SRS §12

Items marked **ASSUMPTION** are working defaults that nobody has confirmed yet. Section 7 lists every business rule that still needs the client's approval. Section 11 lists what changed in this version.

---

## 1. Summary

- **What we're building:** one Next.js web application: the public website and three sign-in portals, the Student portal (parents and students), the Attendance portal (Centre Managers) and the Admin portal (Super Admin). It runs on Supabase (Postgres, Auth, Storage, Cron), uses Razorpay for payments, Resend for email, the Meta WhatsApp Cloud API for messages and Twilio for login OTPs. It's hosted on Vercel in the Mumbai region.
- **Timeline:** Phase 1 (launch scope) takes about **14 weeks**, including UAT and launch, followed by 2 weeks of hypercare. Phase 2 takes about **6 weeks** after launch.
  - The SRS estimate of 10–12 weeks leaves out three things this plan adds: data migration, a billing simulation and dry run, and WhatsApp in launch scope.
  - To make room, belt examinations and online event registration move to Phase 2.
- **The critical path is not code.** It depends on four things, all of which start in week 1:
  1. Client sign-off on the fee and penalty rules by week 5.
  2. Razorpay live activation.
  3. Meta WhatsApp and Twilio SMS onboarding.
  4. The school's existing student data, for migration.
- **The biggest open client decisions:**
  - How penalties are calculated and when an account freezes (§7.1 F1–F4).
  - OTP login instead of DOB + mobile login (L1).
  - Whether WhatsApp is in launch scope (S1).
  - Admission approval and refunds for rejected applications (A3, F13).
  - Migrating existing students and their outstanding dues (A9).
  - Centre Managers signing in with a centre password (L5).

### 1.1 Status at 22 December 2026

Development started on 17 December, ahead of the illustrative calendar in §5. Nothing is in production.

- **Built, and running against a hosted Supabase development project:**
  - Phase 1A: schema, row-level security, sign-in for all three portals, and the Super Admin's centres, batches and Centre Managers screens.
  - Brought forward from 1D: the attendance register, saved registers and the Super Admin's corrections.
  - Brought forward from 1B: the website gallery, with photo and video uploads.
  - Brought forward from 1E: Excel, CSV and PDF export on Reports and on the students, invoices, receipts and overdue lists. The finance figures in them are still sample data.
- **Designed, with sample data:** every other Phase 1 screen, including admissions, fees and payments, belts, events and news. Each is tagged "Sample data" on screen and saves nothing.
- **Not started:**
  - Phase 1B onwards (real admissions, Razorpay, billing) is on hold until the client has reviewed the demo.
  - No provider is connected yet. Family sign-in uses Supabase test phone numbers. Twilio, Razorpay, Resend, WhatsApp and Sentry aren't set up.
- **Environments:**
  - There is one hosted Supabase project, used for development. The app runs locally against it.
  - The separate staging and production environments in §3 aren't set up yet.
  - CI (GitHub Actions) runs lint, type checks, unit tests, the build, the browser smoke tests and the pgTAP database tests.

---

## 2. Review findings

### 2.1 Source documents

| Document | How it was used |
|---|---|
| `HEIAN_KARATE_SCHOOL_SRS_V1.1.doc` | Functional scope, business rules, data model, API list and roadmap. The two handwritten client sheets in the appendix were checked against the SRS text. |
| `Tech-Stack.docx` | The chosen stack. Where it differs from SRS §11, it wins. |
| `PlanModePrompt-WebApplication.doc` | The copy in this folder is a macOS alias. The original is in `AI-Ecommerce-Project/AI-Ecommerce/`. Only its method was applied: assumptions are labelled, conflicts are flagged and the chosen stack is respected. Its e-commerce brief belongs to a different project and was ignored. |
| `HKS- Modification_points` (19 Dec 2026) | The client's changes after the first design review: admission form fields, the Student portal, payment extracts and centre-wise attendance. All but one are built. The exception is the declaration wording, which still needs the client's clarification (A5). |

### 2.2 Conflicts and gaps

| # | Finding | Resolution |
|---|---|---|
| 1 | SRS §11 recommends NestJS, Prisma, AWS S3, BullMQ and Docker. Tech-Stack.docx chose Next.js Route Handlers, Supabase (database, Auth, Storage, Cron) and Vercel. | Follow Tech-Stack.docx. **Update SRS §11 (as v1.2) before the client signs**, otherwise the client approves an architecture we won't build. |
| 2 | SRS §12 puts WhatsApp in Phase 2. However, the notification matrix, the registration workflow, handwritten sheet 1 ("confirmation email + WhatsApp msg") and Tech-Stack.docx all include it. | Planned for Phase 1. Needs client approval (S1). |
| 3 | SRS §12 puts tournament registration in Phase 2, but handwritten sheet 2 asks for previous and upcoming events on the student dashboard. | Phase 1: event listings plus participation and results recorded by admins. Phase 2: online registration and event fees. Needs client approval (S2). |
| 4 | The client asked for DOB + mobile login. The SRS recommends OTP, but the stack had no OTP provider. | SMS OTP via Twilio (decided 17 Dec). No DOB check when choosing the child (decided 19 Dec). Needs client approval (L1). |
| 5 | The SRS says admin login should "preferably" use MFA. | Decided: staff sign in with email + password only at launch. Mitigations are in §3, and MFA can be turned on later without schema changes. Needs client acknowledgement (L2). |
| 6 | The admission fee is collected before approval, but no rule says what happens to the money if an application is rejected. | Needs client approval (A3, F13). |
| 7 | The roadmap has no item for migrating existing students, belts and outstanding dues. | Added to Phase 1E. Needs client approval (A9). |
| 8 | Razorpay checks the merchant website (contact, terms, privacy and refund/cancellation pages) during live activation. | Policy pages go live on the production domain by week 5, ahead of the rest of the site. |
| 9 | pdf-lib's built-in fonts can't draw the ₹ symbol. | Embed a Unicode font (with `@pdf-lib/fontkit`) in receipt PDFs. Report PDFs already do this (21 Dec), with Inter and Barlow Condensed. Embed fonts whole: pdf-lib's subsetting silently drops most letters, so check a rendered PDF, not just that the file opens. |
| 10 | Supabase database backups don't include the contents of Storage files (Tech-Stack.docx also notes this). | A separate nightly copy of files to a client-owned store. The destination needs confirming (S5). |

---

## 3. Architecture decisions

| Area | Decision | Source |
|---|---|---|
| Application | One Next.js (App Router) + TypeScript app with Tailwind CSS and shadcn/ui. Route groups: public site, Student portal (`/portal`), Attendance portal (`/manager`, Centre Managers) and Admin portal (`/admin`, Super Admin), each with its own sign-in page (`/login`, `/attendance/login`, `/staff/login`). The attendance register is designed mobile-first. | Tech-Stack.docx |
| API | Next.js Route Handlers on Node.js, with Zod validation on every input. Modules in one deployment: admissions, students, centres & batches, attendance, belts, events, billing, payments, notifications, content, reports. | Tech-Stack.docx |
| Database access | Supabase Postgres. Versioned SQL migrations (Supabase CLI) in git, generated TypeScript types, supabase-js. No ORM. | Decided 17 Dec |
| Authorization | Row-level security (RLS) on every table, built on helper functions: is the user the Super Admin, do they manage this centre, are they a guardian of this student. Route handlers re-check the same rules. Finance tables accept no direct client writes: money changes go through Postgres functions that the server calls. Only the Super Admin can create batches or change class times; RLS and the `save_batch` function both enforce it. | Tech-Stack.docx; batches decided 22 Dec (O6) |
| Parent/student login | Supabase phone OTP sent through Twilio, then the parent picks the child. No DOB check (decided 19 Dec). One guardian number can hold several children. OTP rate limits apply, and CAPTCHA is added if abuse appears. | Decided 17 Dec; client approval L1 |
| Staff login | **Super Admin:** email + password on the Admin portal, with a password-reset link. **Centre Managers:** on the Attendance portal they choose their centre from a list and type the centre password. That password is the manager's own: the Super Admin sets it on the Centres page and sees it once, because Supabase keeps only a hash. The server tries it against each active manager at that centre, so every register still records who took it. Supabase's sign-in limit counts each visitor's IP separately; the server passes it on, which needs IP forwarding turned on in each Supabase project. Accounts are created by invitation only. The Super Admin's password needs at least 12 characters with upper- and lower-case letters and a number, checked by the app. Centre passwords are 6 to 20 characters of any kind (client, 23 Dec), so Supabase's own password policy is set to a minimum of 6 with no required characters. A short admin session lifetime, and login events recorded in the audit log. | Decided 17 Dec; Centre Manager sign-in changed 22 Dec at the client's request (L5) |
| Money | Amounts are stored as integer paise. An issued invoice never changes; corrections are made as adjustments or reversals. Each student gets one monthly invoice per period (enforced by a unique key). Excess payments become a credit balance. | SRS §4–5 |
| Online payments | Razorpay Standard Checkout. The server calculates the amount and creates the order. Before settling, it verifies the signature and confirms the payment was captured. Webhooks are authenticated and their event IDs stored, so a retried webhook can't settle twice. Online and cash allocation both lock the invoice rows, so they can't both settle the same invoice. | SRS + Tech-Stack.docx |
| Receipts | Numbered PDF built with pdf-lib and an embedded Unicode font, generated only after a verified payment. Stored in a private bucket and served by short-lived signed links, including the link sent on WhatsApp. | Tech-Stack.docx |
| Scheduled jobs | Supabase Cron calls protected Next.js route handlers (via `pg_net`) for billing and notification dispatch. The billing logic works out "today" in Asia/Kolkata itself, so it doesn't depend on the cron timezone. Every job is idempotent and logged. | **ASSUMPTION** (alternative: Supabase Edge Functions) |
| Notifications | An outbox table in Postgres (channel, template, status, attempts, next retry, idempotency key). Resend for email, the Meta WhatsApp Cloud API with approved templates, and an in-app inbox. A failed message never undoes a payment. | Tech-Stack.docx |
| Files | Private Supabase Storage buckets for photos, documents and receipts, plus a public bucket for website media. File type and size are checked on upload. All buckets are copied nightly to a separate client-owned store, and a restore is tested before launch. The website gallery (built 22 Dec) uses the public `gallery` bucket: photos as JPEG, PNG or WebP up to 10 MB, and videos as MP4 or WebM up to 50 MB (iPhone MOV files must be converted first). The browser uploads each file through a one-off signed link, and the server then checks the stored file's type and size. | Tech-Stack.docx; destination S5 |
| Reports and exports | Excel (`write-excel-file`), CSV and PDF (pdf-lib) files, built on the server from the same data and filters as the screen, and downloaded. | Decided 21 Dec: PDF download, not email |
| Hosting | Vercel Pro (Mumbai function region) and Supabase Pro (Mumbai region). Staging and production are separate: two Supabase projects and two Vercel environments. | Tech-Stack.docx |
| Quality | Playwright end-to-end tests for critical flows. Vitest unit tests for the billing and penalty engine. RLS policy tests in pgTAP, run with the Supabase CLI. Sentry, with alerts on failed payments and failed billing jobs. CI on GitHub Actions. | Vitest and pgTAP are **ASSUMPTIONS** added to the stack |
| Tenant readiness | `organization_id` on school-owned tables, with a single school at launch. Full multi-tenant SaaS is separate scope. | SRS §11 |

Versions in use (locked in `package-lock.json`): Next.js 16.5.3, React 19.3, Tailwind CSS 4.3, `@supabase/ssr` 0.12, `supabase-js` 2.120, `pdf-lib` 1.17, Zod 4.6, Vitest 3.2 and Playwright 1.66. `razorpay` is added in Phase 1B. This Next.js release differs from older ones; for example, `middleware.ts` is now `src/proxy.ts`.

### 3.1 Additions to the SRS data model (§9)

- `staff_centre_assignments`: links Centre Managers to one or more centres, and drives RLS.
- `notification_outbox`: delivery state, retries and idempotency for each message.
- `billing_runs`: a log of each scheduled run, used to make reruns safe and to raise alerts.
- `number_sequences`: student ID and receipt number sequences per year, issued inside the same transaction as the record.
- Credit balances: the unallocated portion of a payment, applied to future invoices.
- `consent_records`: the exact version of the declaration and consent text each family accepted.
- `import_batches`: traceability for migrated records.
- `gallery_items`: one row per website photo or video (album, caption, file path, type and size), with the uploader's confirmation of photo consent. The files themselves are in the public `gallery` bucket. Built 22 Dec.
- `profiles.password_set_at`: when each staff password was last set. A trigger keeps it up to date, and the Centres page shows it. Built 21 Dec.

---

## 4. Scope by phase

### Phase 1: launch

- **Public website:**
  - Home (banner, gallery slider, news feed), About/achievements, Centres & instructors, a class timetable (filtered by centre, batch and day), Events (listing), Gallery (photos and videos, in the main menu after Events), News, Contact (enquiry form).
  - Terms, privacy and refund policy pages.
  - All content managed from the admin portal.
- **Admissions:**
  - Signup with OTP, then the full admission form (fields as changed by the client on 19 Dec: see A1 and A7), photo/document upload, declarations and guardian consent, and a fee review.
  - Razorpay checkout, with pending/failed/retry handling.
  - Super Admin approval queue, then student ID, receipt, and confirmation by WhatsApp, plus email if the family gave an address.
- **Parent/student portal:** dashboard, profile, centre and batch, fees (dues, penalties, checkout, frozen state), payment history and receipts, belt (current and history), events (past and upcoming), attendance history, notifications, help and logout. A switcher for families with several children.
- **Attendance portal (Centre Managers):**
  - Its own sign-in page, where the manager chooses their centre and types the centre password (L5).
  - It opens on **Class Attendance**: the batches scheduled at the manager's centre that day. The manager picks a batch, marks each enrolled student Present or Absent and saves the register. Each record holds the student, centre, batch, session date, time and status.
  - Also:
    - **Attendance Details:** saved registers, filtered by batch and by the last 1 week or the last 1, 2 or 3 months;
    - **Students Information:** the students at the manager's centres;
    - **Batch Information:** the weekly class times, read-only because only the Super Admin changes them (O6).
  - No grading: the client removed it from this portal on 23 Dec (O2).
- **Billing and payments:**
  - Fee structures with effective dates.
  - The monthly invoice run, penalties, freeze/unfreeze, waivers, discounts and scholarships.
  - Online payment and offline payment (cash, or UPI with its reference ID), refunds and reversals, receipts.
  - A daily check that Razorpay payments match the ledger.
- **Admin portal:**
  - Dashboard: centre comparison, belt-wise counts, new joiners, collections, outstanding fees, frozen accounts, online/offline split, with a month filter.
  - Students: admissions; search and filter, edit, verify documents, transfer, suspend/reactivate, export. Search runs as you type, by student name, student ID, age, centre, batch, or guardian name or mobile.
  - School setup:
    - centres;
    - Centre Managers, including setting each manager's password;
    - batches and class times (Super Admin only, O6).
  - Lists filter by centre and batch, and by month or period where that applies. Their summary tiles filter the list when clicked.
  - Exports to Excel, CSV and PDF cover the students, invoices, receipts and overdue accounts lists. Receipts and invoices are the client's "payment details extract"; overdue accounts are the "payment pending extract".
  - Training: attendance review and corrections across all centres (the register itself is in the Attendance portal), basic belt management (configurable sequence, record promotions with history), basic events (create, publish, record participants and results).
  - Communication and content: notifications and announcements, website content.
  - Administration: core reports, users and roles, settings, audit log, and the Super Admin's own profile (name and mobile number, both required, and a password change).
- **Notifications:** email, WhatsApp and in-app for the SRS §8 triggers.
- **Reports:**
  - Student status and admissions.
  - Centre comparison and belt counts.
  - Monthly collections and outstanding fees.
  - Penalties charged and waived.
  - Online vs offline payments.
  - Frozen accounts, attendance, refunds and reversals.
  - Attendance is reported by centre, then by batch within each centre, between chosen From and To dates.
  - Export to Excel, CSV and PDF, as downloads. PDF export moved here from Phase 2.
- **Data migration** of existing students, guardians, belts, batches and opening balances.

### Phase 2: expansion

- Belt examinations end to end: create an exam, check eligibility, student registration, exam fee, grading, PDF certificates.
- Online tournament and event registration, with fees and capacity limits.
- Achievements and certificates on the student dashboard.
- Advanced analytics and trends.
- Gateway settlement and bank reconciliation reports.
- Optional: attendance-based grading eligibility.

### Not planned (separate scope)

Full multi-tenant SaaS (school onboarding, per-school branding and payment accounts, subscription billing), native mobile apps, and an active Accountant role. The Accountant permissions are designed now, but no such accounts exist at launch. No microservices or Kubernetes.

**Size, from SRS §12:** 10–12 public pages, 12–18 portal screens, 25–35 admin screens, 60–90 APIs, 30–35 tables.

---

## 5. Phases, milestones and timeline

Dates are illustrative and assume week 1 starts on **Monday 4 January 2027**.

```
                          Week  1  2  3  4  5  6  7  8  9 10 11 12 13 14
0  Discovery & setup            █  █  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·   M0 (wk 2)
1A Foundation                   ·  █  █  █  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·   M1 (wk 4)
1B Public site + admissions     ·  ·  ·  █  █  █  ·  ·  ·  ·  ·  ·  ·  ·   M2 (wk 6)
1C Billing + payments           ·  ·  ·  ·  ·  █  █  █  █  ·  ·  ·  ·  ·   M3 (wk 9)
1D Portal + operations          ·  ·  ·  ·  ·  ·  ·  █  █  █  █  ·  ·  ·   M4 (wk 11)
1E Reports, migration, UAT      ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  █  █  █  ·   M5 (wk 13)
Launch                          ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  █   M6 (wk 14)
Client: provider onboarding     █  █  █  █  █  █  █  █  █  █  █  █  ·  ·
```

Hypercare runs in weeks 15–16, and Phase 2 runs in weeks 15–20 (starting at reduced pace during hypercare).

### Phase 0: Discovery and setup (weeks 1–2)

- Walk the client through §7 and get written sign-off on the login, scope and admission rules. Issue SRS v1.2 with the corrected §11 and the decisions from this plan.
- The client starts provider onboarding:
  - Razorpay KYC.
  - Meta WhatsApp Business: business verification, phone number, display name.
  - Twilio: account and Indian SMS sender registration.
  - Domain and DNS.
  - Resend domain verification.
- Confirm with Twilio how India's DLT rules apply to OTP messages, then choose between Supabase's `twilio` and `twilio_verify` providers.
- Collect content and data from the client: logo, colours, photos, website copy, centre list, instructor profiles, batch schedules and the fee table.
- UI: wireframes, then high-fidelity designs for the key screens: home, admission form, parent dashboard, pay fees, attendance register (mobile), admin dashboard, student list, offline payment.
- Development: repository, Next.js scaffold, Supabase projects (local and staging), CI, Sentry and a Vercel staging environment. Pin library versions.
- **M0:** login, scope and admission rules signed; key screens approved; provider accounts in test mode; staging deploys automatically.

### Phase 1A: Foundation (weeks 2–4)

- Migrations for: organizations, users and roles, staff–centre assignments, centres, batches, students, guardians, student–guardian links, enrolments, settings, audit logs.
- Authentication: phone OTP (Twilio) for parents; email + password for the Super Admin; centre + password for Centre Managers (since 22 Dec); manager accounts created by the Super Admin's invitation, after which the Super Admin can also set each manager's password; sessions with `@supabase/ssr`; role-aware navigation. During development, Supabase test phone numbers avoid real SMS costs.
- RLS policies and helper functions, with pgTAP tests. For example: Centre Manager A can't see centre B, and a guardian sees only their own children.
- The admin shell, plus create/edit screens for centres, batches (schedule, capacity, age/skill group) and Centre Manager assignments.
- The audit log, the notification outbox and a skeleton dispatcher.
- **M1:** staff can sign in on staging; the Super Admin manages centres, batches and managers; RLS tests pass in CI.
- **Status (22 Dec):** built on the hosted development project. The "on staging" part of M1 waits until staging is set up.

### Phase 1B: Public site and admissions (weeks 4–6)

- Public pages and the admin screens that manage their content (banners, gallery, news, centres, instructors, events listing, achievements). SEO metadata and sitemap.
- Terms, privacy, refund and contact pages on the production domain by **week 5**, for the Razorpay review.
- The admission flow end to end, in Razorpay test mode:
  - OTP signup, then a multi-step form, uploads, declarations and consent, and a fee review.
  - Razorpay checkout and server-side verification, with pending/failed/retry states.
  - The Super Admin approval queue, then the student ID, a first version of the receipt and an email confirmation.
- Contact/enquiry form with spam protection.
- **M2:** on staging, an applicant completes admission and pays in Razorpay test mode; the Super Admin approves it and the student ID is issued. The policy pages are live.
- **Status (22 Dec):** the gallery is already built, with uploads from the Admin portal (photos and videos). Every other 1B screen is designed with sample data. 1B starts after the client's demo review.

### Phase 1C: Billing and payments (weeks 6–9). Highest risk.

- Fee structures with effective dates; invoices and invoice items; a configurable penalty rules table.
- The daily billing job, all of it idempotent:
  - Creates monthly invoices at 00:00 IST on the 1st; they're due by 23:59 IST on the 15th.
  - Marks invoices overdue after the 15th and applies the penalty slabs.
  - Freezes online payment at the threshold.
- Online fee payment:
  - The server checks the account isn't frozen, then creates the Razorpay order for the selected invoices.
  - Verification and webhooks, then allocation to invoices.
  - Ledger entry, receipt and notification.
- Offline payments recorded by the Super Admin (cash, or UPI with its reference ID; the client removed bank transfer and cheque on 23 Dec). The audit log records who entered each one. Protection against cash and online settling the same invoice. Credit balances.
- Penalty waivers, discounts and scholarships, unfreeze, refunds (through Razorpay and offline) and reversals. Every one is recorded in the audit log.
- Final receipt PDFs (layout, ₹ font, numbering), downloadable from both portals and sent by email.
- **A billing simulator:** runs at least 4 months of synthetic students through the engine and compares the results with worked examples the client approved. The SRS §5 penalty table becomes an automated test.
- **M3:** the billing simulation matches the client-approved examples. The payment test matrix passes:
  - success, failure, pending;
  - duplicate callback, webhook-only, late webhook;
  - cash and online payment at the same time;
  - the 15th/16th boundary and the freeze.

### Phase 1D: Portal and operations (weeks 8–11)

- The full parent portal, including the switcher for families with several children.
- Attendance:
  - Sessions generated from batch schedules.
  - A mobile present/absent register, with a correction window.
  - Cross-centre review for the Super Admin.
- Student administration: search and filter, edit, verify documents, transfer centre or batch (history kept), suspend/reactivate, export.
- Basic belts: a configurable belt sequence, and promotions recorded with history (previous and new belt, date, examiner, result, remarks).
- Basic events: create and publish, listed on the public site and in the portal; participants and results/medals recorded.
- Notifications:
  - WhatsApp templates are submitted to Meta in **week 6**, then the integration is built, with the parent's opt-in.
  - In-app notifications.
  - The reminder schedule: 10th and 14th, plus a notice when an account freezes (F17).
  - Announcements and class cancellations.
- **M4:** a Centre Manager marks a register on a phone; parents see dues, history, belts, events and attendance; approved WhatsApp templates are delivered from staging.
- **Status (22 Dec):** the attendance register, saved registers, the correction window (O3) and the Super Admin's corrections are already built.

### Phase 1E: Reports, migration and UAT (weeks 11–13)

- Admin dashboard figures and the Phase 1 reports, with filters and Excel, CSV and PDF export. The export is already built (21 Dec). Its finance figures switch from sample data to real ones once 1C is in.
- Data migration:
  - An import template and a validation report.
  - Two rehearsals on staging.
  - The Super Admin confirms the opening balances.
- Hardening:
  - Security review: RLS audit, rate limits, upload checks, secrets, security headers.
  - Backup and restore test, for both the database and the files.
  - Performance check on mobile networks; accessibility pass.
- UAT with the Super Admin and one or two Centre Managers. Week 13 is the fix week and doubles as the schedule buffer.
- **M5:** UAT signed off; the migration rehearsal reconciles to the client's records; the restore test passed; Razorpay live keys and the WhatsApp templates are approved.

### Launch (week 14) and hypercare (weeks 15–16)

- Production data migration, DNS cut-over, live keys and smoke tests.
- Training for the Super Admin and Centre Managers, and an onboarding message to parents.
- Time the cut-over so the first live invoice run (on the 1st of a month) happens with the team watching. In the illustrative calendar:
  - Launch is 5–9 April 2027.
  - The first live run is on **1 May 2027**.
  - April dues are imported as opening balances.
- **M6:** live; the first billing run and the first online and cash payments are verified.

### Phase 2 (weeks 15–20)

Delivers the Phase 2 scope in §4. The client approves O1/O2 for exams and the tournament fee rules before it starts.

---

## 6. Dependencies

### 6.1 Critical paths

```
Fee rules signed (wk 5) ──► Billing engine (wk 6–9) ──► Billing simulation (M3) ──► UAT (wk 12–13) ──► Launch (wk 14)
Policy pages live (wk 5) ─► Razorpay review ──► Live activation (by wk 12) ───────────────────────────► Launch
Meta verification ─► Templates submitted (wk 6) ─► Approved (by wk 11) ─► WhatsApp live   [fallback: email + in-app]
Twilio India SMS registration (start wk 1) ──► Production OTP login (by wk 12)
Existing student data (by wk 10) ──► Migration rehearsals (wk 11–13) ──► Production migration (wk 14)
```

### 6.2 What has to be built first

| Work item | Needs first |
|---|---|
| Anything holding data | Schema, roles and RLS (1A) |
| Admissions | Centres, batches, fee structures, OTP signup, Razorpay test keys, storage buckets |
| Monthly billing | Approved fee and penalty rules, enrolments, fee structures |
| Online fee payment | Invoices, Razorpay order/verify/webhook handling, the receipt generator |
| Offline payment | The same ledger and allocation functions as online payments |
| Freeze/unfreeze | The billing job and penalty rules |
| Attendance | Batch schedules, enrolments, manager–centre assignments |
| Notifications | The outbox and dispatcher. WhatsApp also needs approved templates; email needs a verified sending domain. |
| Reports and dashboard | Billing, payment and attendance data |
| Launch | Migration, live Razorpay keys, a passed restore test, UAT sign-off |

### 6.3 What the client must provide

| Item | Needed by | Note |
|---|---|---|
| Sign-off on login, scope and admission rules (§7.2, §7.3, §7.5) | Week 2 | Blocks 1A/1B design |
| Sign-off on fee and penalty rules (§7.1) | Week 5 | Blocks billing |
| Centre list, batches, schedules, fee table | Week 3 | |
| Domain and DNS access; email sending domain | Week 4 | Resend needs DNS records |
| Logo, photos, website copy, instructor profiles | Week 4 | |
| Declaration, consent, terms, privacy and refund policy texts | Week 4 | Client's legal review |
| Razorpay account and KYC | Test keys by week 4, live by week 12 | Activation includes a website review |
| Meta WhatsApp Business account, verified business, phone number | Templates submitted week 6 | Template approval is outside our control |
| Twilio account and Indian SMS sender registration | Week 10 | DLT registration can take weeks |
| Vercel, Supabase, GitHub and Sentry accounts in the client's name (or a transfer plan) | Week 1 | Staging can start on our accounts |
| Existing student data in our import template | Week 10 | |
| File backup destination | Week 12 | |
| UAT participants (Super Admin and one or two Centre Managers) | Weeks 12–13 | |

---

## 7. Business rules needing client approval

Each item shows the **working ASSUMPTION** we'll build to unless the client decides otherwise. The heading of each group says which phase it blocks.

### 7.1 Fees, penalties and payments: needed by week 5 (blocks Phase 1C)

| ID | Question | Working assumption |
|---|---|---|
| F1 | Are the ₹10 / ₹50 / ₹100 penalties replacement slabs or cumulative? | Replacement: the total penalty is ₹10 with one overdue month, ₹50 with two and ₹100 with three (SRS §5). |
| F2 | What exactly counts as "missing" a month? | A monthly invoice still unpaid at the end of the 15th (IST) is overdue. The penalty applies to the account, based on how many monthly invoices are overdue. |
| F3 | When is a penalty charged, and can it change later? | It's posted as a charge on the 16th. Under the replacement rule, each new slab posts only the difference (₹10, then +₹40, then +₹50), so the total owed matches the slab. Once posted, it's owed until paid or waived by the Super Admin. |
| F4 | When exactly does online payment freeze, and what happens after three months? | It freezes on the 16th of the third consecutive unpaid month, and the parent sees "contact the office". Beyond three months the penalty stays at ₹100 and the account stays frozen, with no automatic suspension; the office decides. |
| F5 | Can a parent pay only part of what is overdue? | Online: all overdue invoices and the penalty together. At the office: the Super Admin can take a partial amount, allocated to the oldest invoice first. |
| F6 | Advance payments? | Not online at launch. The Super Admin can record an advance, which becomes a credit used by future invoices. |
| F7 | Fee amounts (admission, monthly, annual registration, belt exam). Do they vary by centre or batch? | Configurable per centre/batch with effective dates. The client supplies the table. |
| F8 | Students who join mid-month | The admission payment covers the joining month in full; monthly invoices start the next month. |
| F9 | Discounts and scholarships (for example, siblings) | Manual only, by the Super Admin, with a reason. No automatic sibling discount. |
| F10 | Billing for inactive, suspended or leaving students, and months when a centre is closed | No invoices for inactive or suspended students. A student who leaves must be marked inactive before the 1st. The Super Admin can skip a month for a centre. |
| F11 | Who pays the Razorpay charges? | The school absorbs them; parents pay only the fee amount. |
| F12 | Cash, refund and reversal procedure (SRS checklist) | Only the Super Admin records cash, refunds and reversals. Financial records are never deleted, and every action is audited. |
| F13 | Refund policy, including rejected admissions | Rejected application: everything paid is refunded in full. Otherwise fees are non-refundable unless the Super Admin approves. The client supplies the refund policy text. |
| F14 | Receipt numbering: calendar year or financial year (April–March)? | Calendar year, as in the SRS sample (HKS-RCP-2026-00125). Confirm with the school's accountant. |
| F15 | Is the school GST-registered? | No: receipts are payment receipts, not tax invoices. If the school is registered, the receipt format changes. |
| F16 | Can Centre Managers see any fee information? | No. Finance is Super Admin only (client clarification, 17 Dec 2026). A possible later option: a "dues pending / frozen" flag without amounts. |
| F17 | Reminder schedule | Invoices are issued at 00:00 IST on the 1st and due by 23:59 IST on the 15th. Reminders go on the 10th and 14th, each by email and WhatsApp, plus a notice when an account freezes. On 23 Dec the client removed the message on the 1st and the overdue notice on the 16th; the late fee is still added on the 16th. |

### 7.2 Admissions and students: needed by week 2 (blocks Phase 1B design)

| ID | Question | Working assumption |
|---|---|---|
| A1 | Exact registration fields, and which are mandatory | SRS §2 fields, as changed by the client on 19 Dec. School and class are removed; the family chooses a centre instead. Mandatory: blood group, the birth certificate or Aadhaar (now on the student step rather than with the medical documents), the guardian's mobile (which must be on WhatsApp) and an emergency contact (name and mobile). Email is optional. The rest of the mandatory list still needs confirming. |
| A2 | Photo and document limits | Photo: JPEG/PNG up to 2 MB. Documents: PDF/JPEG/PNG up to 5 MB each, at most 3. |
| A3 | Is admission approved manually, and by whom? | Yes, by the Super Admin, after a verified payment. Until then the application stays "pending approval". |
| A4 | Student ID: when is it issued, and does the sequence restart each year? | Issued on approval, in the format HKS-YYYY-NNNNN. The sequence restarts each year. The ID never changes, even after a transfer. |
| A5 | Wording of the declarations (school rules, medical fitness) and guardian consent | The client provides the final text. We store the version each family accepted. The client's 19 Dec list says the declarations must match the school's present form and marks this as needing clarification: still open. |
| A6 | Students aged 18 or over | They log in with their own mobile number, and no guardian consent is needed. |
| A7 | More than one guardian per child | One guardian at admission, whose WhatsApp mobile is also the sign-in number. The client replaced the second guardian with an emergency contact (name and mobile, 19 Dec), who has no portal access. |
| A8 | Full batches | They can't be selected at admission. No waitlist at launch. |
| A9 | Existing students: what data exists, whether to keep existing IDs, and opening balances (needed by week 10) | The client fills in our import template. New HKS IDs are issued unless the school already uses IDs. Outstanding dues are imported as opening balances, confirmed by the Super Admin. |
| A10 | Centre transfers when fees differ | The old centre's fee applies for the current month, the new centre's from the next invoice. History is kept. |
| A11 | Consent to publish photos of children in the public gallery | A separate opt-in at admission ("The school may publish photographs of the student", optional). Admins publish photos only of students whose families opted in. The gallery upload (built 22 Dec) won't accept a file until the Super Admin confirms that everyone shown has consent. |

### 7.3 Login and access: needed by week 2 (blocks Phase 1A)

| ID | Question | Working assumption |
|---|---|---|
| L1 | The client asked for DOB + mobile login. We recommend an SMS OTP to the registered mobile, then the DOB to confirm the child, because DOB + mobile alone is easy to guess and the portal holds children's medical data. | OTP only: decided 19 Dec to drop the DOB check when choosing the child, so anyone who can receive SMS on the guardian's mobile sees the children's records. The school pays Twilio's SMS cost for each login. |
| L2 | The Super Admin signs in with email + password and no MFA at launch (decided 17 Dec), and that account controls all finances. | The client acknowledges this. MFA can be turned on later without rework. |
| L3 | Centre Managers' access to medical details | They see conditions, allergies and emergency contacts for students at their own centres, for safety. Only the Super Admin sees uploaded documents. |
| L4 | Can one Centre Manager run several centres? | Yes (the SRS allows assigned centres). |
| L5 | At the client's request (22 Dec), Centre Managers sign in by choosing their centre from a list and typing the centre password. The list is public, so the password is the only secret, and it opens that centre's registers and students' medical details (L3). | The client acknowledges this. Each manager has their own password, which the Super Admin sets and can replace at any time. Centre passwords are 6 to 20 characters, and any characters are allowed (client, 23 Dec). Managers at the same centre should get different passwords. Sign-in attempts are limited for each visitor. |

### 7.4 Training operations: needed by week 8 (blocks Phase 1D)

| ID | Question | Working assumption |
|---|---|---|
| O1 | The actual belt sequence and Kyu/Dan ranks | The client supplies them; the sequence is configurable. The SRS sequence is only illustrative. |
| O2 | Who promotes students, and does a promotion need approval? | The Super Admin records grading results in the Admin portal; the client removed grading from the Attendance portal on 23 Dec. A promotion applies when it's recorded, and the Super Admin can reverse it. Eligibility is checked manually at launch. |
| O3 | Correcting attendance after it's saved | The Centre Manager can edit it until the end of the next day (IST); after that only the Super Admin can. Every edit is audited. |
| O4 | Class cancellation notices | A Centre Manager sends them for their own batches; the Super Admin can send them for any batch. |
| O5 | Actual numbers of centres and students | Needed for sizing and dashboard design. The SRS figures (1,000 students, 10 centres) are only illustrative. |
| O6 | Who changes batches and class times? | Decided 22 Dec: only the Super Admin, from the Admin portal. Centre Managers see their schedule read-only and ask the office for changes. |

### 7.5 Scope and commercial: needed by week 2

| ID | Question | Working assumption |
|---|---|---|
| S1 | Is WhatsApp in launch scope? (SRS §12 says Phase 2, but the client's notes require it.) | Yes, Phase 1. If Meta approval is late, launch with email and in-app notifications and switch WhatsApp on later. Since 19 Dec the admission form requires a WhatsApp number and makes email optional. Until WhatsApp is live, families who gave no email get in-app notices only. |
| S2 | Which event features are in launch scope? | Phase 1: event listings and recorded results. Phase 2: online registration and event fees. |
| S3 | Single school or SaaS? | Single school, with a tenant-ready schema. SaaS is separate scope. |
| S4 | Who owns the accounts and pays the running costs (domain, Vercel, Supabase, Razorpay, Meta, Twilio, Resend, Sentry)? | The client owns every account and pays for usage. Vexana has team access. |
| S5 | Where should the file backups go? | A client-owned S3-compatible bucket, copied nightly. |
| S6 | Go-live date and the first live billing month | Launch in week 14; the first live invoice run is on the following 1st. |
| S7 | Privacy obligations for children's data (consent, retention, deletion) | Reviewed with the client's legal adviser under Indian data-protection law before launch. |

---

## 8. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| Fee rules are signed late, or change after week 6 | Billing rework; the launch slips | A sign-off gate before 1C. Penalty slabs live in a config table. The simulator turns the approved examples into automated tests. |
| Razorpay live activation is delayed | No online payments at launch | Policy pages live by week 5 and KYC started in week 1. Fallback: launch with offline payments only. |
| Meta business verification is delayed or templates are rejected | No WhatsApp at launch | Templates submitted in week 6. Email and in-app notifications work regardless, but email reaches only the families who gave an address (S1). |
| Twilio's Indian SMS registration is delayed | Parents can't log in on production | Started in week 1, with India requirements confirmed in Phase 0. Contingency: send OTPs over WhatsApp through Supabase's Send SMS hook. |
| Existing data is incomplete or inconsistent | Wrong dues on day one | Template issued early, a validation report, two rehearsals, and the Super Admin confirms opening balances. |
| A staff password is phished (no MFA) | Full access to finance and children's data | Strong password rules, rate limits, short sessions, an audit log, and alerts on unusual finance actions. MFA can be switched on. |
| A centre password is guessed or shared (L5) | Someone opens that centre's registers and students' medical details | Sign-in attempts are limited for each visitor, which matters more because the client allows centre passwords as short as 6 characters. Each manager has their own password, set by the Super Admin and replaceable at once. Deactivated managers can't sign in, and every register records who saved it. |
| Payment edge cases (duplicate callbacks, late webhooks, cash and online at once) | An invoice settled twice, or a missing receipt | Idempotency keys, row locks, a reconciliation job, and the M3 test matrix. |
| Long jobs on Vercel functions | Billing or notification batches time out | Billing runs inside Postgres functions; notifications are sent in small batches. |
| Storage files aren't in Supabase backups | Lost photos, documents or receipts | A separate nightly copy, with a restore test before launch. |
| A single developer | Illness or rework delays everything | Week 13 doubles as buffer. Everything is in git with CI, and runbooks are written down. |

---

## 9. Launch acceptance criteria (definition of done for Phase 1)

- **Payment test matrix passes:**
  - success, failure, cancellation, pending;
  - duplicate callback; webhook arriving before or after the browser returns;
  - cash and online payment at the same time;
  - refund and reversal.
- **Billing simulation** over at least 4 months matches the client-approved examples, including the 15th/16th boundary and the freeze.
- **Authorization tests pass:**
  - A Centre Manager can't read another centre's students or attendance.
  - A guardian can't read another family's child.
  - Centre Managers can't reach any finance data or endpoint.
  - Centre Managers can't create or change batches or class times.
- **Receipts:** every paid receipt has a unique number and correct amounts, and both the parent and the Super Admin can download it.
- **Restore:** the database and files have been restored into a fresh project.
- **Playwright** covers: admission and payment, parent login and fee payment, offline payment, the attendance register on a mobile screen, and admission approval.
- **Alerts:** Sentry raises an alert for a failed payment verification and for a failed billing run.
- **UAT** is signed off by the client.

---

## 10. Next steps

1. Review this plan internally and confirm the §3 ASSUMPTIONS: Next.js routes for scheduled jobs, Vitest, pgTAP.
2. Update the SRS to v1.2: replace the SRS's §11 with the agreed stack, add the decisions from this plan's §2.2 and §11, and move WhatsApp into Phase 1.
3. Send §7 to the client as the approval list and book a walkthrough. The new items are A1, A5 (the declarations question), A7, L5 and O6.
4. Ask the client to start Razorpay, Meta WhatsApp and Twilio onboarding, and to share domain/DNS access.
5. ~~Once the plan is approved, scaffold the repository and start the Phase 0 development setup.~~ Done: Phase 1A is built (§1.1).
6. The client reviews the demo. Phase 1B starts after that review.
7. Set up staging (a second Supabase project with IP forwarding turned on, and a Vercel environment), so that M1 can be met as written.

---

## 11. Changes in version 0.2 (22–23 December 2026)

### From the client's modification points (19 Dec)

- **Admission form (A1, A7):**
  - School and class are removed; the family chooses a centre.
  - Blood group is mandatory.
  - The guardian's mobile must be a WhatsApp number.
  - The second guardian is replaced by an emergency contact, with name and mobile both mandatory.
  - The emergency contact moved out of the medical step.
  - The birth certificate or Aadhaar moved to the student step.
  - The pay button reads "Proceed to pay" followed by the fee (₹1,500 in the sample data), and the declarations no longer repeat on the review step.
  - The confirmation screen says the application is sent by WhatsApp, and by email if one was given.
- **Declarations (A5):** they must match the school's present form. The client still has to clarify the wording.
- **Student portal:**
  - The parent portal is now the Student portal.
  - The date-of-birth check when choosing a child is removed (L1).
  - Still open: "My Child → Student Profile". The page's main section is titled "Student profile", but the menu and page title still say "My child".
- **Payment extracts:** Excel, CSV and PDF export on receipts and invoices (payment details) and on overdue accounts (payment pending) (§4).
- **Centre-wise attendance:**
  - Centre Managers have a separate Attendance portal, with its own sign-in (§4).
  - Since 22 Dec, managers sign in with their centre and a password (§3, L5).

### From the demo review (19–22 Dec)

- **Centre Manager passwords:** the Super Admin sets each manager's password from the Centres page and sees it once. The page shows when each password was last set (§3, §3.1).
- **Batches and class times:** only the Super Admin changes them. The Attendance portal's batch schedule is read-only (§3, O6).
- **Website gallery:** built early. It has its own menu item after Events, and the Super Admin uploads photos and videos with a photo-consent check (§3, §3.1, A11).
- **Reports:**
  - Attendance is shown by centre, then batch, between chosen From and To dates.
  - Reports download as Excel, CSV or PDF, so PDF export moved from Phase 2 to Phase 1 (§4).
  - The client also asked about emailing a PDF and chose download for now. Email can follow once Resend is set up.
- **Filters and search:**
  - Lists filter by centre, batch and month or period, and summary tiles filter the list when clicked.
  - Student search runs as you type.
  - The dashboard has a month filter.
  - Saved registers filter by the last 1 week or the last 1, 2 or 3 months (§4).
- **Super Admin profile:** name and mobile number, both required, plus a password change (§4).
- **Public class timetable:** filters by centre, batch and day (§4).

### From the client (23 Dec)

- **Attendance portal menu renamed (§4):**
  - Training day → Class Attendance.
  - Saved registers → Attendance Details.
  - Assigned students → Students Information.
  - Batch schedule → Batch Information.
- **Billing page (Admin portal):**
  - Invoices are issued at 00:00 on the 1st and due by 23:59 on the 15th.
  - The 1st (invoice issued) and 16th (overdue notice) messages are removed from the monthly cycle (F17).
  - The 10th and 14th reminders both go by email and WhatsApp.
  - The Adjustments and Refunds and reversals sections are hidden from the page. Their forms still open from an invoice.
- **Collections (Admin portal):**
  - The month filter takes several months at once, from January to December of the current year.
  - The tiles read "Total collections" (was "Collected") and "Waiting for review" (was "Waiting for you").
- **Offline payments (Admin portal):**
  - Record offline payment: the methods are Cash and UPI only (Bank transfer and Cheque removed), and the Received by field is removed. Labels: "Student name" (was "Student and open invoices") and "UPI or bank reference ID" (was "UPI or bank reference"). Student name is a search box: type part of a name, student ID, centre or batch and choose from the list.
  - Confirm offline payment: the cash check reads "Amount has been received" (was "The cash has been handed to the office").
- **Overdue accounts (Admin portal):** the Send reminders button is removed. The 10th and 14th reminders still go out on schedule (F17).
- **Reconciliation page removed** from the Admin portal menu. The daily check that Razorpay payments match the ledger still runs (§4); settlement and bank reconciliation reports stay in Phase 2.
- **Fee structures (Admin portal):** the Grading column is removed. The grading fee is set on each examination.
- **Centre passwords (§3, L5):** 6 to 20 characters, and anything is allowed: no upper- and lower-case letters or numbers are required. The hosted Supabase password policy changed to match (minimum 6, no required characters). The Super Admin's own password keeps the stronger rule.
- **Grading removed from the Attendance portal:** the Record grading page is gone. The Super Admin now records grading results (O2).

### Other updates

- Added the status at 22 Dec (§1.1) and status notes under 1A, 1B, 1D and 1E (§5).
- Recorded the library versions in use (§3).
- Added the report-PDF font finding (§2.2, item 9).
- Added the centre-password risk (§8) and a Phase 1 acceptance check that Centre Managers can't change batches (§9).
