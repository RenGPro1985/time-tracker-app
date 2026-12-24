// ============================================================
// SMB VS PORTAL — Bayani Shield training (2026-12-25, Rendy)
// Lessons, quizzes and signatures go straight from the page to Supabase (supabase/training.sql).
// Render only does two things: private Slack DM reminders when an admin asks for them, and one
// CSV copy of the records to the SMB Drive each month. No new timers that keep Render awake:
// the monthly check runs every 6 hours only while the server is already up.
// ============================================================

const COLS = ['Name', 'Client', 'Course', 'Status', 'Due', 'Lessons done', 'Quiz tries', 'Best score', 'Questions', 'Passed on', 'Signed on'];
const LABEL = { done: 'Covered', overdue: 'Overdue', started: 'In progress', todo: 'Not started', soon: 'Not open yet', skip: 'Not needed' };
const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };

export function recordsCsv(r) {
  const out = [COLS.map(cell).join(',')];
  for (const p of [...(r.rows || []), ...(r.past || [])]) for (const m of r.modules || []) {
    const x = p.m?.[m.id]; if (!x) continue;
    out.push([p.name, p.client || '', m.title, LABEL[x.s] || x.s, x.due || '', `${x.l.length} of ${m.lessons}`, x.a, x.sc ?? '', m.n, x.p || '', m.ack ? x.g || '' : 'Not needed'].map(cell).join(','));
  }
  return '\ufeff' + out.join('\r\n');
}

export function registerTraining({ app, admin, requireAdmin, sendDmOnce, dmBlocks, PORTAL_URL, driveBackup }) {
  const phDay = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  const nice = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' });
  async function records() { const { data, error } = await admin.rpc('training_records'); if (error) throw error; return data; }

  // Private DM to each person who has not finished. Never posts names in a channel.
  app.post('/api/training/remind', async (req, res) => {
    try {
      if (!(await requireAdmin(req, res))) return;
      const r = await records();
      if (!r.live) return res.status(400).json({ error: 'Turn the training on before sending reminders.' });
      const mod = (r.modules || []).find(m => m.id === req.body?.module);
      if (!mod) return res.status(400).json({ error: 'Pick a course first.' });
      const only = req.body?.overdue_only !== false;
      const who = r.rows.filter(p => (only ? ['overdue'] : ['overdue', 'started', 'todo']).includes(p.m[mod.id]?.s));
      const { data: people, error } = who.length ? await admin.from('staff').select('id, full_name, email, active').in('id', who.map(p => p.id)) : { data: [] };
      if (error) throw error;
      let sent = 0, already = 0; const missed = [];
      for (const s of (people || []).filter(x => x.active)) {
        const x = who.find(p => p.id === s.id).m[mod.id];
        const line = x.s === 'overdue' ? `It was due ${nice(x.due)}. Please finish it on your next shift.` : `Please finish it by ${nice(x.due)}.`;
        try {
          const o = await sendDmOnce({ eventKey: `training:${mod.id}:${phDay()}:${s.id}`, entityId: s.id, staff: s, text: `Bayani Shield reminder: ${mod.title}`,
            blocks: dmBlocks([`🛡️ *Bayani Shield: ${mod.title}*`, line, 'Switch your timer to Meeting/Coaching while you do it.'], `<${PORTAL_URL}|Open the SMB Portal> → Bayani Shield`) });
          if (o?.sent) sent++; else if (o?.noSlack) missed.push(s.full_name); else already++;
        } catch (e) { console.error('training reminder:', e.message || e); missed.push(s.full_name); }
      }
      res.json({ ok: true, people: who.length, sent, already, missed });
    } catch (e) { console.error('training:', e); res.status(500).json({ error: e.message || 'Reminder failed.' }); }
  });

  // One CSV a month in the SMB Drive, as the backup copy of the records.
  async function monthlyCopy() {
    try {
      if (!driveBackup?.enabled?.()) return;
      const month = phDay().slice(0, 7);
      const { data: st, error } = await admin.from('training_settings').select('live, last_backup').eq('id', 1).maybeSingle();
      if (error || !st?.live || st.last_backup === month) return; // table missing = training not set up yet
      await driveBackup.saveBuffer({ key: `training/${month}`, name: `${phDay()} Bayani Shield training records.csv`, folder: 'Training records', mimeType: 'text/csv', buf: Buffer.from(recordsCsv(await records()), 'utf8') });
      await admin.from('training_settings').update({ last_backup: month }).eq('id', 1);
    } catch (e) { console.error('training monthly copy:', e.message || e); }
  }
  setTimeout(monthlyCopy, 90 * 1000);
  setInterval(monthlyCopy, 6 * 60 * 60 * 1000);
  return { monthlyCopy };
}
