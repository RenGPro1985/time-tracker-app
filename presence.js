/* ============================================================
   Presence Check for work-from-home shifts (2026-12-31, Rendy). Needs supabase/presence.sql.
   Staff: random "are you at your desk?" pop-ups and, if they allow it, idle detection (Chrome / Edge).
   Admin: Live Status → Presence. Information only: never changes time logs or pay.
   Calls the database once per shift or page load, then only when something happens. No polling.
   ============================================================ */
(function(){
  const esc=escapeHtml, MIN=60000;
  const clock=d=>new Date(d).toLocaleTimeString('en-US',{timeZone:PH,hour:'numeric',minute:'2-digit'});
  const say=e=>/presence_|schema cache/i.test(e.message||'')&&/PGRST|42883|42P01/.test(e.code||'')?'Run supabase/presence.sql in the Supabase SQL Editor first.':(e.message||'Something went wrong. Please try again.');
  const rpc=async(f,a)=>{ const {data,error}=await sb.rpc(f,a); if(error) throw error; return data; };
  const css=document.createElement('style');
  css.textContent=`#prcPop{position:fixed;inset:0;z-index:320;background:rgba(5,7,12,.72);display:flex;align-items:center;justify-content:center;padding:16px}
#prcPop .card{max-width:440px;width:100%;padding:24px;border:2px solid var(--gold)}#prcPop h2{font-size:20px;margin:0 0 6px}#prcPop input{font-size:15px;padding:11px}
#prcCard{grid-column:1/-1}.prc-days{display:flex;gap:10px;flex-wrap:wrap}.prc-days label{display:flex;gap:4px;align-items:center;margin:0;text-transform:none;letter-spacing:0;font-size:12.5px}.prc-days input{width:auto}
.prc-set{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:12px}.prc-tbl{overflow-x:auto}.prc-tbl td{vertical-align:top;font-size:13px}
.prc-sw{display:flex;align-items:center;gap:10px;margin:0;text-transform:none;letter-spacing:0;font-size:14px;font-weight:600;color:var(--ink)}.prc-sw input{width:20px;height:20px}`;
  document.head.appendChild(css);

  /* ---------- staff ---------- */
  let shift=null, cfg=null, next=null, skew=0, busy=false, retryAt=0, idleId=null, stopIdle=null, flash=null, title='';
  const now=()=>Date.now()+skew;
  const take=d=>{ if(d&&d.now) skew=new Date(d.now)-Date.now(); next=d&&d.next||null; };
  async function idleState(){
    if(!('IdleDetector' in window)) return 'unsupported';
    try{ const p=await navigator.permissions.query({name:'idle-detection'}); return p.state==='granted'?'granted':p.state==='denied'?'denied':'unknown'; }catch(_){ return 'unknown'; }
  }
  async function begin(){
    const id=curShift.id, state=await idleState(), d=await rpc('presence_start',{p_shift:id,p_idle:state});
    if(!curShift||curShift.id!==id) return;
    shift=id; cfg=d.on?d:null; take(d); card(state);
    if(cfg&&state==='granted') watchIdle();
  }
  function reset(){ shift=null; cfg=null; next=null; idleId=null; stopIdle?.abort(); stopIdle=null; closePop(); $('prcCard')?.remove(); }
  async function watchIdle(){
    if(stopIdle) return; const ctl=stopIdle=new AbortController(), id=shift, gap=Math.max(1,cfg.idle_min)*MIN;
    try{
      const det=new IdleDetector(); let was=false, opening=null;
      det.addEventListener('change',()=>{ const idle=det.userState==='idle'; if(idle===was) return; was=idle;
        if(idle) opening=rpc('presence_idle_log',{p_shift:id,p_since:new Date(now()-gap).toISOString()}).catch(e=>{ console.warn('Presence:',e.message); return null; });
        else if(opening){ const o=opening; opening=null; o.then(r=>r&&rpc('presence_idle_log',{p_shift:id,p_id:r})).catch(e=>console.warn('Presence:',e.message)); } });
      await det.start({threshold:gap,signal:ctl.signal});
    }catch(e){ if(stopIdle===ctl) stopIdle=null; console.warn('Idle detection:',e.message); }
  }
  function card(state){
    let c=$('prcCard'); if(!cfg){ c?.remove(); return; }
    if(!c){ c=document.createElement('div'); c.id='prcCard'; c.className='card'; $('v-punch').insertBefore(c,$('v-punch').firstChild); }
    c.innerHTML=`<b>🏠 Presence Check is on for this shift</b><div class="muted" style="font-size:13px;margin-top:4px">At random times a pop-up asks if you're at your desk. Answer within ${cfg.answer_min} minutes and keep this page open. If allowed, the portal also notes when your computer has no mouse or keyboard activity for ${cfg.idle_min} minutes. It never sees your screen, typing, apps or websites, and breaks are not counted. Only admins see the results.</div>
      ${state==='unknown'?'<button class="btn btn-gold" id="prcAllow" style="margin-top:10px">Allow idle detection and notifications</button>':state==='denied'?'<div style="font-size:13px;margin-top:8px;color:var(--gold)">Idle detection is blocked in this browser. To turn it on, click the icon beside the web address and allow “Your device use”.</div>':state==='unsupported'?'<div style="font-size:13px;margin-top:8px;color:var(--gold)">This browser has no idle detection. Please use Chrome or Edge on your work computer.</div>':typeof Notification!=='undefined'&&Notification.permission==='default'?'<button class="btn btn-ghost" id="prcNotif" style="margin-top:10px">Allow desktop notifications</button>':''}`;
    if($('prcAllow')) $('prcAllow').onclick=async()=>{ let s='unknown';
      try{ s=await IdleDetector.requestPermission(); }catch(_){}
      try{ if('Notification' in window&&Notification.permission==='default') await Notification.requestPermission(); }catch(_){}
      if(s!=='granted'&&s!=='denied') s='unknown';
      try{ if(shift) await rpc('presence_start',{p_shift:shift,p_idle:s}); }catch(_){}
      card(s); if(s==='granted'&&cfg) watchIdle(); };
    if($('prcNotif')) $('prcNotif').onclick=async()=>{ try{ await Notification.requestPermission(); }catch(_){} card(state); };
  }
  function beep(){ try{ const C=window.AudioContext||window.webkitAudioContext, c=new C(); [0,.3].forEach(t=>{ const o=c.createOscillator(),g=c.createGain(); o.frequency.value=660; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(.2,c.currentTime+t); g.gain.exponentialRampToValueAtTime(.001,c.currentTime+t+.25); o.start(c.currentTime+t); o.stop(c.currentTime+t+.26); }); setTimeout(()=>c.close(),1500); }catch(_){} }
  function closePop(){ $('prcPop')?.remove(); if(flash){ clearInterval(flash); flash=null; document.title=title; } }
  function pop(ch){
    closePop();
    const w=document.createElement('div'); w.id='prcPop'; w.dataset.until=ch.until;
    w.innerHTML=`<form class="card" role="dialog" aria-modal="true" aria-labelledby="prcH"><h2 id="prcH">Quick check: are you at your desk?</h2><div class="muted" id="prcWhen" style="font-size:13px">Please answer by ${clock(ch.until)} PHT.</div>
      <label for="prcNote" style="text-transform:none;letter-spacing:0;font-size:13px;margin-top:14px">What are you working on right now?</label><input id="prcNote" maxlength="200" autocomplete="off" placeholder="e.g. insurance verification">
      <div id="prcErr" role="alert" style="color:var(--rose);font-size:13px;min-height:20px;margin-top:4px"></div><button class="btn btn-gold" id="prcGo" style="width:100%">I'm here</button></form>`;
    document.body.appendChild(w); $('prcNote').focus();
    w.firstChild.onsubmit=async e=>{ e.preventDefault(); const t=$('prcNote').value.trim(); if(t.length<3){ $('prcErr').textContent='Please type a short answer.'; return; }
      $('prcGo').disabled=true;
      try{ take(await rpc('presence_answer',{p_id:ch.id,p_note:t})); closePop(); }
      catch(x){ if(/already answered/.test(x.message)){ closePop(); shift=null; } else { $('prcErr').textContent=say(x); $('prcGo').disabled=false; } } };
    beep(); title=document.title; let on=false; flash=setInterval(()=>{ on=!on; document.title=on?'🔔 Are you there?':title; },1000);
    try{ if('Notification' in window&&Notification.permission==='granted'){ const n=new Notification('Quick check: are you at your desk?',{body:`Please answer in the SMB Portal by ${clock(ch.until)} PHT.`,tag:'smb-presence',requireInteraction:true}); n.onclick=()=>{ window.focus(); n.close(); }; } }catch(_){}
  }
  async function tick(){
    if(busy||Date.now()<retryAt||typeof me==='undefined') return;
    if(!me||me.role==='admin'||!curShift||curShift.logout_at){ if(shift) reset(); return; }
    busy=true;
    try{
      if(shift!==curShift.id){ if(shift) reset(); await begin(); }
      else if(cfg){
        const open=$('prcPop');
        if(open&&now()>new Date(open.dataset.until)){ $('prcWhen').textContent='The time to answer has passed. You can still answer, and it will show as late.'; }
        if(next&&now()>=new Date(next.due)&&!(open&&open.dataset.id===String(next.id))){
          if(now()>=new Date(next.until)){ take(await rpc('presence_start',{p_shift:shift,p_idle:'unknown'})); }
          else { const ch=next, d=await rpc('presence_due',{p_id:ch.id}); take(d); if(d.show){ pop(ch); $('prcPop').dataset.id=ch.id; } }
        }
      }
    }catch(e){ console.warn('Presence:',e.message); retryAt=Date.now()+(/PGRST202|42883/.test(e.code||'')?60:2)*MIN; } // not installed yet: try again in an hour
    finally{ busy=false; }
  }
  setInterval(tick,15000); setTimeout(tick,4000);

  /* ---------- admin: Live Status → Presence ---------- */
  let D=null, date='', msg='', dirty=false;
  const DAYS=[[1,'Mon'],[2,'Tue'],[3,'Wed'],[4,'Thu'],[5,'Fri']], nameOf=id=>staffList.find(s=>s.id===id)?.full_name||'Removed staff';
  const tonight=()=>phDate(new Date(Date.now()-12*3600000));
  const dur=m=>m<60?m+' min':Math.floor(m/60)+' hr'+(m%60?' '+m%60+' min':'');
  function grade(s){
    const miss=s.checks.filter(c=>c.status==='missed').length, late=s.checks.filter(c=>c.status==='late').length, idle=s.idle.reduce((a,x)=>a+x.min,0);
    const g=miss>=2||idle>=60?['var(--rose)','Needs review']:miss||late||idle>=30?['var(--gold)','Check in']:s.checks.length?['var(--teal)','Present']:['var(--muted)','No checks yet'];
    return {idle,g};
  }
  function draw(){
    const s=D.settings, people=staffList.filter(x=>x.active&&x.role!=='admin').sort((a,b)=>a.full_name.localeCompare(b.full_name));
    const sel=(id,l,v,o)=>`<div><label for="${id}">${l}</label><select id="${id}">${o.map(n=>`<option value="${n}" ${n===v?'selected':''}>${n}${id==='prcN'?'':' minutes'}</option>`).join('')}</select></div>`;
    const LBL={ok:['var(--teal)','Answered'],late:['var(--gold)','Late'],missed:['var(--rose)','Missed'],open:['var(--muted)','Waiting'],break:['var(--muted)','On break, not counted']};
    $('prcRoot').innerHTML=`<div class="card" style="margin-top:12px"><div class="hdr" style="margin:0"><label class="prc-sw"><input type="checkbox" id="prcOn" ${s.enabled?'checked':''}>Presence Check for work-from-home shifts</label><button class="btn btn-gold" id="prcSave">Save</button></div>
        <div class="muted" style="font-size:12.5px;margin-top:4px">${s.enabled?'On.':'Off. Staff see nothing.'} Changes apply to new shifts. Time logs and pay are never changed.</div>
        <div class="prc-set">${sel('prcN','Random checks per shift',s.checks,[1,2,3,4,5,6])}${sel('prcA','Time to answer',s.answer_min,[5,10,15,20,30])}${sel('prcI','Note as idle after',s.idle_min,[10,15,20,30,60])}</div>
        <label class="prc-sw" style="font-size:13px;margin-top:12px"><input type="checkbox" id="prcB" ${s.skip_breaks?'checked':''}>Hold checks while they're on a break</label>
        <details id="prcWho" style="margin-top:12px" ${Object.keys(D.staff).length?'':'open'}><summary style="cursor:pointer"><b>Work-from-home days</b> <span class="muted">(${Object.keys(D.staff).length} staff, by the night the shift starts)</span></summary>
          <div class="prc-tbl" style="margin-top:8px"><table><tbody>${people.map(p=>`<tr data-prc="${p.id}"><td><b>${esc(p.full_name)}</b></td><td><div class="prc-days">${DAYS.map(([n,l])=>`<label><input type="checkbox" value="${n}" ${(D.staff[p.id]||[]).includes(n)?'checked':''}>${l}</label>`).join('')}</div></td></tr>`).join('')}</tbody></table></div></details>
        <div id="prcMsg" role="status" style="font-size:13px;margin-top:8px;color:var(--teal)">${esc(msg)}</div></div>
      <div class="card" style="margin-top:12px"><div class="hdr"><h3 style="font-size:15px">Results</h3><div class="row"><input type="date" id="prcDate" aria-label="Shift date" value="${date}" style="width:auto"><button class="btn btn-ghost" id="prcRe">↻ Refresh</button></div></div>
        ${D.shifts.length?`<div class="prc-tbl"><table><thead><tr><th>Staff</th><th>Checks</th><th>Idle, breaks removed</th><th>Result</th></tr></thead><tbody>${D.shifts.map(x=>{const r=grade(x);return `<tr><td><b>${esc(nameOf(x.staff_id))}</b><div class="muted" style="font-size:12px">${clock(x.login_at)} – ${x.logout_at?clock(x.logout_at):'on shift'}</div></td>
          <td>${x.checks.map(c=>`<div><span class="mono">${clock(c.due)}</span> <b style="color:${LBL[c.status][0]}">${LBL[c.status][1]}</b>${c.note?` <span class="muted">${esc(c.note)}</span>`:''}</div>`).join('')||'<span class="muted">None yet</span>'}</td>
          <td>${x.idle.length?`<b>${dur(r.idle)}</b>${x.idle.map(i=>`<div class="muted" style="font-size:12px">${clock(i.from)} – ${clock(i.to)}</div>`).join('')}`:x.idle_state==='granted'?'0 min':`<span class="muted">${{denied:'No data: not allowed',unsupported:'No data: use Chrome or Edge'}[x.idle_state]||'No data: not allowed yet'}</span>`}</td><td><b style="color:${r.g[0]}">${r.g[1]}</b></td></tr>`;}).join('')}</tbody></table></div>`:'<div class="muted" style="padding:14px 0">No checked shifts on this date.</div>'}
        <div class="note" style="margin-top:12px">A flag is a reason to ask, not proof. A long call or reading can look idle, and a brownout can cause missed checks. This shows presence, not productivity.</div></div>`;
    $('prcRe').onclick=load; $('prcDate').onchange=e=>{ if(e.target.value){ date=e.target.value; load(); } };
    dirty=false; $('prcRoot').querySelector('.card').onchange=()=>{ dirty=true; $('prcMsg').textContent='Not saved yet.'; };
    $('prcSave').onclick=save;
  }
  async function save(){
    const on=$('prcOn').checked, staff={};
    document.querySelectorAll('[data-prc]').forEach(tr=>{ const d=[...tr.querySelectorAll('input:checked')].map(i=>+i.value); if(d.length) staff[tr.dataset.prc]=d; });
    if(on&&!Object.keys(staff).length){ $('prcMsg').textContent='Tick at least one work-from-home day first.'; return; }
    if(on&&!D.settings.enabled&&!confirm(`Turn on Presence Check for ${Object.keys(staff).length} staff?\n\nPlease tell them first what is recorded and why. They will also see a notice on their Time Tracker.`)) return;
    $('prcSave').disabled=true;
    try{ await rpc('presence_admin_save',{p_settings:{enabled:on,checks:+$('prcN').value,answer_min:+$('prcA').value,idle_min:+$('prcI').value,skip_breaks:$('prcB').checked},p_staff:staff}); msg='Saved.'; dirty=false; await load(); msg=''; }
    catch(e){ $('prcMsg').textContent=say(e); $('prcSave').disabled=false; }
  }
  async function load(){
    if(dirty&&!confirm('Leave without saving your changes?')){ $('prcDate').value=date; return; }
    try{ D=await rpc('presence_admin',{p_date:date}); draw(); }
    catch(e){ $('prcRoot').innerHTML=`<div class="err" style="margin-top:12px">${esc(say(e))}</div>`; }
  }
  window.PresenceCheck={open(){ if(me?.role!=='admin'||dirty) return; date=date||tonight(); if(!D) $('prcRoot').innerHTML='<div class="muted" style="margin-top:12px">Loading…</div>'; load(); }};
})();
