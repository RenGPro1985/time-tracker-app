// ============================================================
// SMB VS PORTAL — Automatic client holidays (2026-12-10, Rendy)
// Client-closed days are tagged for every staff member on that client automatically,
// so nobody has to file a PCH / UCH request:
//   paid   → an approved "Paid Client Holiday" (pch)   = regular day rate, no clock-in needed
//   unpaid → an approved "Unpaid Client Holiday" (uch) = not an absence, not deducted from YEB
// Each auto tag is a normal approved request + leave_days row (reason starts with AUTO_PREFIX),
// so Timesheets, the Contractor Ledger, YTD Attendance/YEB and My Calendar all read it the
// same way as a hand-filed request. One "Client holiday" calendar event per date is also
// added for that client (shows on My Calendar + the SMB Google Calendar).
// Rules:
//   • A holiday covers the shift that STARTS the night of that date (PHT), same as PH holidays.
//   • Clocked in on that shift → the auto tag is removed (they're paid their worked hours).
//   • Staff who already filed PTO/PCH/UCH/PA/SL for that day keep theirs — no auto tag.
//   • To cancel one auto tag for someone, REJECT it in Requests (don't delete — a deleted
//     one is re-created on the next run; a rejected one is left alone).
//   • Moved off the client / deactivated → their FUTURE auto tags are removed.
// To add next year's list (or another client), add it to CLIENT_HOLIDAYS below.
// ============================================================

export const AUTO_PREFIX = 'Auto · client holiday';
const CAL_NOTE = 'auto-client-holiday:'; // calendar_events.notes marker → one event per client+date

const BELTLINE_SC = [
  { date: '2026-12-24', name: "Christmas Eve",               paid: false },
  { date: '2026-12-25', name: 'Christmas Day',               paid: false },
  { date: '2026-12-31', name: "New Year's Eve",              paid: false },
  { date: '2027-01-01', name: "New Year's Day",              paid: false },
  { date: '2027-03-29', name: 'Floating Day Off',            paid: false },
  { date: '2027-05-31', name: 'Memorial Day',                paid: false },
  { date: '2027-07-05', name: 'Independence Day (Observed)', paid: false },
  { date: '2027-09-06', name: 'Labor Day',                   paid: false },
  { date: '2027-11-25', name: 'Thanksgiving Day',            paid: false },
  { date: '2027-12-24', name: "Christmas Eve",               paid: false },
  { date: '2027-12-31', name: "New Year's Eve",              paid: false },
];

