-- PM Evaluation (2026-12-20, Rendy). Safe to re-run.
-- Staff rate Sir Rendy as PM, the portal tools and the games. Answers are server-only
-- (RLS on, no client policies): every read/write goes through /api/pmeval/* (server/pmeval.js),
-- and the admin results endpoint never returns who answered what.

create table if not exists public.pm_eval_rounds (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  opens_on        date not null,
  closes_on       date not null,               -- staff can submit/edit until 11:59 PM PHT
  is_open         boolean not null default true,
  min_responses   int not null default 3 check (min_responses >= 3),
  slack_reminders boolean not null default true,
  hidden_items    text[] not null default '{}', -- tool/game ids (t1..t9, g1..g12) left off the form
  created_at      timestamptz not null default now(),
  created_by      uuid
);

create table if not exists public.pm_eval_responses (
  round_id     uuid not null references public.pm_eval_rounds(id) on delete cascade,
  staff_id     uuid not null references public.staff(id) on delete cascade,
  answers      jsonb not null default '{}',
  submitted_at timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (round_id, staff_id)
);

alter table public.pm_eval_rounds    enable row level security;
alter table public.pm_eval_responses enable row level security;

-- First round: open now, closes Dec 31 2026
insert into public.pm_eval_rounds (title, opens_on, closes_on)
select '2026 PM Evaluation', date '2026-12-20', date '2026-12-31'
where not exists (select 1 from public.pm_eval_rounds);
