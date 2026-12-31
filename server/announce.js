// One-time staff DMs sent at a set time (2026-12-31, Rendy). Each person gets each message once.
// "presence-2027": tells everyone on the Presence list (Live Status → Presence) before the checks start.
const FROM = Date.parse('2027-01-04T20:00:00+08:00'), UNTIL = FROM + 10 * 3600000; // retries until 6 AM, then stops
const KEY = 'announce:presence-2027:';
export const inWindow = t => t >= FROM && t < UNTIL;
export const presenceText = name => [
  `Hi ${name}! Starting this week, we're adding a *Presence Check* to the SMB Portal for work-from-home shifts. It's part of our protocol for 2027 onwards, so things stay fair between those working at home and on site.`,
  `At random times during your shift, a pop-up will ask if you're at your desk and what you're working on. Please answer within 10 minutes. With your permission, the portal will also note when your computer has had no mouse or keyboard activity for 15 minutes.`,
  `It does not see your screen, typing, apps or websites. Breaks aren't counted, and only admins see the results. Nothing is deducted automatically. If you miss a check because of a call or a brownout, just let me know.`,
  `On your first shift, please use Chrome or Edge, click "Allow" on your Time Tracker, and keep the portal open. Message me directly on Slack if you have any questions or concerns.`,
  `– Sir Rendy`].join('\n\n');

export function registerAnnounce({ app, admin, requireAdmin, sendDmOnce, dmBlocks, slackUserIdFor, PORTAL_URL }) {
  async function people() {
    const { data: list, error } = await admin.from('presence_staff').select('staff_id'); if (error) throw error;
    if (!list?.length) return [];
    const { data, error: e2 } = await admin.from('staff').select('id, full_name, email').in('id', list.map(x => x.staff_id)).eq('active', true); if (e2) throw e2;
    return data || [];
  }
  let busy = false;
  async function sweep() {
    if (busy || !inWindow(Date.now())) return;
    busy = true;
    try {
      for (const s of await people()) {
        try { await sendDmOnce({ eventKey: KEY + s.id, entityId: s.id, staff: s, text: 'Presence Check for work-from-home shifts',
          blocks: dmBlocks([presenceText(String(s.full_name).split(' ')[0])], `Sent by the SMB Portal for Sir Rendy · <${PORTAL_URL}|Open the portal>`) }); }
        catch (e) { console.error('announce', s.id, e.message); }
      }
    } catch (e) { console.error('announce', e.message); } finally { busy = false; }
  }
  // Admin check: who will get it, whether Slack knows them, and what was sent. Sends nothing.
  app.get('/api/announce/status', async (req, res) => {
    try {
      const caller = await requireAdmin(req, res); if (!caller) return;
      const ps = await people(), { data: log } = await admin.from('slack_notification_log').select('event_key, status, last_error, sent_at').in('event_key', ps.map(s => KEY + s.id));
      const out = [];
      for (const s of ps) out.push({ name: s.full_name, on_slack: !!(await slackUserIdFor(s.email)), log: (log || []).find(l => l.event_key === KEY + s.id) || null });
      res.json({ ok: true, sends_at: new Date(FROM).toISOString(), people: out });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });
  setInterval(sweep, 5 * 60 * 1000); setTimeout(sweep, 40000); // only a clock check outside the window
}
