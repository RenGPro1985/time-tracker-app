-- ============================================================
-- Bayani Shield: cybersecurity, HIPAA and digital hygiene training (2026-12-25, Rendy). Safe to re-run.
--
-- This file has NO quiz answers on purpose (this repository is public). Run the private copy
-- "bayani-shield-setup.sql" that Sir Rendy keeps: it is this file plus the modules and answer key.
--
-- Browsers never touch these tables: RLS is on with no policies, and everything goes through the
-- functions below, which check who is calling. Grading happens here, so answers never reach the page.
-- Records have no foreign key to staff, so removing a staff account does not erase training proof
-- (HIPAA documentation is kept for 6 years).
-- ============================================================
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.training_settings (
  id           int primary key default 1 check (id = 1),
  live         boolean not null default false,      -- off = staff see nothing, admin can preview
  excluded     uuid[] not null default '{}',        -- accounts left off the list (test accounts etc.)
  last_backup  text,                                -- 'YYYY-MM' of the last copy sent to the SMB Drive
  updated_at   timestamptz not null default now()
);
insert into public.training_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.training_modules (
  id        text primary key,
  kind      text not null check (kind in ('core','monthly')),
  title     text not null,
  opens_on  date not null,
  due_on    date not null,
  lessons   int  not null,
  questions int  not null,
  pass      int  not null,
  ack       text                                    -- what staff sign (core course only)
);
create table if not exists public.training_key (
  qid        text primary key,                      -- '2027-02:3' or 'w:2027-01-11'
  module_id  text references public.training_modules(id) on delete cascade,
  answer     text not null,
  why        text not null
);
create table if not exists public.training_progress (
  staff_id     uuid not null,
  staff_name   text not null,
  module_id    text not null references public.training_modules(id),
  lessons      int[] not null default '{}',
  attempts     int not null default 0,
  first_score  int,
  score        int,                                 -- best score
  passed_at    timestamptz,
  signed_name  text,
  signed_at    timestamptz,
  signed_text  text,                                -- exact words that were signed
  updated_at   timestamptz not null default now(),
  primary key (staff_id, module_id)
);
create table if not exists public.training_weekly_answers (
  staff_id      uuid not null,
  staff_name    text not null,
  week_start    date not null,
  first_correct boolean not null,
  answered_at   timestamptz not null default now(),
  primary key (staff_id, week_start)
);
-- View-only people (Corbin). Not a portal or Supabase login, so it cannot reach anything else.
create table if not exists public.training_viewers (
  email        text primary key,
  name         text not null,
  pass_hash    text not null,
  active       boolean not null default true,
  fails        int not null default 0,
  locked_until timestamptz,
  last_seen    timestamptz,
  created_at   timestamptz not null default now()
);

alter table public.training_settings       enable row level security;
alter table public.training_modules        enable row level security;
alter table public.training_key            enable row level security;
alter table public.training_progress       enable row level security;
alter table public.training_weekly_answers enable row level security;
alter table public.training_viewers        enable row level security;
revoke all on public.training_settings, public.training_modules, public.training_key, public.training_progress,
  public.training_weekly_answers, public.training_viewers from anon, authenticated;

-- ---------- helpers (not callable from the browser) ----------
create or replace function public.training_today() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'Asia/Manila')::date $$;

create or replace function public.training_caller() returns public.staff language plpgsql stable security definer set search_path = '' as $$
declare s public.staff;
begin
  select * into s from public.staff where id = auth.uid() and active;
  if s.id is null then raise exception 'Please sign in again.'; end if;
  return s;
end $$;

create or replace function public.training_need_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if (public.training_caller()).role is distinct from 'admin' then raise exception 'Admins only.'; end if;
end $$;

-- New people get 14 days from their start date, and skip monthly lessons that closed before they joined.
create or replace function public.training_due(m public.training_modules, started date) returns date language sql immutable set search_path = '' as
$$ select case when m.kind = 'monthly' and started > m.due_on then null else greatest(m.due_on, coalesce(started, m.due_on) + 14 * (started > m.opens_on)::int) end $$;

