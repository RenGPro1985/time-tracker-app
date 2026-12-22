-- Admin Timesheets "Include on invoice" ticks (2026-12-22). Safe to re-run.
-- One small row = this staff member is LEFT OFF this client's bi-weekly invoice for
-- this period only. No row = included, so every new period starts with everyone ticked.
-- Billing only: Contractor Ledger, time logs, attendance and YEB never read this table.
-- Admin only.
create table if not exists public.invoice_exclusions (
  client_id     uuid not null references public.clients(id) on delete cascade,
  period_start  date not null,
  staff_id      uuid not null references public.staff(id) on delete cascade,
  created_at    timestamptz not null default now(),
  created_by    uuid default auth.uid(),
  primary key (client_id, period_start, staff_id)
);
alter table public.invoice_exclusions enable row level security;
drop policy if exists p_invoice_exclusions_admin on public.invoice_exclusions;
create policy p_invoice_exclusions_admin on public.invoice_exclusions for all to authenticated
  using (is_admin()) with check (is_admin());
grant select, insert, update, delete on public.invoice_exclusions to authenticated;
notify pgrst, 'reload schema';
