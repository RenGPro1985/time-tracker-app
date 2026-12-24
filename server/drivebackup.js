// ============================================================
// Google Drive backup of portal files (2026-12-06)
// Copies files from Supabase Storage into the SMB Gmail account's Drive through
// a small Apps Script web app (drive-backup-apps-script.gs, run as that account),
// because a service account has no Drive quota of its own.
//
//   Render env:  DRIVE_BACKUP_URL    = the Apps Script /exec URL
//                DRIVE_BACKUP_SECRET = the SECRET set inside that script
//
// What is copied (Drive: My Drive / SMB VS Portal Backup / ...):
//   portal-docs  company-wide docs      -> Company-wide/<category>/
//   portal-docs  personal docs, SOWs    -> Staff/<name>/Documents/
//   portal-docs  signed copies          -> Staff/<name>/Signed/
//   staff-docs   medcerts/receipts/EOD  -> Staff/<name>/<kind>/
// Each file is sent with a unique key (bucket/path); the script skips keys it
// already has, so re-sending is harmless. Supabase is only downloaded for files
// Drive is missing, which keeps egress low.
// ============================================================

const PORTAL_BUCKET = 'portal-docs';
const STAFF_BUCKET = 'staff-docs';
const MAX_BYTES = 30 * 1024 * 1024; // Apps Script request body limit is ~50 MB after base64