// keyed by client name (matched case-insensitively)
export const CLIENT_HOLIDAYS = {
  'G Squared Funding': [
    { date: '2027-01-01', name: "New Year's Day",            paid: true  },
    { date: '2027-01-18', name: 'MLK Birthday',              paid: false },
    { date: '2027-02-15', name: "Presidents' Day",           paid: false },
    { date: '2027-05-31', name: 'Memorial Day',              paid: true  },
    { date: '2027-06-18', name: 'Juneteenth',                paid: false },
    { date: '2027-07-05', name: 'Independence Day',          paid: true  },
    { date: '2027-09-06', name: 'Labor Day',                 paid: true  },
    { date: '2027-10-11', name: 'Columbus Day',              paid: false },
    { date: '2027-11-11', name: 'Veterans Day',              paid: false },
    { date: '2027-11-25', name: 'Thanksgiving Day',          paid: true  },
    { date: '2027-11-26', name: 'Friday After Thanksgiving', paid: false },
    { date: '2027-12-24', name: 'Christmas Day',             paid: true  },
  ],
  // 2026 lists: only the days the office is CLOSED are tagged (open days = normal work).
  // Rest of Dec 2026 only — earlier dates are already settled in payroll.
  // Dec 26, 2026 (H2H closed, unpaid) is a Saturday — no shift, so not listed.
  // 2027 = same holidays as their 2026 lists, dates moved to 2027 [Rendy, 2026-12-10].
  // Dec 25–26, 2027 fall on Sat/Sun (no shift). Bug Busters: Christmas observed Fri Dec 24
  // (US federal rule, as their 2026 list does for Independence Day).
  'H2H': [
    { date: '2026-12-24', name: "Christmas Eve",              paid: true  },
    { date: '2026-12-25', name: 'Christmas Day',              paid: true  },
    { date: '2027-01-01', name: "New Year's Day",            paid: true  },
    { date: '2027-05-31', name: 'Memorial Day',              paid: true  },
    { date: '2027-07-05', name: 'Independence Day (Observed)', paid: true },
    { date: '2027-09-06', name: 'Labor Day',                 paid: true  },
    { date: '2027-11-25', name: 'Thanksgiving Day',          paid: true  },
    { date: '2027-11-26', name: 'Friday After Thanksgiving', paid: true  },
    { date: '2027-12-24', name: "Christmas Eve",              paid: true  },
  ],
  // Beltline + SMB SC: nothing is paid — every CLOSED day is UCH (not an absence) [Rendy, 2026-12-10].
  // 2027 = same holidays as their 2026 list. Floating Day Off = Easter Monday (Apr 6, 2026 → Mar 29, 2027).
  // Labor Day uses the real US date (their 2026 sheet shows 09/01/26). Christmas Day 2027 is a Saturday (no shift).
  'Beltline': BELTLINE_SC,
  'SMB SC': BELTLINE_SC,
  'BugBusters': [
    { date: '2026-12-25', name: 'Christmas Day',              paid: true  },
    { date: '2027-01-01', name: "New Year's Day",            paid: true  },
    { date: '2027-05-31', name: 'Memorial Day',              paid: true  },
    { date: '2027-07-05', name: 'Independence Day (Observed)', paid: true },
    { date: '2027-09-06', name: 'Labor Day',                 paid: true  },
    { date: '2027-11-25', name: 'Thanksgiving Day',          paid: true  },
    { date: '2027-12-24', name: 'Christmas Day (Observed)',  paid: true  },
  ],
};

const phToday = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
// shift-day of a login: a shift that starts in the PH evening (or a little after midnight) belongs to the evening's date
export const shiftDayOf = loginAt => new Date(new Date(loginAt).getTime() + 8 * 3600000 - 12 * 3600000).toISOString().slice(0, 10);
export const reasonFor = (clientName, h) => `${AUTO_PREFIX}: ${clientName} closed — ${h.name} (${h.paid ? 'paid' : 'unpaid'})`;
const LOOKBACK_DAYS = 14; // auto tags this recent can still be removed if the person clocked in

