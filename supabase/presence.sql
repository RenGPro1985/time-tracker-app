-- ============================================================
-- Presence Check for work-from-home shifts (2026-12-31, Rendy)
-- Paste into Supabase > SQL Editor > Run. Safe to re-run. Starts switched OFF.
-- Records: random "are you there?" checks with a short note, and long idle stretches.
-- Never records screens, keystrokes, apps or websites. Never touches pay or time logs.
-- ============================================================
create table if not exists public.presence_settings (
  id          int primary key default 1 check (id = 1),
  enabled     boolean not null default false,
  checks      int not null default 3  check (checks between 1 and 6),
  answer_min  int not null default 10 check (answer_min between 5 and 30),
  idle_min    int not null default 15 check (idle_min between 5 and 60),
  skip_breaks boolean not null default true,
  updated_at  timestamptz not null default now(),
  updated_by  uuid
);
insert into public.presence_settings (id) values (1) on conflict (id) do nothing;

-- days: 1 = Monday ... 7 = Sunday, by the date the shift starts (PHT)
create table if not exists public.presence_staff (
  staff_id uuid primary key references public.staff(id) on delete cascade,
  days     int[] not null default '{1,2,3,4,5}'
);
create table if not exists public.presence_shift (
  shift_id   uuid primary key references public.shifts(id) on delete cascade,
  staff_id   uuid not null references public.staff(id) on delete cascade,
  shift_date date not null,
  idle_state text not null default 'unknown' check (idle_state in ('unknown','granted','denied','unsupported'))
);
create index if not exists presence_shift_date_idx on public.presence_shift (shift_date);
create table if not exists public.presence_checks (
  id          bigint generated always as identity primary key,
  shift_id    uuid not null references public.presence_shift(shift_id) on delete cascade,
  staff_id    uuid not null,
  due_at      timestamptz not null,
  answer_min  int not null,
  answered_at timestamptz,
  note        text
);
create index if not exists presence_checks_shift_idx on public.presence_checks (shift_id, due_at);
create table if not exists public.presence_idle (
  id         bigint generated always as identity primary key,
  shift_id   uuid not null references public.presence_shift(shift_id) on delete cascade,
  staff_id   uuid not null,
  started_at timestamptz not null,
  ended_at   timestamptz
);
create index if not exists presence_idle_shift_idx on public.presence_idle (shift_id);

alter table public.presence_settings enable row level security;
alter table public.presence_staff    enable row level security;
alter table public.presence_shift    enable row level security;
alter table public.presence_checks   enable row level security;
alter table public.presence_idle     enable row level security;
revoke all on public.presence_settings, public.presence_staff, public.presence_shift, public.presence_checks, public.presence_idle from anon, authenticated;

-- ---------- helpers (not callable from the browser) ----------
create or replace function public.presence_need_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.staff where id = auth.uid() and role = 'admin' and active) then raise exception 'Admins only.'; end if;
end $$;

create or replace function public.presence_on_break(p_shift uuid, p_at timestamptz) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.entries e where e.shift_id = p_shift and e.activity like '%Break%' and coalesce(e.active, true)
    and e.started_at <= p_at and (e.ended_at is null or e.ended_at > p_at)) $$;

-- the next check that can still be answered
create or replace function public.presence_next(p_shift uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'due', c.due_at, 'until', c.due_at + make_interval(mins => c.answer_min))
  from public.presence_checks c where c.shift_id = p_shift and c.answered_at is null and c.due_at + make_interval(mins => c.answer_min) > now()
  order by c.due_at limit 1 $$;

