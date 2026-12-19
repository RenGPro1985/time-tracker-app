// ============================================================
// SMB VS PORTAL — PM Evaluation (2026-12-20, Rendy)
// Staff rate Sir Rendy as their PM, the portal tools he built and the games he runs.
// One response per staff per round (editable until the round closes, 11:59 PM PHT).
// Admin results are ANONYMOUS: the results endpoint returns answers without staff ids,
// shuffled, and only once min_responses (≥3) people have answered. Client counts hide
// any group smaller than min_responses. Tables: pm_eval_rounds, pm_eval_responses
// (supabase/pmeval.sql). Slack reminders go to the general channel and never name anyone.
// ============================================================

export function registerPmEval(ctx) {
  const { app, admin, requireAdmin, requireActiveUser, sendSlackOnce, PORTAL_URL, SLACK_GENERAL_WEBHOOK_URL } = ctx;
  const bad = m => Object.assign(new Error(m), { status: 400 });
  const fail = (res, e) => { console.error('pmeval:', e); res.status(e.status || 500).json({ error: e.message || 'PM Evaluation request failed.' }); };
  const phDay = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  const phHour = (d = new Date()) => Number(d.toLocaleString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', hour12: false })) % 24;
  const nowIso = () => new Date().toISOString();
  const NO_WORK = ['12-25', '01-01']; // Christmas + New Year's Day are non-working for the team

  async function currentRound() {
    const { data, error } = await admin.from('pm_eval_rounds').select('*').order('created_at', { ascending: false }).limit(1);
    if (error) throw error;
    return data?.[0] || null;
  }
  const acceptsAnswers = r => !!r && r.is_open && phDay() >= r.opens_on && phDay() <= r.closes_on;
  const roundView = r => r && ({ id: r.id, title: r.title, opens_on: r.opens_on, closes_on: r.closes_on, is_open: r.is_open,
    accepting: acceptsAnswers(r), min_responses: r.min_responses, slack_reminders: r.slack_reminders, hidden_items: r.hidden_items || [] });

  // ---------- answer cleaning: only known shapes, bounded sizes ----------
  const ID = /^[a-z]{1,2}\d{1,2}$/;            // a1, t3, g12 …
  const str = (v, n) => String(v ?? '').trim().slice(0, n);
  const int = (v, lo, hi) => { const n = Number(v); return Number.isInteger(n) && n >= lo && n <= hi ? n : undefined; };
  function idMap(obj, fn) {
    const out = {};
    if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj).slice(0, 80)) { if (!ID.test(k)) continue; const x = fn(v); if (x !== undefined && x !== '') out[k] = x; }
    return out;
  }
  function clean(a) {
    a = a || {};
    const comments = {};
    if (a.c && typeof a.c === 'object') for (const [k, v] of Object.entries(a.c)) { if (/^p[a-z]$/.test(k) && str(v, 3000)) comments[k] = str(v, 3000); }
    return {
      v: 1,
      ten: str(a.ten, 40),
      r: idMap(a.r, v => int(v, 0, 5)),
      needs: (Array.isArray(a.needs) ? a.needs : []).slice(0, 3).map(x => str(x, 60)).filter(Boolean),
      ch: str(a.ch, 60), one: str(a.one, 60),
      tf: idMap(a.tf, v => str(v, 30)), tr: idMap(a.tr, v => int(v, 1, 5)),
      ti: idMap(a.ti, v => Array.isArray(v) ? v.slice(0, 8).map(x => str(x, 40)).filter(Boolean) : undefined),
      gf: idMap(a.gf, v => str(v, 30)), gfun: idMap(a.gfun, v => int(v, 1, 5)), gfit: idMap(a.gfit, v => int(v, 1, 5)),
      gv: idMap(a.gv, v => ['Keep', 'Tweak', 'Drop'].includes(v) ? v : undefined),
      c: comments,
      sup: int(a.sup, 0, 10) ?? null,
    };
  }

  // ---------- staff ----------
  app.get('/api/pmeval/mine', async (req, res) => {
    try {
      const caller = await requireActiveUser(req, res); if (!caller) return;
      const r = await currentRound();
      if (!r) return res.json({ ok: true, round: null });
      const { data: mine } = await admin.from('pm_eval_responses').select('answers, submitted_at, updated_at').eq('round_id', r.id).eq('staff_id', caller.user.id).maybeSingle();
      res.json({ ok: true, round: roundView(r), mine: mine ? { answers: mine.answers, submitted_at: mine.submitted_at, updated_at: mine.updated_at } : null,
        can_answer: caller.row.role !== 'admin' && acceptsAnswers(r) });
    } catch (e) { fail(res, e); }
  });

  app.post('/api/pmeval/submit', async (req, res) => {
    try {
      const caller = await requireActiveUser(req, res); if (!caller) return;
      if (caller.row.role === 'admin') throw bad('Admins preview the form only — your own answers would not count.');
      const r = await currentRound();
      if (!acceptsAnswers(r)) throw bad('The PM Evaluation is closed.');
      const answers = clean(req.body?.answers);
      if (Object.keys(answers.r).length < 5) throw bad('Please rate a few more items first.');
      const { data: ex } = await admin.from('pm_eval_responses').select('submitted_at').eq('round_id', r.id).eq('staff_id', caller.user.id).maybeSingle();
      const row = { round_id: r.id, staff_id: caller.user.id, answers, updated_at: nowIso(), submitted_at: ex?.submitted_at || nowIso() };
      const { error } = await admin.from('pm_eval_responses').upsert(row, { onConflict: 'round_id,staff_id' });
      if (error) throw error;
      res.json({ ok: true, updated: !!ex });
    } catch (e) { fail(res, e); }
  });

  // ---------- admin ----------
  async function eligibleStaff() {
    const { data, error } = await admin.from('staff').select('id, client_id, role, active').eq('active', true);
    if (error) throw error;
    return (data || []).filter(s => s.role !== 'admin' && s.client_id);
  }

  app.get('/api/pmeval/results', async (req, res) => {
    try {
      if (!(await requireAdmin(req, res))) return;
      const r = await currentRound();
      if (!r) return res.json({ ok: true, round: null });
      const [{ data: resp, error }, staff, { data: clients }] = await Promise.all([
        admin.from('pm_eval_responses').select('staff_id, answers').eq('round_id', r.id),
        eligibleStaff(),
        admin.from('clients').select('id, name'),
      ]);
      if (error) throw error;
      const rows = resp || [];
      const min = r.min_responses || 3;
      // per-client counts (counts only; small groups merged, then hidden if still small)
      const cname = Object.fromEntries((clients || []).map(c => [c.id, c.name]));
      const sclient = Object.fromEntries(staff.map(s => [s.id, s.client_id]));
      const done = new Set(rows.map(x => x.staff_id));
      const g = {};
      for (const s of staff) { const k = cname[s.client_id] || 'Other'; (g[k] ||= { total: 0, submitted: 0 }).total++; if (done.has(s.id)) g[k].submitted++; }
      const pods = [], small = { name: 'Other clients (small groups)', total: 0, submitted: 0 };
      for (const [name, v] of Object.entries(g).sort((a, b) => b[1].total - a[1].total)) {
        if (v.total >= min) pods.push({ name, ...v }); else { small.total += v.total; small.submitted += v.submitted; }
      }
      if (small.total >= min) pods.push(small);
      // anonymous answers: no staff ids, shuffled
      const answers = rows.length >= min ? rows.map(x => x.answers).sort(() => Math.random() - 0.5) : [];
      const submitted = rows.filter(x => sclient[x.staff_id]).length;
      res.json({ ok: true, round: roundView(r), n: rows.length, eligible: staff.length, submitted, pods, answers });
    } catch (e) { fail(res, e); }
  });

  app.post('/api/pmeval/settings', async (req, res) => {
    try {
      if (!(await requireAdmin(req, res))) return;
      const r = await currentRound(); if (!r) throw bad('No evaluation round yet.');
      const b = req.body || {}, upd = {};
      if ('is_open' in b) upd.is_open = !!b.is_open;
      if ('slack_reminders' in b) upd.slack_reminders = !!b.slack_reminders;
      if ('closes_on' in b) { if (!/^\d{4}-\d{2}-\d{2}$/.test(b.closes_on || '') || b.closes_on < r.opens_on) throw bad('Pick a closing date on or after the opening date.'); upd.closes_on = b.closes_on; }
      if ('min_responses' in b) { const n = int(b.min_responses, 3, 50); if (n === undefined) throw bad('Minimum must be 3 or more.'); upd.min_responses = n; }
      if ('hidden_items' in b) upd.hidden_items = (Array.isArray(b.hidden_items) ? b.hidden_items : []).filter(x => ID.test(x)).slice(0, 40);
      const { error } = await admin.from('pm_eval_rounds').update(upd).eq('id', r.id); if (error) throw error;
      res.json({ ok: true, round: roundView({ ...r, ...upd }) });
    } catch (e) { fail(res, e); }
  });

  app.post('/api/pmeval/round', async (req, res) => {
    try {
      const a = await requireAdmin(req, res); if (!a) return;
      const b = req.body || {};
      const title = str(b.title, 80), opens_on = b.opens_on, closes_on = b.closes_on;
      if (!title) throw bad('Give the round a name.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(opens_on || '') || !/^\d{4}-\d{2}-\d{2}$/.test(closes_on || '') || closes_on < opens_on) throw bad('Check the dates.');
      const prev = await currentRound();
      if (prev?.is_open) await admin.from('pm_eval_rounds').update({ is_open: false }).eq('id', prev.id);
      const { data, error } = await admin.from('pm_eval_rounds').insert({ title, opens_on, closes_on, created_by: a.id,
        min_responses: prev?.min_responses || 3, slack_reminders: prev?.slack_reminders ?? true, hidden_items: prev?.hidden_items || [] }).select().single();
      if (error) throw error;
      res.json({ ok: true, round: roundView(data) });
    } catch (e) { fail(res, e); }
  });

  // ---------- Slack reminders (general channel, never names anyone) ----------
  function reminderPayload(r, lastDay) {
    const close = new Date(r.closes_on + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' });
    const lock = new Date(new Date(r.closes_on + 'T00:00:00Z').getTime() + 86400000).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric' });
    const text = lastDay
      ? `📋 *Last call: Rate me as your PM* — submit by tomorrow, ${close}, 11:59 PM PHT. It locks on ${lock} and can't be changed after that. About 10 minutes, and your name is never shown with your answers.`
      : `📋 *Rate me as your PM* is now open in the SMB Portal. Tell me honestly how I'm doing, plus the portal and the games, so I can support you better in 2027. 🔒 Submit by *${close}, 11:59 PM PHT*. It locks on ${lock}. About 10 minutes, and your name is never shown with your answers.`;
    return { text, blocks: [{ type: 'section', text: { type: 'mrkdwn', text } }, { type: 'context', elements: [{ type: 'mrkdwn', text: `<${PORTAL_URL}|Open the SMB Portal> → 📋 PM Evaluation` }] }] };
  }
  app.post('/api/pmeval/remind', async (req, res) => {
    try {
      const a = await requireAdmin(req, res); if (!a) return;
      const r = await currentRound();
      if (!acceptsAnswers(r)) throw bad('The evaluation is closed.');
      const bucket = Math.floor(Date.now() / (10 * 60000)); // one manual reminder per 10 minutes
      const out = await sendSlackOnce({ eventKey: `pmeval:manual:${r.id}:${bucket}`, destination: 'SMB general', eventType: 'activity', entityId: r.id,
        webhook: SLACK_GENERAL_WEBHOOK_URL, payload: reminderPayload(r, r.closes_on === addDays(phDay(), 1)) });
      res.json({ ok: true, sent: !!out.sent });
    } catch (e) { fail(res, e); }
  });

  function addDays(day, n) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  const workday = day => { const w = new Date(day + 'T00:00:00Z').getUTCDay(); return w !== 0 && w !== 6 && !NO_WORK.includes(day.slice(5)); };
  const shift = (day, dir, lo, hi) => { let d = day; for (let i = 0; i < 10 && !workday(d); i++) d = addDays(d, dir); return d >= lo && d <= hi ? d : null; };
  function reminderDays(r) {
    const lo = r.opens_on, hi = r.closes_on;
    const span = Math.round((new Date(hi) - new Date(lo)) / 86400000);
    const days = [shift(lo, 1, lo, hi), shift(addDays(lo, Math.floor(span / 2)), 1, lo, hi), shift(addDays(hi, -1), -1, lo, hi)];
    return [...new Set(days.filter(Boolean))];
  }
  async function sweep() {
    try {
      if (!SLACK_GENERAL_WEBHOOK_URL) return;
      const r = await currentRound();
      if (!r || !r.slack_reminders || !acceptsAnswers(r)) return;
      const today = phDay();
      if (phHour() < 21) return; // post at shift open (9 PM PHT onward)
      const days = reminderDays(r);
      if (!days.includes(today)) return;
      await sendSlackOnce({ eventKey: `pmeval:auto:${r.id}:${today}`, destination: 'SMB general', eventType: 'activity', entityId: r.id,
        webhook: SLACK_GENERAL_WEBHOOK_URL, payload: reminderPayload(r, today === days[days.length - 1] && days.length > 1) });
    } catch (e) { console.error('pmeval reminder sweep:', e.message || e); }
  }
  return { sweep, _reminderDays: reminderDays, _clean: clean };
}