// Pure planner (unit-tested): what to add and what to remove.
//   staff:    [{id, client_id, active, hire_date, role}]
//   clients:  [{id, name}]
//   requests: existing pch/uch/pto/planned_absence/sick_leave requests overlapping the window [{id, staff_id, type, status, start_date, end_date, reason}]
//   leaves:   leave_days in the window [{staff_id, date, request_id}]
//   worked:   Set of `${staff_id}|${shiftDay}`
export function planClientHolidays({ staff, clients, requests, leaves, worked, today, schedule = CLIENT_HOLIDAYS }) {
  const add = [], remove = [];
  const from = addDays(today, -LOOKBACK_DAYS);
  const autoReqs = requests.filter(r => String(r.reason || '').startsWith(AUTO_PREFIX));
  const autoIds = new Set(autoReqs.map(r => r.id));
  const covered = (sid, d) => requests.some(r => !autoIds.has(r.id) && r.staff_id === sid && ['pending', 'approved', 'paid'].includes(r.status)
      && r.start_date <= d && r.end_date >= d)
    || leaves.some(l => l.staff_id === sid && l.date === d && !autoIds.has(l.request_id));
  const want = new Set();
  for (const [cname, list] of Object.entries(schedule)) {
    const client = clients.find(c => String(c.name || '').trim().toLowerCase() === cname.toLowerCase());
    if (!client) continue;
    const people = staff.filter(s => s.active && s.role !== 'admin' && String(s.client_id) === String(client.id));
    for (const h of list) {
      if (h.date < from) continue;
      for (const s of people) {
        if (s.hire_date && s.hire_date > h.date) continue;
        if (worked.has(`${s.id}|${h.date}`)) continue;
        if (covered(s.id, h.date)) continue;
        const key = `${s.id}|${h.date}`, type = h.paid ? 'pch' : 'uch', reason = reasonFor(client.name, h);
        const prev = autoReqs.find(r => r.staff_id === s.id && r.start_date === h.date);
        // already there (any status — rejected = admin cancelled it). A FUTURE tag for a different
        // client / paid-unpaid (staff moved clients, list edited) is replaced; past ones stay as paid out.
        if (prev && (prev.status === 'rejected' || (prev.type === type && prev.reason === reason) || h.date <= today)) { want.add(key); continue; }
        if (!prev) want.add(key);
        add.push({ staff_id: s.id, date: h.date, type, reason });
      }
    }
  }
  // A staff member's own APPROVED leave (e.g. PTO on a Beltline UCH day, to get paid) wins over the auto tag.
  // If the auto tag was there first, the leave day for their request may have been blocked
  // (leave_days is unique per staff+date) — so re-create it once the auto tag is removed.
  const restore = [];
  const leaveFor = (sid, d) => leaves.find(l => l.staff_id === sid && l.date === d);
  for (const r of autoReqs) {
    if (r.status === 'rejected') continue;
    const mine = requests.find(m => !autoIds.has(m.id) && m.staff_id === r.staff_id && ['approved', 'paid'].includes(m.status)
      && m.start_date <= r.start_date && m.end_date >= r.start_date);
    const l = leaveFor(r.staff_id, r.start_date);
    if (mine && (!l || autoIds.has(l.request_id))) restore.push({ request_id: mine.id, staff_id: r.staff_id, date: r.start_date, type: mine.type });
  }
  for (const r of autoReqs) {
    if (r.status === 'rejected') continue;
    const key = `${r.staff_id}|${r.start_date}`;
    if (want.has(key)) continue;
    // past days stay as they were (payroll may already be closed) — except a recent day they actually worked
    if (r.start_date > today || (r.start_date >= from && worked.has(key))) remove.push(r.id);
  }
  return { add, remove, restore };
}

