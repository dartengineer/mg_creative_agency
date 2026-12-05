-- MG Creative Agency — Phase 5: Department Lead role, departments, announcements, expenses, settings
-- Run in Supabase → SQL Editor AFTER 005_delivery.sql. Safe to run more than once.

-- New role: Department Lead, and each team member's department.
alter table public.users drop constraint if exists users_role_check;
alter table public.users add constraint users_role_check check (role in ('super_admin','admin','lead','staff','client'));
alter table public.users add column if not exists department text;

-- Internal announcements (whole team, or one department).
create table if not exists public.announcements (
  id          uuid primary key,
  title       text not null,
  body        text not null default '',
  department  text,
  pinned      boolean not null default false,
  author      text not null,
  author_id   uuid references public.users(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists announcements_created_idx on public.announcements (created_at desc);

-- Expenses (money going out). Amounts in kobo.
create table if not exists public.expenses (
  id              uuid primary key,
  spent_on        date not null,
  category        text not null,
  description     text not null,
  vendor          text not null default '',
  amount          bigint not null check (amount > 0),
  method          text not null default 'bank_transfer',
  project_id      uuid references public.projects(id) on delete set null,
  reference       text not null default '',
  recorded_by     text not null,
  recorded_by_id  uuid references public.users(id) on delete set null,
  created_at      timestamptz not null default now()
);
create index if not exists expenses_spent_idx on public.expenses (spent_on desc);

-- Agency settings edited at /admin/settings (one row, id = 'agency').
create table if not exists public.settings (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  updated_by  text not null default ''
);

alter table public.announcements enable row level security;
alter table public.expenses enable row level security;
alter table public.settings enable row level security;

notify pgrst, 'reload schema';
