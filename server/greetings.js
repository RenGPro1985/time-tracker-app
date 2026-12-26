// ============================================================
// SMB VS PORTAL — Facebook greeting reels feed (2026-12-26)
//
// The Sir Dee reel maker (GitHub Action in the sirdee-content repo) asks this route each
// evening who has a birthday / work anniversary the next day, renders the reel, and queues it
// for the 12MN Make run. Only what the public reel shows leaves the server: first name,
// occasion, years of service and the staff member's own Slack profile photo.
//
// No shared password: the caller proves who it is with GitHub's signed OIDC token, and only the
// workflow on the main branch of that one repo is accepted.
//   Optional Render env: GREETINGS_SKIP = comma-separated staff emails or full names to leave out.
// ============================================================
import { createPublicKey, verify as cryptoVerify } from 'node:crypto';
import { occursOn, occasionsFor, addDaysIso, yearsSince } from './celebrations.js';

const ISSUER = 'https://token.actions.githubusercontent.com';
const AUDIENCE = 'smb-portal-greetings';
const REPO = 'rengpro1985/sirdee-content';
const WORKFLOW = `${REPO}/.github/workflows/greetings.yml@refs/heads/main`;
const MAX_AHEAD_DAYS = 1;

const phToday = (now = new Date()) => new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 10);
const b64json = s => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));

// Pure: checks signature + claims. Throws when anything is off.
export function checkToken(token, keys, nowSec = Math.floor(Date.now() / 1000)) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('bad token');
  const head = b64json(parts[0]), c = b64json(parts[1]);
  if (head.alg !== 'RS256') throw new Error('bad alg');
  const jwk = (keys || []).find(k => k.kid === head.kid && k.kty === 'RSA');
  if (!jwk) throw new Error('unknown key');
  const ok = cryptoVerify('RSA-SHA256', Buffer.from(parts[0] + '.' + parts[1]), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(parts[2], 'base64url'));
  if (!ok) throw new Error('bad signature');
  if (c.iss !== ISSUER || c.aud !== AUDIENCE) throw new Error('wrong issuer or audience');
  if (!(c.exp > nowSec - 30) || !((c.nbf || 0) <= nowSec + 60)) throw new Error('expired');
  if (String(c.repository).toLowerCase() !== REPO || c.ref !== 'refs/heads/main') throw new Error('wrong repo');
  if (String(c.workflow_ref).toLowerCase() !== WORKFLOW.toLowerCase()) throw new Error('wrong workflow');
  if (!['schedule', 'workflow_dispatch'].includes(c.event_name)) throw new Error('wrong event');
  return c;
}

// Last Friday of the month `iso` falls in
export function lastFriday(iso) {
  const [y, m] = iso.split('-').map(Number), d = new Date(Date.UTC(y, m, 0));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 2) % 7));
  return d.toISOString().slice(0, 10);
}
// Pure: everyone celebrating in the month of `iso`, in date order (no dates are returned to the caller)
export function monthCelebrants(staff, iso) {
  const year = Number(iso.slice(0, 4)), month = iso.slice(0, 7), out = [];
  for (const s of staff) {
    if (s.birth_date) { const d = occursOn(s.birth_date, year); if (d.startsWith(month)) out.push({ s, kind: 'birthday', d }); }
    if (s.hire_date) { const d = occursOn(s.hire_date, year); if (d.startsWith(month) && s.hire_date < d) { const years = yearsSince(s.hire_date, d); if (years >= 1) out.push({ s, kind: 'workiversary', years, d }); } }
  }
  return out.sort((a, b) => a.d.localeCompare(b.d) || a.s.full_name.localeCompare(b.s.full_name));
}

export function registerGreetings({ app, admin, slackApi, rateLimit }) {
  let keys = null, keysAt = 0;
  async function jwks(force) {
    if (!keys || force || Date.now() - keysAt > 6 * 3600000) {
      const r = await fetch(ISSUER + '/.well-known/jwks');
      if (!r.ok) throw new Error('jwks ' + r.status);
      keys = (await r.json()).keys; keysAt = Date.now();
    }
    return keys;
  }
  async function authorized(req) {
    const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
    if (!token) return false;
    try { checkToken(token, await jwks()); return true; }
    catch (e) {
      if (e.message !== 'unknown key') return false;
      try { checkToken(token, await jwks(Date.now() - keysAt > 60000)); return true; } catch { return false; }
    }
  }

  const cap = w => w ? w[0].toUpperCase() + w.slice(1) : w;
  async function person(s) {
    let name = cap(String(s.full_name || '').trim().split(/\s+/)[0]), photo = null;
    if (s.email) {
      try {
        const j = await slackApi('users.lookupByEmail', { email: s.email.trim().toLowerCase() });
        const p = j.user && !j.user.deleted ? j.user.profile || {} : {};
        const first = String(p.real_name || '').trim().split(/\s+/)[0];
        if (/^[\p{L}'’-]{2,20}$/u.test(first)) name = cap(first);
        // image_original only exists when the person uploaded a photo (Slack's grey default has none)
        if (p.image_original || p.is_custom_image) photo = p.image_1024 || p.image_512 || p.image_original || null;
      } catch (e) { if (e.slack !== 'users_not_found') console.error('Greetings photo lookup:', e.slack || e.message); }
    }
    return { name, photo };
  }

  app.get('/api/greetings/feed', rateLimit, async (req, res) => {
    try {
      if (!(await authorized(req))) return res.status(401).json({ error: 'Not allowed.' });
      const today = phToday(), date = String(req.query.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > addDaysIso(today, MAX_AHEAD_DAYS)) return res.status(400).json({ error: 'Date must be today or tomorrow (PHT).' });
      const skip = new Set(String(process.env.GREETINGS_SKIP || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean));
      const { data, error } = await admin.from('staff')
        .select('id, full_name, email, birth_date, hire_date, termination_date').eq('active', true).or('role.is.null,role.neq.admin');
      if (error) throw error;
      const staff = (data || []).filter(s => !(s.termination_date && s.termination_date < date)
        && !skip.has(String(s.email || '').toLowerCase()) && !skip.has(String(s.full_name || '').trim().toLowerCase()));
      const occasions = [];
      for (const s of staff) for (const o of occasionsFor(s, date)) occasions.push({ kind: o.kind, years: o.years || null, ...(await person(s)) });
      let monthly = null;
      if (date === lastFriday(date) || req.query.monthly === '1') { // monthly=1: asked for by hand (e.g. December 2026)
        monthly = [];
        for (const x of monthCelebrants(staff, date)) monthly.push({ kind: x.kind, years: x.years || null, ...(await person(x.s)) });
      }
      res.set('Cache-Control', 'no-store').json({ ok: true, date, occasions, monthly });
    } catch (e) { console.error('Greetings feed:', e.message); res.status(500).json({ error: 'Greetings feed failed.' }); }
  });
}