create or replace function public.training_status(m public.training_modules, p public.training_progress, due date) returns text language sql stable set search_path = '' as $$
  select case
    when p.passed_at is not null and (m.ack is null or p.signed_at is not null) then 'done'
    when due is null then 'skip'
    when m.opens_on > public.training_today() then 'soon'
    when due < public.training_today() then 'overdue'
    when p.staff_id is not null then 'started'
    else 'todo' end $$;

create or replace function public.training_modules_for(sid uuid, started date) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(m.id, jsonb_build_object(
    's', public.training_status(m, p, public.training_due(m, started)), 'due', public.training_due(m, started),
    'l', coalesce(p.lessons, '{}'), 'a', coalesce(p.attempts, 0), 'sc', p.score,
    'p', (p.passed_at at time zone 'Asia/Manila')::date, 'g', (p.signed_at at time zone 'Asia/Manila')::date)), '{}')
  from public.training_modules m left join public.training_progress p on p.module_id = m.id and p.staff_id = sid $$;

create or replace function public.training_week() returns date language sql stable set search_path = '' as
$$ select date_trunc('week', public.training_today())::date $$;

create or replace function public.training_modules_public() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'title', title, 'opens', opens_on, 'due', due_on,
    'lessons', lessons, 'n', questions, 'pass', pass, 'ack', ack) order by opens_on), '[]') from public.training_modules $$;

-- ---------- staff ----------
create or replace function public.training_me() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.staff := public.training_caller(); st public.training_settings; w date := public.training_week(); a public.training_weekly_answers;
begin
  select * into st from public.training_settings where id = 1;
  if not st.live and s.role is distinct from 'admin' then return jsonb_build_object('live', false); end if;
  select * into a from public.training_weekly_answers where staff_id = s.id and week_start = w;
  return jsonb_build_object('live', st.live, 'today', public.training_today(), 'left_out', s.id = any(st.excluded),
    'modules', public.training_modules_public(),
    'mine', public.training_modules_for(s.id, coalesce(s.hire_date, (s.created_at at time zone 'Asia/Manila')::date)),
    'week', case when exists (select 1 from public.training_key where qid = 'w:' || w) then w end,
    'week_done', a.staff_id is not null);
end $$;

-- Shared guard. Returns false when nothing should be saved (admin preview before go-live).
create or replace function public.training_can_save(s public.staff, mid text) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare st public.training_settings; m public.training_modules;
begin
  select * into st from public.training_settings where id = 1;
  select * into m from public.training_modules where id = mid;
  if m.id is null then raise exception 'That lesson was not found.'; end if;
  if s.role = 'admin' and (not st.live or m.opens_on > public.training_today()) then return false; end if;
  if not st.live then raise exception 'Training is not open yet.'; end if;
  if m.opens_on > public.training_today() then raise exception 'This lesson is not open yet.'; end if;
  return true;
end $$;

