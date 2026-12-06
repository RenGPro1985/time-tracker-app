// ============================================================
// SMB VS PORTAL — Certificate of Engagement (2026-12-06, Rendy)
// The contractor-safe alternative to a COE. Staff request one from
// Request → 📜 Certificate; admin approves in Requests → 📜 Certificates.
// Approving builds a one-page PDF pre-signed by Rendy, files it in the
// contractor's 📁 My Documents (no signature needed), backs it up to Drive and
// DMs the contractor. Admin can also issue one directly (e.g. for a former
// contractor who can no longer log in) and download the PDF.
// Wording rule: never "employee / employment / salary / position" — the letter
// confirms an independent-contractor engagement only.
// The maximum monthly earnings figure is computed in the browser with the same
// code as My Contract Fee (ContractFee._compute), with the Extended-Hours Fee
// Differential at its cap and the quarterly perks spread per month, then sent here.
// Table: coe_requests (supabase/coe.sql).
// ============================================================
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { randomUUID } from 'crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const SIG_RENDY = readFileSync(join(HERE, 'assets', 'sig_rendy.png'));
const INK = rgb(0.1, 0.1, 0.1), GREY = rgb(0.4, 0.4, 0.4), LINE = rgb(0.75, 0.75, 0.75);
const W = 612, H = 792, M = 72, CW = W - 2 * M;
// Company details as shown on smbvirtualstaffing.com
const CO = { name: 'SMB Virtual Staffing LLC', addr: '303 Perimeter Center North, Ste. 300, Atlanta, GA 30346', phone: '678-944-9791', web: 'smbvirtualstaffing.com', verify: 'rendy@smb-vs.com' };
const SIGNER = { name: 'Rendy Eligio', title: 'Project Manager, SMB Virtual Staffing LLC' };

