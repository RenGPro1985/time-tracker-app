-- Certificate of Engagement requests (2026-12-06). Safe to re-run.
-- Paste into Supabase > SQL Editor > Run. Server (service role) only; no client policies.
create sequence if not exists public.coe_seq;
create table if not exists public.coe_requests (
  id             uuid primary key default gen_random_uuid(),
  seq            bigint not null default nextval('public.coe_seq'),
  cert_no        text unique,                       -- CE-2026-0001, set when issued
  staff_id       uuid not null references public.staff(id) on delete cascade,
  purpose        text not null,
  addressed_to   text not null default 'To Whom It May Concern',
  show_earnings  boolean not null default true,
  note           text,
  services       text,
  max_monthly    numeric(12,2),                     -- figure printed on the certificate
  status         text not null default 'pending' check (status in ('pending','issued','declined','cancelled')),
  decline_reason text,
  doc_id         uuid references public.portal_docs(id) on delete set null,
  requested_by   uuid,
  created_at     timestamptz not null default now(),
  decided_at     timestamptz,
  decided_by     uuid
);
create index if not exists coe_requests_staff_idx on public.coe_requests (staff_id, created_at desc);
create index if not exists coe_requests_status_idx on public.coe_requests (status, created_at desc);
alter table public.coe_requests enable row level security;
