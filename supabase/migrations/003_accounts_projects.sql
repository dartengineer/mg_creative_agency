-- MG Creative Agency — Phase 2: accounts, client portal, projects & messaging
-- Run in Supabase → SQL Editor. Safe to run more than once.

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
