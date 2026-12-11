-- Payroll bank balance on the Contractor Ledger (2026-12-11). Safe to re-run.
-- One small row per payout cutoff: the starting bank balance Sir Rendy types in,
-- staff whose transmittal failed (not deducted), and the saved reconcile checks.
-- Admin only.
create table if not exists public.payroll_bank (
  cutoff_date    date primary key,
  start_balance  numeric not null,
  as_of          timestamptz not null default now(),
  failed         jsonb not null default '{}'::jsonb,  -- { staff_id: { at, note } }
  reconciles     jsonb not null default '[]'::jsonb,  -- [ { at, actual, expected, diff, failed_total } ]
  updated_at     timestamptz not null default now(),
  updated_by     uuid
);
alter table public.payroll_bank enable row level security;
drop policy if exists p_payroll_bank_admin on public.payroll_bank;
create policy p_payroll_bank_admin on public.payroll_bank for all to authenticated
  using (is_admin()) with check (is_admin());
