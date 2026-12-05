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
| `/admin` | Overview: new leads, pipeline, new applications, recent activity, upcoming interviews |
| `/admin/leads`, `/admin/leads/[id]` | Lead pipeline (New → Contacted → Qualified → Proposal Sent → Won/Lost), notes, CSV export |
| `/admin/applications` | Internship applications: stats, filters, search, CSV export |
| `/admin/applications/[id]` | Full applicant profile: answers, status changes, interview date, internal notes |
| `/admin/clients`, `/admin/clients/[id]` | Client accounts: create (or convert from a lead), portal access links, disable/enable |
| `/admin/projects`, `/admin/projects/new`, `/admin/projects/[id]` | Client projects (`MGJ-…`): status, milestones/progress, team, client conversation + internal team notes, activity log, archive |
| `/admin/team` | Super Administrator only: invite staff, change roles, reset/disable team accounts |
| `/admin/account` | Your profile and password |
| `/login`, `/setup`, `/invite/[token]` | Sign in for everyone (staff → `/admin`, clients → `/portal`); one-time first-admin setup; set password from an invite/reset link |
| `/portal`, `/portal/projects/[id]`, `/portal/account` | Client portal: projects grouped Active / Awaiting feedback / Completed / Archived, timeline, messages with the team |

### Roles

| Role | Can see |
| --- | --- |
| Super Administrator | Everything, including Team management |
| Management / Admin | Leads, clients, all projects, recruitment |
| Staff / Intern | Only projects they're assigned to (incl. internal notes) |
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
   `002_leads.sql` (leads), `003_accounts_projects.sql` (accounts, projects, messages).
3. Copy `.env.example` to `.env.local` and fill in:
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API)
   - `ADMIN_PASSWORD` — the one-time setup key for `/setup` (no longer a shared login)
   - `SESSION_SECRET` — 32+ random characters
4. Restart `npm run dev`. The "Local dev storage" badge in the admin header disappears once Supabase is in use.

On Vercel, add the same four variables under Project → Settings → Environment Variables.

## Editing content

- Website content (contact details, services, portfolio projects, values, budget options): **`src/lib/site.ts`**
- Internship programme details and every application question: **`src/lib/internship.ts`**

Portfolio projects are currently **SAMPLE placeholders**. Replace them with real, client-approved work;
put images in `public/work/` and set `cover: "/work/your-image.jpg"`.
Items marked `CONFIRM` (deadline, duration, work arrangement, commitment, stipend wording,
second-preference toggle) are placeholders awaiting the agency's decisions (brief §20).

## Not yet built (next steps)

- Confirmation emails + admin notifications for leads and applications (brief §13)
- Quotations, invoices and Paystack payments (Phase 3)
- Project file uploads, watermarked previews and release after payment (Phase 4)
- File uploads on the project brief (currently links only)
- Emailing invite/reset links and message notifications automatically (needs an email provider)
- Moving accepted applicants into team/onboarding records
- Agency email & phone in `src/lib/site.ts` (still `CONFIRM` placeholders)
