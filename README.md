# MG Creative Agency — Website & Platform

The public agency website, project enquiries (leads), the internship programme, and the
admin area for managing leads and recruitment.
Built with Next.js (App Router, TypeScript) + Tailwind CSS, with Supabase (Postgres) for storage.

## What's here

| Route | What it does |
| --- | --- |
| `/` | Home: hero, featured work, services, process, careers band |
| `/about`, `/services`, `/team` | Agency story/values, service details & deliverables, departments |
| `/work`, `/work/[slug]` | Portfolio with service filter; case studies (brief → challenge → approach → outcome) |
| `/start-a-project` | Structured project brief form → saved as a lead (`MGP-…` reference) |
| `/contact` | Contact details + general enquiry form → saved as a lead (`MGC-…` reference) |
| `/privacy` | Website privacy notice |
| `/careers` | Internship landing page: programme overview, expectations, departments, steps, FAQ |
| `/careers/apply` | 5-step application form (department → about you → general questions → department questions → review). Draft is auto-saved in the browser. `?department=video-editing` preselects a department |
| `/careers/apply/success` | Confirmation with the applicant's reference number (e.g. `MGI-27-7KQ4TX`) |
| `/careers/privacy` | Applicant privacy notice |
| `/admin` | Managers: overview (leads, pipeline, applications, money, tasks, announcements). Staff & leads: their workspace — my tasks, work needing review or sent back, my projects, announcements |
| `/admin/reports` | Reports by period (this month, last month, quarter, year, last 12 months, custom): money in/out, enquiries & conversion, projects, payment & delivery per project, team workload, internship applications — each with CSV export |
| `/admin/settings` | Super Administrator: contact details, social links, business details on documents, pricing defaults (deposit %, VAT, quote validity, terms), bank account |
| `/admin/leads`, `/admin/leads/[id]` | Lead pipeline (New → Contacted → Qualified → Proposal Sent → Won/Lost), notes, CSV export |
| `/admin/applications` | Internship applications: stats, filters, search, CSV export |
| `/admin/applications/[id]` | Full applicant profile: answers, status changes, interview date, internal notes |
| `/admin/clients`, `/admin/clients/[id]` | Client accounts: create (or convert from a lead), portal access links, disable/enable |
| `/admin/projects`, `/admin/projects/new`, `/admin/projects/[id]` | Client projects (`MGJ-…`): status, milestones/progress, team, client conversation + internal team notes, activity log, archive |
| `/admin/team` | Super Administrator only: invite staff, set roles and departments, reset/disable team accounts |
| `/admin/account` | Your profile and password |
| `/login`, `/setup`, `/invite/[token]` | Sign in for everyone (staff → `/admin`, clients → `/portal`); one-time first-admin setup; set password from an invite/reset link |
| `/portal`, `/portal/projects/[id]`, `/portal/account` | Client portal: projects grouped Active / Awaiting feedback / Completed / Archived, timeline, messages with the team |
| `/admin/finance` | Finance: received / spent / net this month, outstanding balances, payment notices to verify, invoices, recent payments, quotes awaiting reply, **expenses** (record, list, delete), CSV exports |
| `/admin/projects/[id]/quotes/new`, `/admin/quotes/[id]` | Build a quotation (scope, deliverables, line items, discount, VAT, deposit %), save as draft, send, revise (v2, v3…), withdraw |
| `/admin/invoices/[id]` | Invoice: confirm or reject a client's transfer notice, record a payment (transfer/cash/POS), payment history, receipts, void |
| `/portal/quotes/[id]` | Client reviews a quotation and accepts it (typed name + agreement) or requests changes |
| `/portal/invoices/[id]` | Client pays with Paystack, or pays by bank transfer and clicks "I have sent the payment" |
| `/print/quote|invoice|receipt/[id]` | Clean printable documents (Print → Save as PDF) |
| `/admin/tasks` | Tasks: my tasks, all open (managers), overdue, done. Tasks are created on the project page |
| `/files/preview|final|file/[id]` | Every file download goes through here: permission check, then a short-lived signed link (final files: 2 minutes) |

### Payment workflow (brief §7)

1. Admin sends a **quotation** from the project page. The client gets a message with a link.
2. Client **accepts** it → a **deposit invoice** (50% by default; change per quote) is created automatically.
3. Client pays with **Paystack** — the payment is verified with Paystack on the server (redirect + signed webhook),
   never trusted from the browser — or by **bank transfer**, then clicks "I have sent the payment". That is only a
   notification: an admin confirms it on the invoice page after checking the bank account.
4. When the deposit is confirmed: receipt issued, project moves *Awaiting Deposit → Scheduled*, "Deposit received" milestone ticked.
5. When the work is ready, admin clicks **Issue balance invoice** → project moves to *Awaiting Balance*. Same payment steps.
6. Every step is recorded in the project's activity log. Repeated Paystack notifications never double-count a payment.

### Delivery workflow (brief §7.1, §8)