const clean = s => String(s ?? '').replace(/₱\s?/g, 'PHP ').replace(/[^\x00-\xFF–—‘’“”•…]/g, '').trim();
const php = v => 'PHP ' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const phtLong = d => new Date(d || Date.now()).toLocaleDateString('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: 'long', day: 'numeric' });
const longDate = iso => /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? new Date(iso + 'T12:00:00+08:00').toLocaleDateString('en-US', { timeZone: 'Asia/Manila', year: 'numeric', month: 'long', day: 'numeric' }) : '';
export const PURPOSES = ['Bank loan application', 'Visa / travel application', 'Credit card application', 'Apartment rental', 'Pag-IBIG / SSS / PhilHealth', 'New job application'];

export async function buildCoePdf(d) {
  const pdf = await PDFDocument.create();
  const f = { r: await pdf.embedFont(StandardFonts.TimesRoman), b: await pdf.embedFont(StandardFonts.TimesRomanBold), i: await pdf.embedFont(StandardFonts.TimesRomanItalic) };
  const sig = await pdf.embedPng(SIG_RENDY);
  const page = pdf.addPage([W, H]);
  let y = H - M;
  const center = (t, size, font, color = INK) => { const s = clean(t); page.drawText(s, { x: (W - font.widthOfTextAtSize(s, size)) / 2, y, size, font, color }); };
  // wrapped paragraph with **bold** runs
  function para(text, size = 12, after = 12) {
    const words = [];
    clean(text).split(/(\*\*[^*]+\*\*)/).forEach(p => { if (!p) return; const b = p.startsWith('**'); (b ? p.slice(2, -2) : p).split(/(\s+)/).forEach(w => w && words.push({ t: w, f: b ? f.b : f.r })); });
    let line = [], lw = 0; const lead = size * 1.45;
    const flush = () => { let x = M; for (const w of line) { page.drawText(w.t, { x, y: y - size, size, font: w.f, color: INK }); x += w.f.widthOfTextAtSize(w.t, size); } y -= lead; line = []; lw = 0; };
    for (const w of words) {
      const ww = w.f.widthOfTextAtSize(w.t, size);
      if (!line.length && !w.t.trim()) continue;
      if (lw + ww > CW && w.t.trim()) flush();
      if (!line.length && !w.t.trim()) continue;
      line.push(w); lw += ww;
    }
    if (line.length) flush();
    y -= after;
  }

  // header (company details from the website, no logo letterhead)
  y -= 4; center(CO.name, 15, f.b); y -= 16;
  center(`${CO.addr}  ·  ${CO.phone}  ·  ${CO.web}`, 9, f.r, GREY); y -= 12;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 1, color: INK }); y -= 44;
  center('CERTIFICATE OF ENGAGEMENT', 17, f.b); y -= 18;
  center(`${d.issued_on}  ·  Ref. ${d.cert_no}`, 10, f.r, GREY); y -= 40;

  para(`${d.addressed_to || 'To Whom It May Concern'}:`, 12, 10);
  const former = !!d.end_date;
  para(former
    ? `This is to certify that **${d.contractor}** was engaged by ${CO.name} as an **independent contractor** from **${d.start_date || 'the start of the engagement'}** to **${d.end_date}**, providing ${d.services} for the company's clients in the United States under an Independent Contractor Agreement.`
    : `This is to certify that **${d.contractor}** has been engaged by ${CO.name} as an **independent contractor**${d.start_date ? ` since **${d.start_date}**` : ''}, providing ${d.services} for the company's clients in the United States under an Independent Contractor Agreement.`);
  if (d.show_earnings && Number(d.max_monthly) > 0)
    para(`Under this engagement, ${d.contractor} ${former ? 'received' : 'receives'} up to **${php(d.max_monthly)}** per month in service fees, allowances and incentives.`);
  para(former ? `The engagement ended on ${d.end_date}.` : 'As of the date of this certificate, the engagement is active.');
  para(`This certificate is issued upon the request of ${d.contractor} for ${d.purpose_phrase}, and for no other purpose.`, 12, 30);

  // signature
  const sw = 150, sh = Math.min(sw * sig.height / sig.width, 46);
  page.drawImage(sig, { x: M, y: y - sh, width: sw, height: sh }); y -= sh + 2;
  page.drawLine({ start: { x: M, y }, end: { x: M + 230, y }, thickness: 0.7, color: INK }); y -= 15;
  page.drawText(SIGNER.name, { x: M, y, size: 12, font: f.b, color: INK }); y -= 14;
  page.drawText(SIGNER.title, { x: M, y, size: 11, font: f.r, color: INK }); y -= 13;
  page.drawText(clean(`Electronically signed on ${d.issued_on} (PHT) under R.A. 8792`), { x: M, y, size: 8.5, font: f.i, color: GREY });

  // footer
  const fy = 70;
  page.drawLine({ start: { x: M, y: fy + 26 }, end: { x: W - M, y: fy + 26 }, thickness: 0.5, color: LINE });
  const foot = [`To verify this certificate, email ${CO.verify} with reference ${d.cert_no}.`, 'This document confirms an independent contractor engagement. It is not a certificate of employment.'];
  foot.forEach((t, k) => { const s = clean(t); page.drawText(s, { x: (W - f.r.widthOfTextAtSize(s, 8.5)) / 2, y: fy + 12 - k * 12, size: 8.5, font: f.r, color: GREY }); });

  pdf.setTitle(clean(`Certificate of Engagement ${d.cert_no} — ${d.contractor}`));
  pdf.setAuthor(CO.name);
  return Buffer.from(await pdf.save());
}

