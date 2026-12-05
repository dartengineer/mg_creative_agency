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

-- ───────────── Phase 3: quotations, invoices & payments (004_billing.sql) ─────────────
-- Money columns are whole KOBO (₦1 = 100 kobo).

create table if not exists public.quotations (
  id              uuid primary key,
  reference       text not null,
  version         integer not null default 1,
  project_id      uuid not null references public.projects(id) on delete cascade,
  client_id       uuid not null references public.users(id),
  title           text not null,
  summary         text not null default '',
  deliverables    text not null default '',
  timeline        text not null default '',
  revisions       integer not null default 2,
  items           jsonb not null default '[]'::jsonb,
  discount        bigint not null default 0,
  tax_percent     numeric(5,2) not null default 0,
  deposit_percent integer not null default 50 check (deposit_percent between 0 and 100),
  total           bigint not null default 0,
  valid_until     date,
  terms           text not null default '',
  status          text not null default 'draft' check (status in ('draft','sent','accepted','declined','superseded','withdrawn')),
  created_by      text not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  sent_at         timestamptz,
  responded_at    timestamptz,
  accepted_name   text,
  decline_reason  text,
  unique (reference, version)
);
create index if not exists quotations_project_idx on public.quotations (project_id);
create index if not exists quotations_client_idx on public.quotations (client_id, status);

create table if not exists public.invoices (
  id           uuid primary key,
  reference    text not null unique,
  project_id   uuid not null references public.projects(id) on delete cascade,
  client_id    uuid not null references public.users(id),
  quotation_id uuid references public.quotations(id) on delete set null,
  kind         text not null check (kind in ('deposit','balance','full','other')),
  title        text not null,
  items        jsonb not null default '[]'::jsonb,
  amount       bigint not null check (amount > 0),
  amount_paid  bigint not null default 0,
  status       text not null default 'unpaid' check (status in ('unpaid','part_paid','paid','void')),
  due_date     date,
  notes        text not null default '',
  issued_by    text not null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  paid_at      timestamptz
);
create index if not exists invoices_project_idx on public.invoices (project_id);
create index if not exists invoices_client_idx on public.invoices (client_id);

create table if not exists public.payments (
  id                 uuid primary key,
  invoice_id         uuid not null references public.invoices(id),
  project_id         uuid not null references public.projects(id) on delete cascade,
  client_id          uuid not null references public.users(id),
  amount             bigint not null check (amount > 0),
  method             text not null check (method in ('paystack','bank_transfer','cash','pos','other')),
  status             text not null check (status in ('pending','claimed','success','failed','rejected')),
  provider_reference text unique,   -- Paystack reference: one payment per transaction
  receipt_number     text unique,
  payer_note         text not null default '',
  paid_on            date,
  admin_note         text not null default '',
  verified_by        text,
  verified_at        timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists payments_invoice_idx on public.payments (invoice_id);
create index if not exists payments_status_idx on public.payments (status);

-- Raw Paystack webhook notifications, kept for the audit trail.
create table if not exists public.payment_events (
  id          uuid primary key,
  provider    text not null,
  event       text not null,
  reference   text not null default '',
  payload     jsonb not null,
  received_at timestamptz not null default now()
);
create index if not exists payment_events_ref_idx on public.payment_events (reference);

-- Locked down: only the server (service-role key) can read or write.
alter table public.quotations enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;

notify pgrst, 'reload schema';
