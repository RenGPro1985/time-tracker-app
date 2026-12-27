-- ============================================================
-- Phone block, device log and phone pass (2026-12-27, Rendy). Safe to re-run.
--
-- What it does
--   * device_log      one row per LOGIN / LOGOUT, and per blocked attempt (device, IP, provider)
--   * device_pass     phone passes: asked for by staff, or given by admin, always with an end time
--   * device_session  the last device check of each signed-in browser
--   * device_settings the on/off switch. It installs OFF: phones are only recorded until admin turns it on.
--   * a guard on shifts and entries: when the switch is on, a phone or tablet cannot start a shift,
--     switch activities or log out, even if someone goes around the page.
--
-- Who is never blocked: admins, admin edits, the Render server, the automatic 10-hour log-out,
-- and anyone with a running phone pass. A browser that was never checked is only judged by its
-- own user-agent, so a missing check can never stop a real computer from clocking in.
--
-- Browsers never touch these tables: RLS is on with no policies; everything goes through functions.
-- ============================================================

create table if not exists public.device_settings (
  id           int primary key default 1 check (id = 1),
  block_phones boolean not null default false,
  updated_at   timestamptz not null default now(),
  updated_by   uuid
);
insert into public.device_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.device_log (
  id           bigint generated always as identity primary key,
  staff_id     uuid not null references public.staff(id) on delete cascade,
  at           timestamptz not null default now(),
  action       text not null check (action in ('LOGIN','LOGOUT','SWITCH')),
  result       text not null check (result in ('ok','blocked','pass','phone')),
  kind         text not null,
  posing       boolean not null default false,
  label        text not null,
  device_id    text,
  ip           text,
  isp          text,
  new_device   boolean not null default false,
  new_network  boolean not null default false,
  pass_id      bigint
);
create index if not exists device_log_staff_idx on public.device_log (staff_id, at desc);
create index if not exists device_log_at_idx on public.device_log (at desc);

create table if not exists public.device_pass (
  id           bigint generated always as identity primary key,
  staff_id     uuid not null references public.staff(id) on delete cascade,
  status       text not null check (status in ('pending','approved','declined','ended')),
  reason       text not null,
  created_at   timestamptz not null default now(),
  decided_at   timestamptz,
  decided_by   uuid,
  expires_at   timestamptz
);
create index if not exists device_pass_staff_idx on public.device_pass (staff_id, created_at desc);

create table if not exists public.device_session (
  session_id   text primary key,
  staff_id     uuid not null references public.staff(id) on delete cascade,
  is_phone     boolean not null,
  checked_at   timestamptz not null default now()
);

alter table public.device_settings enable row level security;
alter table public.device_log      enable row level security;
alter table public.device_pass     enable row level security;
alter table public.device_session  enable row level security;
revoke all on public.device_settings, public.device_log, public.device_pass, public.device_session from anon, authenticated;
grant select on public.device_pass to service_role;

-- ---------- helpers (not callable from the browser) ----------
create or replace function public.device_header(h text) returns text language plpgsql stable set search_path = '' as $$
begin
  return nullif(current_setting('request.headers', true), '')::json ->> h;
exception when others then return null;
end $$;

create or replace function public.device_session_id() returns text language sql stable set search_path = '' as
$$ select coalesce(auth.jwt() ->> 'session_id', auth.uid()::text) $$;

-- Reads the browser's own signals. Windows laptops with touch screens count as computers.
create or replace function public.device_classify(ua text, i jsonb, out kind text, out posing boolean, out label text)
language plpgsql immutable set search_path = '' as $$
declare
  touch   int     := case when i->>'touch' ~ '^\d{1,3}$' then (i->>'touch')::int else 0 end;
  coarse  boolean := coalesce(i->>'coarse', '') = 'true';
  plat    text    := coalesce(i->>'plat', '');
  uaplat  text    := coalesce(i->>'uaPlat', '');
  side    int     := case when i->>'side' ~ '^\d{1,5}$' then (i->>'side')::int else 9999 end;
  os text; br text;
