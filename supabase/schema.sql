-- MG Creative Agency — internship applications
-- Full schema. Run in the Supabase SQL editor (Project → SQL Editor → New query).
-- Safe to run again: it skips anything that already exists.

create extension if not exists "pgcrypto";

create table if not exists public.internship_applications (
  id                 uuid primary key default gen_random_uuid(),
  reference          text not null unique,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  department         text not null check (department in
                       ('graphic-design','brand-identity','video-editing','product-design','motion-graphics')),
  second_department  text check (second_department in
                       ('graphic-design','brand-identity','video-editing','product-design','motion-graphics')),
  full_name          text not null,
  email              text not null,
  phone              text not null,
  city               text not null,
  state              text not null,
  current_status     text not null,
  common_answers     jsonb not null default '{}'::jsonb,
  department_answers jsonb not null default '{}'::jsonb,
  consent            boolean not null default false,
  status             text not null default 'new' check (status in
                       ('new','under_review','shortlisted','interview_scheduled','accepted','declined','waitlisted')),
  interview_at       timestamptz
);

create index if not exists internship_applications_created_idx on public.internship_applications (created_at desc);
create index if not exists internship_applications_department_idx on public.internship_applications (department);
create index if not exists internship_applications_status_idx on public.internship_applications (status);

create table if not exists public.internship_application_notes (
  id             uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.internship_applications(id) on delete cascade,
  body           text not null,
  author         text not null default 'Admin',
  created_at     timestamptz not null default now()
);

create index if not exists internship_application_notes_app_idx on public.internship_application_notes (application_id);

-- Lock the tables down: RLS on, no policies => only the service-role key
-- (used on the server) can read or write. The public anon key gets nothing.
alter table public.internship_applications enable row level security;
alter table public.internship_application_notes enable row level security;

-- ───────────── Leads (added in Phase 1) ─────────────

create table if not exists public.leads (
  id              uuid primary key default gen_random_uuid(),
  reference       text not null unique,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  type            text not null check (type in ('project','contact')),
  name            text not null,
  email           text not null,
  phone           text not null default '',
  company         text not null default '',
  services        jsonb not null default '[]'::jsonb,
  subject         text not null default '',
  message         text not null default '',
  budget          text not null default '',
  timeline        text not null default '',
  deadline        date,
  reference_links text not null default '',
  source          text not null default '',
  status          text not null default 'new' check (status in
                    ('new','contacted','qualified','proposal_sent','won','lost'))
);

create index if not exists leads_created_idx on public.leads (created_at desc);
create index if not exists leads_status_idx on public.leads (status);

create table if not exists public.lead_notes (
  id         uuid primary key default gen_random_uuid(),
  lead_id    uuid not null references public.leads(id) on delete cascade,
  body       text not null,
  author     text not null default 'Admin',
  created_at timestamptz not null default now()
);

create index if not exists lead_notes_lead_idx on public.lead_notes (lead_id);

-- Locked down: only the server (service-role key) can read or write.
alter table public.leads enable row level security;
alter table public.lead_notes enable row level security;

-- Make the API pick up the new tables immediately.
notify pgrst, 'reload schema';
