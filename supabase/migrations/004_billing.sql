-- MG Creative Agency — Phase 3: quotations, invoices & payments
-- Run in Supabase → SQL Editor AFTER 003_accounts_projects.sql. Safe to run more than once.
-- All money columns are whole KOBO (₦1 = 100 kobo).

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
