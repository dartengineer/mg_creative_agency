-- MG Creative Agency — Phase 4: deliverables, watermarked previews, files, tasks & release
-- Run in Supabase → SQL Editor AFTER 004_billing.sql. Safe to run more than once.

create table if not exists public.deliverables (
  id              uuid primary key,
  project_id      uuid not null references public.projects(id) on delete cascade,
  title           text not null,
  description     text not null default '',
  status          text not null default 'in_progress' check (status in
                    ('in_progress','internal_review','client_review','changes_requested','approved','released')),
  current_version integer not null default 0,
  created_by      text not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  released_at     timestamptz,
  released_by     text,
  release_note    text
);
create index if not exists deliverables_project_idx on public.deliverables (project_id);

create table if not exists public.deliverable_versions (
  id              uuid primary key,
  deliverable_id  uuid not null references public.deliverables(id) on delete cascade,
  project_id      uuid not null references public.projects(id) on delete cascade,
  version         integer not null,
  note            text not null default '',
  uploaded_by     text not null,
  uploaded_by_id  uuid references public.users(id) on delete set null,
  created_at      timestamptz not null default now(),
  final_path      text not null,          -- clean original (private storage)
  final_name      text not null,
  final_mime      text not null default '',
  final_size      bigint not null default 0,
  preview_path    text,                   -- watermarked preview (private storage)
  preview_mime    text,
  preview_type    text not null default 'none' check (preview_type in ('image','video','pdf','none')),
  watermark       text not null default 'none' check (watermark in ('auto','agency','none')),
  review_status   text not null default 'submitted' check (review_status in ('submitted','returned','sent','approved','changes_requested')),
  review_note     text not null default '',
  sent_at         timestamptz,
  client_feedback text not null default '',
  responded_at    timestamptz,
  unique (deliverable_id, version)
);
create index if not exists deliverable_versions_project_idx on public.deliverable_versions (project_id);

create table if not exists public.project_files (
  id             uuid primary key,
  project_id     uuid not null references public.projects(id) on delete cascade,
  kind           text not null check (kind in ('client','shared','internal')),
  name           text not null,
  mime           text not null default '',
  size           bigint not null default 0,
  path           text not null,
  note           text not null default '',
  version_id     uuid references public.deliverable_versions(id) on delete set null,
  uploaded_by    text not null,
  uploaded_by_id uuid references public.users(id) on delete set null,
  uploader_role  text not null,
  created_at     timestamptz not null default now()
);
create index if not exists project_files_project_idx on public.project_files (project_id);

create table if not exists public.tasks (
  id             uuid primary key,
  project_id     uuid not null references public.projects(id) on delete cascade,
  deliverable_id uuid references public.deliverables(id) on delete set null,
  title          text not null,
  description    text not null default '',
  assignee_id    uuid references public.users(id) on delete set null,
  priority       text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status         text not null default 'todo' check (status in ('todo','in_progress','review','done')),
  due_date       date,
  created_by     text not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  completed_at   timestamptz
);
create index if not exists tasks_project_idx on public.tasks (project_id);
create index if not exists tasks_assignee_idx on public.tasks (assignee_id, status);

alter table public.deliverables enable row level security;
alter table public.deliverable_versions enable row level security;
alter table public.project_files enable row level security;
alter table public.tasks enable row level security;

-- PRIVATE storage bucket for every project file (originals, previews, references).
-- No storage policies are added, so nothing is reachable without the server's
-- short-lived signed URLs.
insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do update set public = false;

notify pgrst, 'reload schema';
