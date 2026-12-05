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


-- ───────────── Phase 2: accounts, projects & messaging ─────────────

create table if not exists public.users (
  id                uuid primary key,
  email             text not null unique,
  name              text not null,
  role              text not null check (role in ('super_admin','admin','staff','client')),
  phone             text not null default '',
  company           text not null default '',
  status            text not null default 'invited' check (status in ('invited','active','disabled')),
  password_hash     text,
  session_version   integer not null default 1,
  invite_token_hash text unique,
  invite_expires_at timestamptz,
  created_at        timestamptz not null default now(),
  last_login_at     timestamptz
);
create index if not exists users_role_idx on public.users (role);

create table if not exists public.projects (
  id          uuid primary key,
  reference   text not null unique,
  title       text not null,
  client_id   uuid not null references public.users(id),
  lead_id     uuid references public.leads(id) on delete set null,
  services    jsonb not null default '[]'::jsonb,
  description text not null default '',
  status      text not null default 'awaiting_deposit' check (status in
                ('awaiting_deposit','scheduled','in_progress','internal_review','client_review',
                 'revision','awaiting_balance','released','completed','on_hold')),
  start_date  date,
  due_date    date,
  archived    boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists projects_client_idx on public.projects (client_id);

create table if not exists public.project_members (
  id         uuid primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  unique (project_id, user_id)
);

create table if not exists public.milestones (
  id         uuid primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  title      text not null,
  due_date   date,
  done       boolean not null default false,
  position   integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists milestones_project_idx on public.milestones (project_id);

create table if not exists public.messages (
  id          uuid primary key,
  project_id  uuid not null references public.projects(id) on delete cascade,
  sender_id   uuid not null references public.users(id),
  sender_name text not null,
  sender_role text not null,
  body        text not null,
  internal    boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists messages_project_idx on public.messages (project_id, created_at);

create table if not exists public.message_reads (
  id           uuid primary key,
  user_id      uuid not null references public.users(id) on delete cascade,
  project_id   uuid not null references public.projects(id) on delete cascade,
  last_read_at timestamptz not null,
  unique (user_id, project_id)
);

create table if not exists public.project_events (
  id         uuid primary key,
  project_id uuid not null references public.projects(id) on delete cascade,
  actor_name text not null,
  detail     text not null,
  created_at timestamptz not null default now()
);
create index if not exists project_events_project_idx on public.project_events (project_id, created_at desc);

-- Locked down: only the server (service-role key) can read or write.
alter table public.users enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.milestones enable row level security;
alter table public.messages enable row level security;
alter table public.message_reads enable row level security;
alter table public.project_events enable row level security;

notify pgrst, 'reload schema';
