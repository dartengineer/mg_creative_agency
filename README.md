# MG Creative Agency — Website & Platform

Phase 1 of the platform: the **Careers / Internship** page with the five tailored
department application forms, and the **recruitment admin** area to review submissions.
Built with Next.js (App Router, TypeScript) + Tailwind CSS, with Supabase (Postgres) for storage.

## What's here

| Route | What it does |
| --- | --- |
| `/careers` | Internship landing page: programme overview, expectations, departments, steps, FAQ |
| `/careers/apply` | 5-step application form (department → about you → general questions → department questions → review). Draft is auto-saved in the browser. `?department=video-editing` preselects a department |
| `/careers/apply/success` | Confirmation with the applicant's reference number (e.g. `MGI-27-7KQ4TX`) |
| `/careers/privacy` | Applicant privacy notice |
| `/admin` | Password-protected dashboard: stats, filter by department/status, search, CSV export |
| `/admin/applications/[id]` | Full applicant profile: answers, status changes, interview date, internal notes |

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000/careers. Admin is at http://localhost:3000/admin — in development,
with no `ADMIN_PASSWORD` set, the password is `mg-admin`.

Without Supabase configured, applications are saved to `.data/store.json` (dev only, git-ignored).

## Connect Supabase (needed before going live)

1. Create a project at supabase.com.
2. SQL Editor → paste and run `supabase/schema.sql`.
3. Copy `.env.example` to `.env.local` and fill in:
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API)
   - `ADMIN_PASSWORD` — the recruitment team's password
   - `SESSION_SECRET` — 32+ random characters
4. Restart `npm run dev`. The "Local dev storage" badge in the admin header disappears once Supabase is in use.

On Vercel, add the same four variables under Project → Settings → Environment Variables.

## Editing content

All programme details and every application question live in **`src/lib/internship.ts`**.
Items marked `CONFIRM` (deadline, duration, work arrangement, commitment, stipend wording,
second-preference toggle) are placeholders awaiting the agency's decisions (brief §20).

## Not yet built (next steps)

- Confirmation email to applicants + notification to admins (brief §13)
- Individual staff logins with roles (Supabase Auth) — currently one shared admin password
- Moving accepted applicants into team/onboarding records
- The rest of the public site, client portal, payments, etc.
