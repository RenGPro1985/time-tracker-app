-- Staff Year End Bonus view (2026-12-06). Safe to re-run.
-- One row per staff per year, written by the admin "📣 Publish numbers" button on YTD Attendance & YEB.
-- Staff can read ONLY their own row and ONLY while visible = true (the admin "👁 Visible to staff" toggle).
create table if not exists public.yeb_published (
  staff_id           uuid not null references public.staff(id) on delete cascade,
  calendar_year      int  not null,
  as_of              date,            -- data cut-off of the YTD snapshot
  payout_date        date,            -- 3rd Saturday of December
  monthly_base_pay   numeric(12,2),
  base_pay_note      text,
  eligible_earnings  numeric(12,2),
  year_end_bonus     numeric(12,2),   -- eligible ÷ 12
  pa_days            int,             -- PA + SL
  out_days           int,
  absence_deduction  numeric(12,2),
  less_absences      numeric(12,2),   -- earned so far
  forecast_add       numeric(12,2),   -- rest of the year ÷ 12
  forecast_bonus     numeric(12,2),   -- full-year bonus (paid on payout day)
  visible            boolean not null default false,
  published_at       timestamptz,
  published_by       uuid,
  paid_amount        numeric(12,2),   -- recorded by "💸 Record payout"
  paid_on            date,
  paid_recorded_at   timestamptz,
  primary key (staff_id, calendar_year)
);
alter table public.yeb_published enable row level security;
drop policy if exists p_yeb_read  on public.yeb_published;
drop policy if exists p_yeb_admin on public.yeb_published;
create policy p_yeb_read  on public.yeb_published for select to authenticated using ((staff_id = auth.uid() and visible) or is_admin());
create policy p_yeb_admin on public.yeb_published for all    to authenticated using (is_admin()) with check (is_admin());

-- 2026-12-06 b45: automatic January true-up → Ledger "Adjustments".
alter table public.yeb_published add column if not exists trueup_amount  numeric(12,2); -- final − paid (negative = staff owes)
alter table public.yeb_published add column if not exists trueup_cutoff  date;          -- payout cutoff it lands on (normally Jan 15)
alter table public.yeb_published add column if not exists trueup_set_at  timestamptz;
-- Staff may also read their own row once a payout/true-up exists (so their Ledger row shows the same Adjustments as admin's).
drop policy if exists p_yeb_read on public.yeb_published;
create policy p_yeb_read on public.yeb_published for select to authenticated
  using ((staff_id = auth.uid() and (visible or paid_amount is not null or trueup_cutoff is not null)) or is_admin());
