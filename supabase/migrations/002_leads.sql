-- MG Creative Agency — leads (project briefs & contact enquiries)
-- Run in Supabase → SQL Editor. Safe to run more than once.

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