-- ---------- staff ----------
create or replace function public.presence_start(p_shift uuid, p_idle text default 'unknown') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cfg public.presence_settings; sh record; cl record; d date; len interval; a timestamptz; z timestamptz; seg interval; i int; made int;
begin
  select * into cfg from public.presence_settings where id = 1;
  if not cfg.enabled then return jsonb_build_object('on', false); end if;
  select s.id, s.staff_id, s.login_at into sh from public.shifts s where s.id = p_shift and s.staff_id = auth.uid() and s.logout_at is null;
  if sh.id is null then return jsonb_build_object('on', false); end if;
  select c.shift_start, c.shift_end into cl from public.staff s left join public.clients c on c.id = s.client_id where s.id = sh.staff_id;
  -- a log-in after midnight still belongs to last night's shift
  d := case when coalesce(cl.shift_start, '21:00'::time) < '12:00'::time then (sh.login_at at time zone 'Asia/Manila')::date
            else ((sh.login_at at time zone 'Asia/Manila') - interval '12 hours')::date end;
  if not exists (select 1 from public.presence_staff p where p.staff_id = sh.staff_id and extract(isodow from d)::int = any (p.days)) then
    return jsonb_build_object('on', false); end if;

  if p_idle not in ('granted','denied','unsupported') then p_idle := 'unknown'; end if;
  insert into public.presence_shift (shift_id, staff_id, shift_date, idle_state) values (sh.id, sh.staff_id, d, p_idle) on conflict (shift_id) do nothing;
  get diagnostics made = row_count;
  if made = 0 then
    update public.presence_shift set idle_state = p_idle where shift_id = sh.id and idle_state <> p_idle and p_idle <> 'unknown';
  else
    len := coalesce(cl.shift_end, '06:00'::time) - coalesce(cl.shift_start, '21:00'::time);
    if len <= interval '0' then len := len + interval '24 hours'; end if;
    a := greatest(now(), sh.login_at) + interval '15 minutes';
    z := sh.login_at + len - make_interval(mins => cfg.answer_min + 10);
    if z > a then
      seg := (z - a) / cfg.checks;
      for i in 0 .. cfg.checks - 1 loop
        insert into public.presence_checks (shift_id, staff_id, due_at, answer_min) values (sh.id, sh.staff_id, a + seg * i + seg * (0.1 + random() * 0.8), cfg.answer_min);
      end loop;
    end if;
    if random() < 0.03 then delete from public.presence_shift where shift_date < current_date - 180; end if;
  end if;
  return jsonb_build_object('on', true, 'now', now(), 'idle_min', cfg.idle_min, 'answer_min', cfg.answer_min, 'next', public.presence_next(sh.id));
end $$;

