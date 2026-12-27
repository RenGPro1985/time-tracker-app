// ============================================================
// SMB VS PORTAL — phone pass requests (2026-12-27, Rendy)
// The request itself is saved by the database (supabase/device.sql). This route only
// DMs the admins on Slack, so a brownout request is seen without the portal open.
// It reads the reason from the database, never from the browser.
// ============================================================
export function registerDevice({ app, admin, requireActiveUser, sendDmOnce, dmBlocks, safeSlack, PORTAL_URL }) {
  app.post('/api/device/pass-notice', async (req, res) => {
    try {
      const caller = await requireActiveUser(req, res); if (!caller) return;
      const { data: p, error } = await admin.from('device_pass').select('id, reason').eq('staff_id', caller.user.id)
        .eq('status', 'pending').gt('created_at', new Date(Date.now() - 12 * 3600000).toISOString()).order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      if (!p) return res.json({ ok: true, sent: 0 });
      const { data: admins } = await admin.from('staff').select('id, full_name, email').eq('role', 'admin').eq('active', true);
      const lines = [`📱 *Phone pass request* from *${safeSlack(caller.row.full_name, 80)}*`, `Reason: ${safeSlack(p.reason, 300)}`];
      let sent = 0;
      for (const a of admins || []) {
        try { await sendDmOnce({ eventKey: `phone-pass:${p.id}:${a.id}`, entityId: a.id, staff: a, text: lines[0].replace(/\*/g, ''), blocks: dmBlocks(lines, `<${PORTAL_URL}|Open the SMB Portal> → Live Status → Device Log`) }); sent++; }
        catch (e) { console.error('Phone pass DM failed:', e.message); }
      }
      res.json({ ok: true, sent });
    } catch (e) { console.error('Phone pass notice failed:', e); res.status(500).json({ error: 'The Slack notice could not be sent.' }); }
  });
}