1. On the project page, add **deliverables** (e.g. "Primary logo"). Staff assigned to the project upload versions.
2. Each version has a **clean final file** (private) and a **watermarked preview**. Images get the
   "MG CREATIVE AGENCY · PREVIEW · <project ref>" watermark burned into the pixels automatically.
   Videos are watermarked automatically only where the server has ffmpeg (local / self-hosted) — **on Vercel
   there's no ffmpeg**, so export the preview video with the watermark from your editing software, upload it as the
   preview and tick the confirmation box. PDFs and other files: upload a watermarked preview yourself.
3. A manager checks it (internal review) → **Approve internally & send to client** or **Return to the team**.
4. The client sees only the preview: **Approve**, or **Request changes** with notes and reference files.
   Rounds used are counted against the revisions in the accepted quotation.
5. **Release final file** (managers only) unlocks once the client has approved **and** the money is in
   (every invoice paid, nothing left uninvoiced, no transfer notice waiting). The server re-checks this.
   A Super Administrator can override with a written reason. Releases and client downloads go in the activity log.
6. When every deliverable is released, the project moves to *Completed*.

Uploads go straight from the browser to storage (private Supabase bucket `project-files`), so large files
don't pass through Vercel. Limit: `MAX_UPLOAD_MB` (default 50 — Supabase's free plan caps files at 50 MB;
on a paid plan raise it under Storage → Settings, then raise `MAX_UPLOAD_MB`). Project **Files** hold client
references, files shared with the client, and team-only working files.

All amounts are stored in kobo. Bank details, VAT, deposit %, terms, contact details and the business details printed
on documents are edited at **Admin → Settings** (Super Administrator). Until they're saved there, the placeholder values
in `src/lib/site.ts` are used. The bank-transfer option is hidden until an account number is set.

### Roles

| Role | Can see |
| --- | --- |
| Super Administrator | Everything, including Team management and Settings |
| Management / Admin | Leads, clients, all projects, finance, reports, recruitment |
| Department Lead | Projects they're on: add deliverables, assign and manage tasks, internal review (send to client / return to team), department announcements. No finance, no release |
| Staff / Intern | Only projects they're assigned to (incl. internal notes); upload work, move their own tasks |
| Client | Only their own projects in `/portal` — never internal notes or the "Internal Review" status |

There's no email service yet, so invites and password resets are **one-time links** shown to the admin
(copy, WhatsApp or email them yourself). Links expire after 7 days and stop working once used.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. The first time, go to http://localhost:3000/setup to create the
first Super Administrator — the setup key is your `ADMIN_PASSWORD` (`mg-admin` in development if unset).
After that, everyone signs in at `/login` and `/setup` is closed.

Without Supabase configured, applications are saved to `.data/store.json` (dev only, git-ignored).

## Connect Supabase (needed before going live)

1. Create a project at supabase.com.
2. SQL Editor → paste and run `supabase/schema.sql` (safe to re-run; it skips existing tables).
   Already set up earlier? Run only the migrations you haven't run yet, in order:
   `002_leads.sql` (leads), `003_accounts_projects.sql` (accounts, projects, messages), `004_billing.sql` (quotes, invoices, payments),
   `005_delivery.sql` (deliverables, files, tasks, and the private `project-files` storage bucket),
   `006_operations.sql` (Department Lead role, departments, announcements, expenses, settings).
3. Copy `.env.example` to `.env.local` and fill in:
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API)
   - `ADMIN_PASSWORD` — the one-time setup key for `/setup` (no longer a shared login)
   - `SESSION_SECRET` — 32+ random characters
   - `MAX_UPLOAD_MB` — optional, default 50
   - `PAYSTACK_SECRET_KEY` — optional; `sk_test_…` to test, `sk_live_…` to go live (Paystack → Settings → API Keys & Webhooks).
     Also set the **webhook URL** there to `https://<your-domain>/api/paystack/webhook`.
4. Restart `npm run dev`. The "Local dev storage" badge in the admin header disappears once Supabase is in use.

On Vercel, add the same variables under Project → Settings → Environment Variables.

## Editing content

- Website content (contact details, services, portfolio projects, values, budget options): **`src/lib/site.ts`**
- Internship programme details and every application question: **`src/lib/internship.ts`**

Portfolio projects are currently **SAMPLE placeholders**. Replace them with real, client-approved work;
put images in `public/work/` and set `cover: "/work/your-image.jpg"`.
Items marked `CONFIRM` (deadline, duration, work arrangement, commitment, stipend wording,
second-preference toggle) are placeholders awaiting the agency's decisions (brief §20).

## Not yet built (next steps)

- Confirmation emails + admin notifications for leads and applications (brief §13)
- File uploads on the project brief (currently links only)
- Emailing invite/reset links and message notifications automatically (needs an email provider)
- Moving accepted applicants into team/onboarding records
- Agency email & phone, bank account, legal name, VAT and payment terms — enter them at Admin → Settings
- In-app/email notifications for the events in brief §13 (Phase 7)
- Intern onboarding, attendance and evaluations (brief §12)