export function registerClientHolidays(ctx) {
  const { app, admin, requireAdmin } = ctx;
  let running = false, last = null;

  async function syncCalendar(clients, today) {
    for (const [cname, list] of Object.entries(CLIENT_HOLIDAYS)) {
      const client = clients.find(c => String(c.name || '').trim().toLowerCase() === cname.toLowerCase());
      if (!client) continue;
      const future = list.filter(h => h.date >= today);
      if (!future.length) continue;
      const { data: have, error } = await admin.from('calendar_events').select('id, notes').eq('type', 'holiday').like('notes', `${CAL_NOTE}${client.id}:%`);
      if (error) { console.error('Client holiday calendar check failed:', error.message); return; }
      const got = new Set((have || []).map(e => String(e.notes).split(':')[2]));
      const rows = future.filter(h => !got.has(h.date)).map(h => ({
        type: 'holiday', title: `${client.name} closed — ${h.name} (${h.paid ? 'Paid holiday' : 'Unpaid · UCH'})`,
        notes: `${CAL_NOTE}${client.id}:${h.date}`,
        start_at: new Date(`${h.date}T00:00:00+08:00`).toISOString(), end_at: new Date(`${addDays(h.date, 1)}T00:00:00+08:00`).toISOString(),
        all_day: true, attendee_ids: [], client_ids: [client.id], want_meet: false, reminders: [], notify_slack: false, email_invites: false, source: 'portal' }));
      if (rows.length) { const { error: ie } = await admin.from('calendar_events').insert(rows); if (ie) console.error('Client holiday calendar insert failed:', ie.message); }
    }
  }

  async function sync() {
    if (running) return { skipped: 'running' };
    running = true;
    try {
      const today = phToday(), from = addDays(today, -LOOKBACK_DAYS);
      const all = Object.values(CLIENT_HOLIDAYS).flat().map(h => h.date).filter(d => d >= from).sort();
      if (!all.length) return (last = { ok: true, at: new Date().toISOString(), added: 0, removed: 0, note: 'no upcoming client holidays' });
      const to = all[all.length - 1];
      const [{ data: staff, error: se }, { data: clients, error: ce }] = await Promise.all([
        admin.from('staff').select('id, client_id, active, hire_date, role'),
        admin.from('clients').select('id, name')]);
      if (se || ce) throw se || ce;
      const ids = (staff || []).map(s => s.id);
      const [{ data: requests, error: re }, { data: leaves, error: le }, { data: shifts, error: she }] = await Promise.all([
        admin.from('requests').select('id, staff_id, type, status, start_date, end_date, reason')
          .in('type', ['pto', 'pch', 'uch', 'planned_absence', 'sick_leave']).lte('start_date', to).gte('end_date', from).limit(5000),
        admin.from('leave_days').select('staff_id, date, request_id').gte('date', from).lte('date', to).limit(10000),
        // only recent shifts matter (a future holiday can't have been worked yet)
        admin.from('shifts').select('staff_id, login_at').gte('login_at', new Date(`${from}T00:00:00+08:00`).toISOString()).in('staff_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']).limit(5000)]);
      if (re || le || she) throw re || le || she;
      const worked = new Set((shifts || []).map(s => `${s.staff_id}|${shiftDayOf(s.login_at)}`));
      const plan = planClientHolidays({ staff: staff || [], clients: clients || [], requests: requests || [], leaves: leaves || [], worked, today });

      let added = 0, removed = 0;
      const now = new Date().toISOString();
      // removals first: a replaced tag frees its leave_days slot (unique staff_id+date) for the new one
      if (plan.remove.length) {
        await admin.from('leave_days').delete().in('request_id', plan.remove);
        const { error } = await admin.from('requests').delete().in('id', plan.remove);
        if (error) console.error('Client holiday cleanup failed:', error.message); else removed = plan.remove.length;
      }
      for (const x of plan.restore || []) {
        const { error } = await admin.from('leave_days').upsert(x, { onConflict: 'staff_id,date', ignoreDuplicates: true });
        if (error) console.error('Client holiday restore failed:', error.message);
      }
      for (const a of plan.add) {
        const { data: r, error } = await admin.from('requests').insert({ staff_id: a.staff_id, type: a.type, start_date: a.date, end_date: a.date,
          reason: a.reason, status: 'approved', reviewed_at: now }).select('id').single();
        if (error) { console.error('Client holiday request insert failed:', error.message); continue; }
        const { error: le2 } = await admin.from('leave_days').upsert({ request_id: r.id, staff_id: a.staff_id, date: a.date, type: a.type }, { onConflict: 'staff_id,date', ignoreDuplicates: true });
        if (le2) console.error('Client holiday leave day failed:', le2.message);
        added++;
      }
      await syncCalendar(clients || [], today);
      return (last = { ok: true, at: now, added, removed });
    } catch (e) {
      console.error('Client holiday sync failed:', e.message);
      return (last = { ok: false, at: new Date().toISOString(), error: e.message });
    } finally { running = false; }
  }

  // admin: see the list + last run, or run it now
  app.get('/api/client-holidays', async (req, res) => {
    const a = await requireAdmin(req, res); if (!a) return;
    res.json({ ok: true, schedule: CLIENT_HOLIDAYS, last });
  });
  app.post('/api/client-holidays/sync', async (req, res) => {
    const a = await requireAdmin(req, res); if (!a) return;
    res.json(await sync());
  });

  // light: a handful of small queries, a few times a day
  setTimeout(sync, 60 * 1000);
  setInterval(sync, 6 * 3600 * 1000);
  return { sync };
}