begin
  ua := coalesce(ua, ''); posing := false; kind := 'computer';
  if ua ~* 'iPad' or (ua ~* 'Android' and ua !~* 'Mobile') or ua ~* 'Tablet' and ua !~* 'Windows NT' then kind := 'tablet';
  elsif ua ~* 'Android|iPhone|iPod|Windows Phone|IEMobile|Opera Mini|Mobile' then kind := 'phone';
  -- "Desktop site" is on: the browser claims to be a computer, but the device says otherwise
  elsif ua ~ 'Macintosh' and touch > 1 then posing := true; kind := case when side <= 500 then 'phone' else 'tablet' end;
  elsif uaplat ~* 'android' or i->>'uaMobile' = 'true' then posing := true;
  elsif touch > 0 and plat ~* '^(iPhone|iPad|iPod|Linux arm|Linux aarch|Android)' and ua !~ 'CrOS' then posing := true;
  elsif touch > 0 and coarse and ua ~ 'Linux' and ua !~ 'CrOS' then posing := true;
  elsif touch > 0 and ua ~ 'Windows NT' and plat <> '' and plat !~* '^Win' then posing := true;
  end if;
  if posing and kind = 'computer' then kind := case when side <= 600 then 'phone' else 'tablet' end; end if;

  os := case
    when ua ~* 'iPhone|iPod' then 'iPhone' when ua ~* 'iPad' then 'iPad'
    when ua ~* 'Android' then 'Android ' || kind
    when posing and ua ~ 'Macintosh' then case when kind = 'phone' then 'iPhone' else 'iPad' end
    when posing then 'Android ' || kind
    when ua ~ 'Windows' then 'Windows' when ua ~ 'CrOS' then 'Chromebook'
    when ua ~ 'Macintosh' then 'Mac' when ua ~ 'Linux' then 'Linux' else 'Unknown device' end;
  br := case
    when ua ~ 'Slack' then 'Slack' when ua ~ 'Edg' then 'Edge' when ua ~ 'OPR|Opera' then 'Opera' when ua ~ 'SamsungBrowser' then 'Samsung Internet'
    when ua ~ 'Firefox|FxiOS' then 'Firefox' when ua ~ 'Chrome|CriOS' then 'Chrome' when ua ~ 'Safari' then 'Safari' else 'other browser' end;
  label := os || ', ' || br;
end $$;

create or replace function public.device_active_pass(sid uuid) returns public.device_pass language sql stable security definer set search_path = '' as $$
  select * from public.device_pass where staff_id = sid and status = 'approved' and expires_at > now() order by expires_at desc limit 1 $$;

create or replace function public.device_need_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.staff where id = auth.uid() and role = 'admin' and active) then raise exception 'Admins only.'; end if;
end $$;

create or replace function public.device_notify(sid uuid, t text, b text) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.in_app_notifications (staff_id, title, body) values (sid, t, b);
exception when others then null;  -- a notice must never stop the pass itself
end $$;

-- ---------- the guard ----------
create or replace function public.device_guard() returns trigger language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); phone boolean;
begin
  if uid is null or new.staff_id is distinct from uid then return new; end if;                    -- server or admin edit
  if not exists (select 1 from public.device_settings where id = 1 and block_phones) then return new; end if;
  if tg_table_name = 'shifts' and tg_op = 'UPDATE' and (to_jsonb(new) ->> 'logout_reason') like 'auto%' then return new; end if;
  select s.is_phone into phone from public.device_session s where s.session_id = public.device_session_id() and s.staff_id = uid;
  phone := coalesce(phone, false) or (public.device_classify(public.device_header('user-agent'), '{}'::jsonb)).kind <> 'computer';
  if not phone then return new; end if;
  if exists (select 1 from public.staff where id = uid and role = 'admin') then return new; end if;
  if (public.device_active_pass(uid)).id is not null then return new; end if;
  raise exception 'The time tracker does not work on phones or tablets. Please use your work computer, or ask Sir Rendy for a phone pass.' using hint = 'PHONE_BLOCKED';
end $$;

drop trigger if exists zz_device_guard_login  on public.shifts;
drop trigger if exists zz_device_guard_logout on public.shifts;
drop trigger if exists zz_device_guard_entry  on public.entries;
create trigger zz_device_guard_login  before insert on public.shifts for each row execute function public.device_guard();
create trigger zz_device_guard_logout before update of logout_at on public.shifts for each row
  when (old.logout_at is null and new.logout_at is not null) execute function public.device_guard();
create trigger zz_device_guard_entry  before insert on public.entries for each row execute function public.device_guard();