create or replace function public.training_lesson_done(p_module text, p_lesson int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.staff := public.training_caller(); n int;
begin
  if not public.training_can_save(s, p_module) then return jsonb_build_object('ok', true, 'preview', true); end if;
  select lessons into n from public.training_modules where id = p_module;
  if p_lesson is null or p_lesson < 0 or p_lesson >= n then raise exception 'Unknown lesson.'; end if;
  insert into public.training_progress as t (staff_id, staff_name, module_id, lessons) values (s.id, s.full_name, p_module, array[p_lesson])
  on conflict (staff_id, module_id) do update set updated_at = now(),
    lessons = case when p_lesson = any(t.lessons) then t.lessons else t.lessons || p_lesson end;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.training_grade(p_module text, p_answers jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.staff := public.training_caller(); m public.training_modules; keep boolean; sc int; res jsonb; done int;
begin
  keep := public.training_can_save(s, p_module);
  select * into m from public.training_modules where id = p_module;
  if (select count(*) from public.training_key k where k.module_id = m.id and p_answers ? k.qid) < m.questions then
    raise exception 'Please answer every question first.'; end if;
  if keep then
    select coalesce(cardinality(lessons), 0) into done from public.training_progress where staff_id = s.id and module_id = m.id;
    if coalesce(done, 0) < m.lessons then raise exception 'Please finish every lesson before the quiz.'; end if;
  end if;
  select count(*) filter (where p_answers->>k.qid = k.answer),
         jsonb_object_agg(k.qid, jsonb_build_object('ok', p_answers->>k.qid = k.answer, 'why', k.why))
    into sc, res from public.training_key k where k.module_id = m.id;
  if keep then
    update public.training_progress t set attempts = t.attempts + 1, first_score = coalesce(t.first_score, sc),
      score = greatest(coalesce(t.score, 0), sc), updated_at = now(),
      passed_at = coalesce(t.passed_at, case when sc >= m.pass then now() end)
    where staff_id = s.id and module_id = m.id;
  end if;
  return jsonb_build_object('score', sc, 'n', m.questions, 'pass', m.pass, 'passed', sc >= m.pass, 'results', res, 'preview', not keep);
end $$;

create or replace function public.training_sign(p_module text, p_name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.staff := public.training_caller(); m public.training_modules; p public.training_progress;
  norm text := lower(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'));
begin
  if norm <> lower(regexp_replace(trim(s.full_name), '\s+', ' ', 'g')) then
    raise exception 'Type your name exactly as it appears in the portal: %', s.full_name; end if;
  if not public.training_can_save(s, p_module) then return jsonb_build_object('ok', true, 'preview', true); end if;
  select * into m from public.training_modules where id = p_module;
  if m.ack is null then raise exception 'This lesson does not need a signature.'; end if;
  update public.training_progress set signed_name = trim(p_name), signed_at = now(), signed_text = m.ack, updated_at = now()
   where staff_id = s.id and module_id = m.id and passed_at is not null and signed_at is null;
  select * into p from public.training_progress where staff_id = s.id and module_id = m.id;
  if p.signed_at is null then raise exception 'Please pass the quiz before signing.'; end if;
  return jsonb_build_object('ok', true, 'signed_at', p.signed_at);
end $$;

-- Only the first answer of the week is recorded. Later tries just show feedback.
create or replace function public.training_weekly(p_week date, p_choice text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.staff := public.training_caller(); k public.training_key; is_live boolean;
begin
  select live into is_live from public.training_settings where id = 1;
  if not is_live and s.role is distinct from 'admin' then raise exception 'Training is not open yet.'; end if;
  if p_week is distinct from public.training_week() then raise exception 'A new question is out. Please reload the page.'; end if;
  select * into k from public.training_key where qid = 'w:' || p_week;
  if k.qid is null then raise exception 'There is no question this week.'; end if;
  if is_live then
    insert into public.training_weekly_answers (staff_id, staff_name, week_start, first_correct)
    values (s.id, s.full_name, p_week, coalesce(p_choice = k.answer, false)) on conflict do nothing;
  end if;
  return jsonb_build_object('ok', coalesce(p_choice = k.answer, false), 'why', k.why);
end $$;

-- ---------- records (admin, Corbin's page, Slack reminders, Drive copy) ----------
create or replace function public.training_records() returns jsonb language sql stable security definer set search_path = '' as $$
  with st as (select * from public.training_settings where id = 1),
  weeks as (select count(*)::int n from public.training_key where module_id is null and substr(qid, 3)::date <= public.training_today()),
  ppl as (
    select s.id, s.full_name, s.role, c.name client, coalesce(s.hire_date, (s.created_at at time zone 'Asia/Manila')::date) started
    from public.staff s left join public.clients c on c.id = s.client_id cross join st
    where s.active and (s.role = 'admin' or s.client_id is not null) and not (s.id = any(st.excluded)))
  select jsonb_build_object('at', now(), 'live', (select live from st), 'today', public.training_today(), 'weeks', (select n from weeks),
    'modules', public.training_modules_public(),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.full_name,
        'client', coalesce(p.client, case when p.role = 'admin' then 'SMB VS' end), 'm', public.training_modules_for(p.id, p.started),
        'w', (select jsonb_build_array(count(*), count(*) filter (where first_correct)) from public.training_weekly_answers a where a.staff_id = p.id))
      order by p.full_name) from ppl p), '[]'),
    -- people who left: kept for the 6-year record, included in downloads only
    'past', coalesce((select jsonb_agg(jsonb_build_object('id', x.staff_id, 'name', x.staff_name, 'client', 'Former', 'm', public.training_modules_for(x.staff_id, null)))
      from (select staff_id, max(staff_name) staff_name from public.training_progress group by staff_id) x cross join st
      where not exists (select 1 from ppl where ppl.id = x.staff_id) and not (x.staff_id = any(st.excluded))), '[]')) $$;

create or replace function public.training_report() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.training_need_admin();
  return public.training_records() || jsonb_build_object(
    'left_out', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.full_name) order by s.full_name)
      from public.staff s, public.training_settings t where s.id = any(t.excluded) and s.active), '[]'),
    'viewers', coalesce((select jsonb_agg(jsonb_build_object('email', email, 'name', name, 'active', active, 'last_seen', last_seen) order by name)
      from public.training_viewers), '[]'));