export function registerCoe(ctx) {
  const { app, admin, requireAdmin, requireActiveUser, sendDmOnce, dmBlocks, PORTAL_URL, BUCKET, getDriveBackup } = ctx;
  const bad = m => Object.assign(new Error(m), { status: 400 });
  const fail = (res, e) => { console.error('coe:', e); res.status(e.status || 500).json({ error: e.message || 'Certificate request failed.' }); };
  const txt = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const year = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }).slice(0, 4);

  function readForm(b) {
    const purpose = txt(b.purpose, 80);
    if (!purpose) throw bad('Pick what the certificate is for.');
    if (!PURPOSES.includes(purpose) && purpose.length < 3) throw bad('Describe the purpose.');
    return { purpose, addressed_to: txt(b.addressed_to, 100) || 'To Whom It May Concern', show_earnings: b.show_earnings !== false, note: txt(b.note, 300) };
  }
  const purposePhrase = p => { const l = p.toLowerCase(); return /^(my|a|an|the)\b/.test(l) ? l : `a ${l.replace(/ \/ /g, ' or ')}`; };

  async function dmAdmins(key, lines) {
    const { data: admins } = await admin.from('staff').select('id, full_name, email').eq('role', 'admin').eq('active', true);
    for (const a of admins || []) { try { await sendDmOnce({ eventKey: `${key}:${a.id}`, entityId: a.id, staff: a, text: lines[0].replace(/\*/g, ''), blocks: dmBlocks(lines, `<${PORTAL_URL}|Open the SMB Portal> → Requests → 📜 Certificates`) }); } catch (_) {} }
  }

  // ---------- staff ----------
  app.get('/api/coe/mine', async (req, res) => {
    try {
      const caller = await requireActiveUser(req, res); if (!caller) return;
      const { data, error } = await admin.from('coe_requests').select('id, cert_no, purpose, addressed_to, show_earnings, note, status, decline_reason, doc_id, created_at, decided_at').eq('staff_id', caller.user.id).order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      res.json({ ok: true, rows: data || [] });
    } catch (e) { fail(res, e); }
  });

  app.post('/api/coe/request', async (req, res) => {
    try {
      const caller = await requireActiveUser(req, res); if (!caller) return;
      const f = readForm(req.body || {});
      const { data, error } = await admin.from('coe_requests').insert({ staff_id: caller.user.id, ...f, requested_by: caller.user.id }).select().single();
      if (error) throw error;
      dmAdmins(`coe-req:${data.id}`, [`📜 *Certificate of Engagement request* from *${caller.row.full_name}*`, `For: ${f.purpose}`, f.note ? `Note: ${f.note}` : '']).catch(() => {});
      res.json({ ok: true, row: data });
    } catch (e) { fail(res, e); }
  });

  app.post('/api/coe/cancel', async (req, res) => {
    try {
      const caller = await requireActiveUser(req, res); if (!caller) return;
      const { error } = await admin.from('coe_requests').update({ status: 'cancelled', decided_at: new Date().toISOString() }).eq('id', req.body?.id).eq('staff_id', caller.user.id).eq('status', 'pending');
      if (error) throw error;
      res.json({ ok: true });
    } catch (e) { fail(res, e); }
  });

  // ---------- admin ----------
  app.get('/api/coe/admin', async (req, res) => {
    try {
      const caller = await requireAdmin(req, res); if (!caller) return;
      const { data, error } = await admin.from('coe_requests').select('*').order('created_at', { ascending: false }).limit(300);
      if (error) throw error;
      res.json({ ok: true, rows: data || [] });
    } catch (e) { fail(res, e); }
  });

  // body: { staff_id, request_id?, purpose, addressed_to, show_earnings, max_monthly, services, preview? }
  async function payload(b, certNo) {
    if (!b?.staff_id) throw bad('staff_id is required.');
    const f = readForm(b);
    const { data: s, error } = await admin.from('staff').select('id, full_name, email, active, hire_date, termination_date').eq('id', b.staff_id).single();
    if (error || !s) throw bad('Contractor not found.');
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
    const ended = !s.active || (s.termination_date && s.termination_date < today);
    return { s, f, d: {
      cert_no: certNo, issued_on: phtLong(), contractor: s.full_name, start_date: longDate(s.hire_date),
      end_date: ended ? (longDate(s.termination_date) || 'the end of the engagement') : '',
      services: txt(b.services, 160) || 'remote virtual assistance services', addressed_to: f.addressed_to,
      show_earnings: f.show_earnings, max_monthly: Math.max(0, Number(b.max_monthly) || 0), purpose_phrase: purposePhrase(f.purpose)
    } };
  }

  app.post('/api/coe/preview', async (req, res) => {
    try {
      const caller = await requireAdmin(req, res); if (!caller) return;
      const { d } = await payload(req.body, 'CE-DRAFT (preview, not issued)');
      res.json({ ok: true, pdf_base64: (await buildCoePdf(d)).toString('base64') });
    } catch (e) { fail(res, e); }
  });

  app.post('/api/coe/issue', async (req, res) => {
    let row = null, created = false;
    try {
      const caller = await requireAdmin(req, res); if (!caller) return;
      const b = req.body || {};
      const { s, f } = await payload(b, 'x'); // validate first
      if (b.request_id) {
        const { data: r } = await admin.from('coe_requests').select('*').eq('id', b.request_id).single();
        if (!r || r.staff_id !== s.id) throw bad('Request not found.');
        if (r.status !== 'pending') throw bad('This request was already handled.');
        row = r;
      } else {
        const { data: r, error } = await admin.from('coe_requests').insert({ staff_id: s.id, ...f, requested_by: caller.id }).select().single();
        if (error) throw error; row = r; created = true;
      }
      const certNo = `CE-${year()}-${String(row.seq).padStart(4, '0')}`;
      const { d } = await payload(b, certNo);
      const pdf = await buildCoePdf(d);
      const storagePath = `${s.id}/${Date.now()}-${randomUUID()}-${certNo}.pdf`;
      const { error: upErr } = await admin.storage.from(BUCKET).upload(storagePath, pdf, { contentType: 'application/pdf', upsert: false });
      if (upErr) throw upErr;
      const { data: doc, error: docErr } = await admin.from('portal_docs').insert({
        title: `Certificate of Engagement ${certNo}`, category: 'Other', visibility: s.id, storage_path: storagePath,
        file_type: 'application/pdf', requires_signature: false, uploaded_by: caller.id
      }).select().single();
      if (docErr) { try { await admin.storage.from(BUCKET).remove([storagePath]); } catch (_) {} throw docErr; }
      const { error: updErr } = await admin.from('coe_requests').update({
        cert_no: certNo, doc_id: doc.id, status: 'issued', decided_at: new Date().toISOString(), decided_by: caller.id,
        purpose: f.purpose, addressed_to: f.addressed_to, show_earnings: f.show_earnings, max_monthly: d.max_monthly, services: d.services
      }).eq('id', row.id);
      if (updErr) throw updErr;
      getDriveBackup?.()?.backupSoon?.('coe');
      if (s.active) sendDmOnce({ eventKey: `coe-issued:${row.id}`, entityId: s.id, staff: s, text: `Your Certificate of Engagement ${certNo} is ready`,
        blocks: dmBlocks([`📜 *Your Certificate of Engagement is ready* (${certNo})`, `For: ${f.purpose}`], `<${PORTAL_URL}|Open the SMB Portal> → PM Bulletin Board → My Documents`) }).catch(() => {});
      res.json({ ok: true, cert_no: certNo, doc_id: doc.id, pdf_base64: pdf.toString('base64') });
    } catch (e) {
      if (created && row) { try { await admin.from('coe_requests').delete().eq('id', row.id); } catch (_) {} }
      fail(res, e);
    }
  });

  app.post('/api/coe/decline', async (req, res) => {
    try {
      const caller = await requireAdmin(req, res); if (!caller) return;
      const reason = txt(req.body?.reason, 300);
      if (!reason) throw bad('Give a reason so the contractor knows what to fix.');
      const { data: r, error } = await admin.from('coe_requests').update({ status: 'declined', decline_reason: reason, decided_at: new Date().toISOString(), decided_by: caller.id })
        .eq('id', req.body?.id).eq('status', 'pending').select().single();
      if (error || !r) throw bad('Request not found or already handled.');
      const { data: s } = await admin.from('staff').select('id, full_name, email, active').eq('id', r.staff_id).single();
      if (s?.active) sendDmOnce({ eventKey: `coe-declined:${r.id}`, entityId: s.id, staff: s, text: 'Your Certificate of Engagement request was declined',
        blocks: dmBlocks(['📜 *Your Certificate of Engagement request was declined*', `Reason: ${reason}`], `<${PORTAL_URL}|Open the SMB Portal> → Request → 📜 Certificate`) }).catch(() => {});
      res.json({ ok: true });
    } catch (e) { fail(res, e); }
  });
}