-- ---------- staff ----------
-- p_action: STATE (page opened, nothing is logged), LOGIN, LOGOUT or SWITCH (logged only when blocked)
create or replace function public.device_check(p_action text, p_info jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.staff; c record; p public.device_pass; rq public.device_pass; on_ boolean; blocked boolean; res text; ev bigint;
  ua text := coalesce(public.device_header('user-agent'), left(p_info->>'ua', 400));
  dev text := left(p_info->>'id', 64); addr text; isnew boolean := false;
begin
  select * into s from public.staff where id = auth.uid() and active;
  if s.id is null then raise exception 'Please sign in again.'; end if;
  if s.role = 'admin' then return jsonb_build_object('admin', true, 'blocked', false); end if;
  if p_action not in ('STATE','LOGIN','LOGOUT','SWITCH') then raise exception 'Unknown action.'; end if;

  select * into c from public.device_classify(ua, coalesce(p_info, '{}'));
  insert into public.device_session as d (session_id, staff_id, is_phone) values (public.device_session_id(), s.id, c.kind <> 'computer')
    on conflict (session_id) do update set staff_id = excluded.staff_id, is_phone = excluded.is_phone, checked_at = now()
    where d.staff_id <> excluded.staff_id or d.is_phone <> excluded.is_phone or d.checked_at < now() - interval '12 hours';
  select block_phones into on_ from public.device_settings where id = 1;
  p := public.device_active_pass(s.id);
  blocked := coalesce(on_, false) and c.kind <> 'computer' and p.id is null;
  res := case when c.kind = 'computer' then 'ok' when p.id is not null then 'pass' when blocked then 'blocked' else 'phone' end;

  if p_action in ('LOGIN','LOGOUT') or (p_action = 'SWITCH' and blocked) then
    if not (blocked and exists (select 1 from public.device_log l where l.staff_id = s.id and l.action = p_action and l.result = 'blocked' and l.label = c.label and l.at > now() - interval '3 minutes')) then
      addr := left(coalesce(public.device_header('cf-connecting-ip'), split_part(public.device_header('x-forwarded-for'), ',', 1)), 64);
      if dev is not null and c.kind = 'computer' then
        isnew := exists (select 1 from public.device_log l where l.staff_id = s.id and l.kind = 'computer' and l.device_id is not null)
             and not exists (select 1 from public.device_log l where l.staff_id = s.id and l.device_id = dev);
      end if;
      insert into public.device_log (staff_id, action, result, kind, posing, label, device_id, ip, new_device, pass_id)
        values (s.id, p_action, res, c.kind, c.posing, c.label, dev, addr, isnew, case when res = 'pass' then p.id end) returning id into ev;
      if p_action = 'LOGIN' and random() < 0.03 then  -- housekeeping: keep about 6 months
        delete from public.device_log where at < now() - interval '180 days';
        delete from public.device_session where checked_at < now() - interval '60 days';
      end if;
    end if;
  end if;

  select * into rq from public.device_pass where staff_id = s.id and created_at > now() - interval '12 hours' order by created_at desc limit 1;
  return jsonb_build_object('blocked', blocked, 'kind', c.kind, 'on', coalesce(on_, false), 'event', ev,
    'pass_until', p.expires_at, 'request', case when rq.id is not null then rq.status end);
end $$;

-- The page adds the internet provider a moment later, once the lookup answers.
create or replace function public.device_isp(p_event bigint, p_isp text) returns void language plpgsql security definer set search_path = '' as $$
declare v text := nullif(left(btrim(p_isp), 80), '');
begin
  if v is null then return; end if;
  update public.device_log e set isp = v,
    new_network = exists (select 1 from public.device_log l where l.staff_id = e.staff_id and l.id <> e.id and l.isp is not null and l.result <> 'blocked' and l.at > now() - interval '60 days')
              and not exists (select 1 from public.device_log l where l.staff_id = e.staff_id and l.id <> e.id and l.isp = v and l.result <> 'blocked' and l.at > now() - interval '60 days')
  where e.id = p_event and e.staff_id = auth.uid() and e.isp is null and e.at > now() - interval '15 minutes';
end $$;

create or replace function public.device_pass_request(p_reason text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.staff; r text := left(btrim(coalesce(p_reason, '')), 300); pid bigint; a record;
begin
  select * into s from public.staff where id = auth.uid() and active;
  if s.id is null then raise exception 'Please sign in again.'; end if;
  if length(r) < 5 then raise exception 'Please say what happened.'; end if;
  if (public.device_active_pass(s.id)).id is not null then return jsonb_build_object('ok', true, 'already', true); end if;
  perform pg_advisory_xact_lock(hashtext('device_pass:' || s.id));
  update public.device_pass set reason = r where staff_id = s.id and status = 'pending' and created_at > now() - interval '12 hours' returning id into pid;
  if pid is null then
    if (select count(*) from public.device_pass where staff_id = s.id and created_at > now() - interval '12 hours') >= 5 then
      raise exception 'You have asked several times already. Please message Sir Rendy on Slack.'; end if;
    insert into public.device_pass (staff_id, status, reason) values (s.id, 'pending', r) returning id into pid;
    for a in select id from public.staff where role = 'admin' and active loop
      perform public.device_notify(a.id, 'Phone pass request: ' || s.full_name, r);
    end loop;
  end if;
  return jsonb_build_object('ok', true, 'id', pid);
end $$;

-- ---------- admin ----------
create or replace function public.device_admin(p_days int default 1, p_staff uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.device_need_admin();
  return jsonb_build_object(
    'on', (select block_phones from public.device_settings where id = 1),
    'log', (select coalesce(jsonb_agg(to_jsonb(x) order by x.at desc), '[]') from (
        select l.id, l.staff_id, l.at, l.action, l.result, l.kind, l.posing, l.label, l.ip, l.isp, l.new_device, l.new_network, p.reason as pass_reason
        from public.device_log l left join public.device_pass p on p.id = l.pass_id
        where l.at > now() - make_interval(days => least(greatest(p_days, 1), 180)) and (p_staff is null or l.staff_id = p_staff)
        order by l.at desc limit 400) x),
    'passes', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]') from (
        select id, staff_id, status, reason, created_at, expires_at from public.device_pass
        where (status = 'pending' and created_at > now() - interval '12 hours') or (status = 'approved' and expires_at > now())) x));