end $$;

create or replace function public.training_set(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.training_need_admin();
  if p ? 'live' then update public.training_settings set live = (p->>'live')::boolean, updated_at = now() where id = 1; end if;
  if p ? 'leave_out' then update public.training_settings set updated_at = now(),
    excluded = array_append(array_remove(excluded, (p->>'leave_out')::uuid), (p->>'leave_out')::uuid) where id = 1; end if;
  if p ? 'put_back' then update public.training_settings set excluded = array_remove(excluded, (p->>'put_back')::uuid), updated_at = now() where id = 1; end if;
  return jsonb_build_object('ok', true);
end $$;

-- Creates view-only access or resets its password. The password is returned once and only its hash is stored.
create or replace function public.training_viewer_save(p_email text, p_name text) returns jsonb language plpgsql security definer set search_path = extensions, public, pg_temp as $$
declare e text := lower(trim(coalesce(p_email, ''))); pw text;
begin
  perform public.training_need_admin();
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address.'; end if;
  if trim(coalesce(p_name, '')) = '' then raise exception 'Enter a name.'; end if;
  pw := rtrim(regexp_replace(encode(gen_random_bytes(10), 'hex'), '(.{5})', '\1-', 'g'), '-');
  insert into public.training_viewers (email, name, pass_hash) values (e, trim(p_name), crypt(pw, gen_salt('bf', 10)))
  on conflict (email) do update set name = excluded.name, pass_hash = excluded.pass_hash, active = true, fails = 0, locked_until = null;
  return jsonb_build_object('email', e, 'password', pw);
end $$;

create or replace function public.training_viewer_active(p_email text, p_on boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.training_need_admin();
  update public.training_viewers set active = p_on, fails = 0, locked_until = null where email = lower(trim(p_email));
  return jsonb_build_object('ok', found);
end $$;

-- The one thing a view-only person can call. Errors are returned, not raised, so failed tries are counted.
create or replace function public.training_view(p_email text, p_password text) returns jsonb language plpgsql security definer set search_path = extensions, public, pg_temp as $$
declare v public.training_viewers;
begin
  select * into v from public.training_viewers where email = lower(trim(coalesce(p_email, ''))) for update;
  if v.email is null then return jsonb_build_object('error', 'That email or password is not right.'); end if;
  if v.locked_until > now() then return jsonb_build_object('error', 'Too many tries. Please wait 15 minutes.'); end if;
  if v.pass_hash <> crypt(coalesce(p_password, ''), v.pass_hash) then
    update public.training_viewers set fails = case when fails >= 7 then 0 else fails + 1 end,
      locked_until = case when fails >= 7 then now() + interval '15 minutes' end where email = v.email;
    return jsonb_build_object('error', 'That email or password is not right.');
  end if;
  if not v.active then return jsonb_build_object('error', 'This access is turned off. Please ask Sir Rendy.'); end if;
  update public.training_viewers set fails = 0, locked_until = null, last_seen = now() where email = v.email;
  return public.training_records() || jsonb_build_object('viewer', v.name);
end $$;

-- ---------- who may call what ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'training\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.proname in ('training_me','training_lesson_done','training_grade','training_sign','training_weekly','training_report',
                     'training_set','training_viewer_save','training_viewer_active') then
      execute format('grant execute on function %s to authenticated', f.sig);
    elsif f.proname = 'training_view' then execute format('grant execute on function %s to anon', f.sig);
    end if;
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
end $$;
grant select, update on public.training_settings to service_role;