export function registerDriveBackup({ app, admin, requireAdmin }) {
  const URL_ = (process.env.DRIVE_BACKUP_URL || '').trim();
  const SECRET = (process.env.DRIVE_BACKUP_SECRET || '').trim();
  const enabled = () => !!(URL_ && SECRET);

  const state = { running: false, startedAt: null, finishedAt: null, total: 0, done: 0, saved: 0, skipped: 0, failed: [], error: null, trigger: null };

  async function gas(body) {
    // Apps Script answers a POST with a 302 to googleusercontent.com; fetch follows it with a GET,
    // which is exactly how the web app hands back the doPost result.
    const r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, secret: SECRET }), redirect: 'follow' });
    const text = await r.text();
    let j; try { j = JSON.parse(text); } catch (_) { throw new Error(`Drive backup script did not answer with JSON (HTTP ${r.status}). Check the /exec URL and that access is "Anyone".`); }
    if (!j.ok) throw new Error(j.error || 'Drive backup script error.');
    return j;
  }

  const clean = s => String(s || '').replace(/[\\/:*?"<>|#%]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Untitled';
  // storage names look like <ts>-<uuid>-<name> or <ts>-<rand6>-<name>; keep just <name>
  const baseName = p => String(p || '').split('/').pop()
    .replace(/^\d{10,}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i, '')
    .replace(/^\d{10,}-[a-z0-9]{4,8}-/i, '');
  const extOf = p => { const m = /\.([a-z0-9]{1,5})$/i.exec(String(p || '')); return m ? '.' + m[1].toLowerCase() : ''; };
  const kindFolder = k => ({ medcert: 'Medcerts', receipt: 'Receipts', eod: 'EOD attachments', correction: 'Correction proof', other: 'Other' }[k] || clean(k || 'Other'));

  async function staffNames() {
    const { data } = await admin.from('staff').select('id, full_name');
    return Object.fromEntries((data || []).map(s => [s.id, clean(s.full_name || s.id)]));
  }

  // Every file that should be in Drive, as { key, bucket, path, name, folder, mimeType }.
  async function candidates() {
    const names = await staffNames();
    const out = [];
    const { data: docs, error: dErr } = await admin.from('portal_docs').select('id, title, category, visibility, storage_path, file_type, created_at');
    if (dErr) throw dErr;
    const docById = {};
    for (const d of docs || []) {
      docById[d.id] = d;
      if (!d.storage_path) continue;
      const isAll = !d.visibility || d.visibility === 'all';
      const date = String(d.created_at || '').slice(0, 10);
      const ext = extOf(d.storage_path);
      out.push({
        key: `${PORTAL_BUCKET}/${d.storage_path}`, bucket: PORTAL_BUCKET, path: d.storage_path, mimeType: d.file_type || '',
        name: clean(`${date} ${d.title || baseName(d.storage_path)}`).replace(new RegExp(ext.replace('.', '\\.') + '$', 'i'), '') + ext,
        folder: isAll ? `Company-wide/${clean(d.category || 'General')}` : `Staff/${names[d.visibility] || clean(d.visibility)}/Documents`
      });
    }
    const { data: sigs, error: sErr } = await admin.from('portal_signatures').select('doc_id, staff_id, signed_path, signed_at').not('signed_path', 'is', null);
    if (sErr) throw sErr;
    for (const s of sigs || []) {
      const title = docById[s.doc_id]?.title || baseName(s.signed_path);
      out.push({
        key: `${PORTAL_BUCKET}/${s.signed_path}`, bucket: PORTAL_BUCKET, path: s.signed_path, mimeType: 'application/pdf',
        name: clean(`${String(s.signed_at || '').slice(0, 10)} SIGNED ${title}`).replace(/\.pdf$/i, '') + '.pdf',
        folder: `Staff/${names[s.staff_id] || clean(s.staff_id)}/Signed`
      });
    }
    // staff-docs (medcerts, receipts, EOD attachments). Table may not exist on older setups.
    for (let from = 0; ; from += 1000) {
      const { data: files, error: fErr } = await admin.from('staff_files').select('*').order('created_at', { ascending: true }).range(from, from + 999);
      if (fErr) { console.warn('Drive backup: staff_files skipped:', fErr.message); break; }
      for (const f of files || []) {
        if (!f.path) continue;
        const name = f.file_name || f.name || baseName(f.path);
        out.push({
          key: `${STAFF_BUCKET}/${f.path}`, bucket: STAFF_BUCKET, path: f.path, mimeType: f.mime || '',
          name: clean(`${String(f.created_at || '').slice(0, 10)} ${name}`),
          folder: `Staff/${names[f.staff_id] || clean(f.staff_id)}/${kindFolder(f.kind)}`
        });
      }
      if (!files || files.length < 1000) break;
    }
    return out;
  }

  async function sendOne(c) {
    const { data: blob, error } = await admin.storage.from(c.bucket).download(c.path);
    if (error) throw new Error(error.message || 'download failed');
    const buf = Buffer.from(await blob.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new Error(`too large for Drive backup (${Math.round(buf.length / 1048576)} MB)`);
    return gas({ action: 'save', key: c.key, name: c.name, folder: c.folder, mimeType: c.mimeType || blob.type || 'application/octet-stream', data: buf.toString('base64') });
  }

  // Back up every file Drive does not have yet. Runs in the background; progress in `state`.
  async function backupMissing(trigger = 'manual') {
    if (!enabled() || state.running) return state;
    Object.assign(state, { running: true, startedAt: new Date().toISOString(), finishedAt: null, total: 0, done: 0, saved: 0, skipped: 0, failed: [], error: null, trigger });
    try {
      const [{ keys }, all] = await Promise.all([gas({ action: 'list' }), candidates()]);
      const have = new Set(keys || []);
      const seen = new Set();
      const todo = all.filter(c => !have.has(c.key) && !seen.has(c.key) && seen.add(c.key));
      state.total = todo.length;
      for (const c of todo) {
        try { const r = await sendOne(c); if (r.skipped) state.skipped++; else state.saved++; }
        catch (e) { state.failed.push({ name: c.name, folder: c.folder, error: e.message }); }
        state.done++;
      }
    } catch (e) {
      state.error = e.message; console.error('Drive backup failed:', e);
    } finally {
      state.running = false; state.finishedAt = new Date().toISOString();
      if (rerun) { rerun = false; setTimeout(() => backupSoon('rerun'), 1000); }
      if (state.saved || state.failed.length || state.error) console.log(`Drive backup (${trigger}): saved ${state.saved}, failed ${state.failed.length}${state.error ? ', error: ' + state.error : ''}`);
    }
    return state;
  }

  // Fire-and-forget copy of one new portal file (upload, SOW, signed copy). The sweep catches anything missed.
  // Debounced: a burst (e.g. issuing many SOWs) becomes one run, and a file added
  // while a run is in progress gets picked up by one more run right after it.
  let soonTimer = null, rerun = false;
  function backupSoon(trigger) {
    if (!enabled()) return;
    if (state.running) { rerun = true; return; }
    clearTimeout(soonTimer);
    soonTimer = setTimeout(async () => {
      await backupMissing(trigger).catch(() => {});
    }, 8000);
  }

  // --- admin routes ---
  app.get('/api/drive-backup/status', async (req, res) => {
    const caller = await requireAdmin(req, res); if (!caller) return;
    res.json({ ok: true, enabled: enabled(), ...state, failed: state.failed.slice(0, 20), failed_count: state.failed.length });
  });
  app.post('/api/drive-backup/run', async (req, res) => {
    const caller = await requireAdmin(req, res); if (!caller) return;
    if (!enabled()) return res.status(400).json({ error: 'Drive backup is not set up: add DRIVE_BACKUP_URL and DRIVE_BACKUP_SECRET on Render.' });
    if (!state.running) backupMissing('manual').catch(() => {});
    res.json({ ok: true, started: true });
  });

  // Safety-net sweep for files uploaded straight from the browser (staff-docs). Every 6 h, light on egress.
  if (enabled()) {
    setTimeout(() => backupMissing('boot').catch(() => {}), 60 * 1000);
    setInterval(() => backupMissing('sweep').catch(() => {}), 6 * 60 * 60 * 1000);
  }

  // Save one generated file (e.g. the monthly training records CSV).
  const saveBuffer = ({ key, name, folder, mimeType, buf }) => gas({ action: 'save', key, name: clean(name), folder, mimeType, data: buf.toString('base64') });

  return { backupSoon, backupMissing, enabled, saveBuffer };
}