end $$;

create or replace function public.device_admin_switch(p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.device_need_admin();
  update public.device_settings set block_phones = coalesce(p_on, false), updated_at = now(), updated_by = auth.uid() where id = 1;
end $$;

create or replace function public.device_pass_decide(p_id bigint, p_allow boolean, p_until timestamptz default null) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.device_pass;
begin
  perform public.device_need_admin();
  if p_allow and (p_until is null or p_until <= now() or p_until > now() + interval '24 hours') then raise exception 'A pass must end within 24 hours.'; end if;
  update public.device_pass set status = case when p_allow then 'approved' else 'declined' end, decided_at = now(), decided_by = auth.uid(),
    expires_at = case when p_allow then p_until end where id = p_id and status = 'pending' returning * into r;
  if r.id is null then raise exception 'That request was already answered.'; end if;
  perform public.device_notify(r.staff_id, case when p_allow then 'Phone pass approved' else 'Phone pass declined' end,
    case when p_allow then 'You can use the time tracker on your phone until ' || to_char(p_until at time zone 'Asia/Manila', 'FMHH12:MI AM') || ' PHT.'
         else 'Please use your work computer, or message Sir Rendy.' end);
end $$;

create or replace function public.device_pass_give(p_staff uuid, p_until timestamptz, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare r text := left(btrim(coalesce(p_reason, '')), 300); pid bigint;
begin
  perform public.device_need_admin();
  if length(r) < 3 then raise exception 'Please type a reason.'; end if;
  if not exists (select 1 from public.staff where id = p_staff and active and role <> 'admin') then raise exception 'Choose a staff member.'; end if;
  select id into pid from public.device_pass where staff_id = p_staff and status = 'pending' and created_at > now() - interval '12 hours' order by created_at desc limit 1;
  if pid is null then insert into public.device_pass (staff_id, status, reason) values (p_staff, 'pending', 'Given by admin: ' || r) returning id into pid; end if;
  perform public.device_pass_decide(pid, true, p_until);
end $$;

create or replace function public.device_pass_end(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.device_need_admin();
  update public.device_pass set status = 'ended', expires_at = now() where id = p_id and status = 'approved';
end $$;

-- ---------- who may call what ----------
revoke execute on function public.device_header(text), public.device_session_id(), public.device_classify(text, jsonb), public.device_active_pass(uuid),
  public.device_need_admin(), public.device_notify(uuid, text, text), public.device_guard(), public.device_check(text, jsonb), public.device_isp(bigint, text),
  public.device_pass_request(text), public.device_admin(int, uuid), public.device_admin_switch(boolean), public.device_pass_decide(bigint, boolean, timestamptz),
  public.device_pass_give(uuid, timestamptz, text), public.device_pass_end(bigint) from public, anon, authenticated;
grant execute on function public.device_check(text, jsonb), public.device_isp(bigint, text), public.device_pass_request(text), public.device_admin(int, uuid),
  public.device_admin_switch(boolean), public.device_pass_decide(bigint, boolean, timestamptz), public.device_pass_give(uuid, timestamptz, text),
  public.device_pass_end(bigint) to authenticated;

notify pgrst, 'reload schema';
select 'Phone block installed. The switch is ' || case when block_phones then 'ON' else 'OFF' end as result from public.device_settings;