-- A check is due: show it, or move it if they are on a break right now.
create or replace function public.presence_due(p_id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.presence_checks;
begin
  select * into c from public.presence_checks where id = p_id and staff_id = auth.uid();
  if c.id is null then raise exception 'Check not found.'; end if;
  if c.answered_at is null and c.due_at <= now() and c.due_at + make_interval(mins => c.answer_min) > now()
     and (select skip_breaks from public.presence_settings where id = 1) and public.presence_on_break(c.shift_id, now()) then
    update public.presence_checks set due_at = now() + make_interval(mins => 10 + floor(random() * 20)::int) where id = c.id;
    return jsonb_build_object('show', false, 'now', now(), 'next', public.presence_next(c.shift_id));
  end if;
  return jsonb_build_object('show', c.answered_at is null and c.due_at <= now() and c.due_at + make_interval(mins => c.answer_min) > now(),
    'now', now(), 'next', public.presence_next(c.shift_id));
end $$;

-- Late answers are kept and shown as late.
create or replace function public.presence_answer(p_id bigint, p_note text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.presence_checks; n text := left(btrim(coalesce(p_note, '')), 200);
begin
  if length(n) < 3 then raise exception 'Please type what you are working on.'; end if;
  update public.presence_checks set answered_at = now(), note = n where id = p_id and staff_id = auth.uid() and answered_at is null and due_at <= now() returning * into c;
  if c.id is null then raise exception 'That check was already answered.'; end if;
  return jsonb_build_object('late', now() > c.due_at + make_interval(mins => c.answer_min), 'now', now(), 'next', public.presence_next(c.shift_id));
end $$;

-- Idle began (p_id null) or ended (p_id given).
create or replace function public.presence_idle_log(p_shift uuid, p_id bigint default null, p_since timestamptz default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare r bigint;
begin
  if p_id is not null then
    update public.presence_idle set ended_at = now() where id = p_id and staff_id = auth.uid() and ended_at is null returning id into r;
    return r;
  end if;
  if not exists (select 1 from public.presence_shift p join public.shifts s on s.id = p.shift_id where p.shift_id = p_shift and p.staff_id = auth.uid() and s.logout_at is null) then return null; end if;
  if (select count(*) from public.presence_idle where shift_id = p_shift) >= 60 then return null; end if;
  update public.presence_idle set ended_at = least(now(), greatest(started_at, coalesce(p_since, now()))) where shift_id = p_shift and ended_at is null;
  insert into public.presence_idle (shift_id, staff_id, started_at)
    values (p_shift, auth.uid(), greatest(least(coalesce(p_since, now()), now()), now() - interval '65 minutes')) returning id into r;
  return r;
end $$;

-- ---------- admin ----------
create or replace function public.presence_admin(p_date date) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.presence_need_admin();
  return jsonb_build_object(
    'settings', (select to_jsonb(s) from public.presence_settings s where id = 1),
    'staff', (select coalesce(jsonb_object_agg(staff_id, to_jsonb(days)), '{}') from public.presence_staff),
    'shifts', (select coalesce(jsonb_agg(jsonb_build_object('staff_id', p.staff_id, 'idle_state', p.idle_state, 'login_at', s.login_at, 'logout_at', s.logout_at,
      'checks', (select coalesce(jsonb_agg(jsonb_build_object('due', c.due_at, 'answered_at', c.answered_at, 'note', c.note, 'status', case
          when c.answered_at <= c.due_at + make_interval(mins => c.answer_min) then 'ok'
          when public.presence_on_break(p.shift_id, c.due_at) then 'break'
          when c.answered_at is not null then 'late'
          when c.due_at + make_interval(mins => c.answer_min) > now() then 'open' else 'missed' end) order by c.due_at), '[]')
        from public.presence_checks c where c.shift_id = p.shift_id and c.due_at <= now()
          and (s.logout_at is null or c.answered_at is not null or c.due_at + make_interval(mins => c.answer_min) <= s.logout_at)),
      'idle', (select coalesce(jsonb_agg(jsonb_build_object('from', x.a, 'to', x.z, 'min', x.m) order by x.a) filter (where x.m >= 1), '[]') from (
          select i.started_at a, t.z, round(greatest(0, extract(epoch from t.z - i.started_at) - coalesce((
            select sum(extract(epoch from least(t.z, coalesce(e.ended_at, t.z)) - greatest(i.started_at, e.started_at)))
            from public.entries e where e.shift_id = p.shift_id and e.activity like '%Break%' and coalesce(e.active, true)
              and e.started_at < t.z and coalesce(e.ended_at, t.z) > i.started_at), 0)) / 60)::int m
          from public.presence_idle i cross join lateral (select least(coalesce(i.ended_at, s.logout_at, now()), coalesce(s.logout_at, now())) z) t
          where i.shift_id = p.shift_id and t.z > i.started_at) x))), '[]')
      from public.presence_shift p join public.shifts s on s.id = p.shift_id where p.shift_date = p_date));
end $$;

create or replace function public.presence_admin_save(p_settings jsonb, p_staff jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.presence_need_admin();
  update public.presence_settings set enabled = (p_settings->>'enabled')::boolean, checks = (p_settings->>'checks')::int, answer_min = (p_settings->>'answer_min')::int,
    idle_min = (p_settings->>'idle_min')::int, skip_breaks = (p_settings->>'skip_breaks')::boolean, updated_at = now(), updated_by = auth.uid() where id = 1;
  delete from public.presence_staff where not (p_staff ? staff_id::text);
  insert into public.presence_staff (staff_id, days)
    select k::uuid, array(select distinct x::int from jsonb_array_elements_text(v) x where x::int between 1 and 7 order by 1)
    from jsonb_each(p_staff) j(k, v) where jsonb_array_length(v) > 0
    on conflict (staff_id) do update set days = excluded.days;
end $$;

revoke execute on function public.presence_need_admin(), public.presence_on_break(uuid, timestamptz), public.presence_next(uuid), public.presence_start(uuid, text),
  public.presence_due(bigint), public.presence_answer(bigint, text), public.presence_idle_log(uuid, bigint, timestamptz), public.presence_admin(date),
  public.presence_admin_save(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.presence_start(uuid, text), public.presence_due(bigint), public.presence_answer(bigint, text),
  public.presence_idle_log(uuid, bigint, timestamptz), public.presence_admin(date), public.presence_admin_save(jsonb, jsonb) to authenticated;

notify pgrst, 'reload schema';
select 'Presence Check installed. The switch is ' || case when enabled then 'ON' else 'OFF' end as result from public.presence_settings;
