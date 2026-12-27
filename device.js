/* ============================================================
   Phone block, phone pass and device log (2026-12-27, Rendy)
   Needs supabase/device.sql. If that has not been run, or a check cannot be reached,
   everything works as before: a failed check never stops a real computer from clocking in.
   The database makes the final decision; this file shows it and sends the device signals.
   ============================================================ */
(function(){
  const esc=escapeHtml, mq=q=>{ try{ return matchMedia(q).matches; }catch(_){ return false; } };
  const clock=d=>new Date(d).toLocaleTimeString('en-US',{timeZone:PH,hour:'numeric',minute:'2-digit'});
  const day=d=>new Date(d).toLocaleDateString('en-US',{timeZone:PH,month:'short',day:'numeric'});
  const say=e=>/device_|schema cache|does not exist/i.test(e.message||'')&&/PGRST|42883|42P01/.test(e.code||'')?'Run supabase/device.sql in the Supabase SQL Editor first.':(e.message||'Something went wrong. Please try again.');

  const css=document.createElement('style');
  css.textContent=`.dv-blocked #loginBtn,.dv-blocked #stopBtn,.dv-blocked .dv-acts{display:none!important}
#dvCard{grid-column:1/-1;display:grid;gap:12px}
#dvCard .card{padding:18px;font-size:14px;line-height:1.5}
#dvCard h2{font-size:20px;line-height:1.25;margin:0 0 8px}#dvCard h3{font-size:15px;margin:0 0 6px}
#dvCard input{font-size:16px;padding:12px}#dvCard .btn{padding:13px 16px;font-size:14px;width:100%}
.dv-pass{border:1px solid var(--gold)!important;background:rgba(227,166,62,.10)!important}
.dv-wrap{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:14px;align-items:start;margin-top:12px}
.dv-tbl{overflow-x:auto}.dv-tbl table{min-width:700px}.dv-tbl td:last-child{white-space:normal;min-width:130px}.dv-tbl td{font-size:13px;vertical-align:top;padding:10px 12px}.dv-tbl small{display:block;color:var(--muted);font-size:12px}
.dv-r{font-weight:600}.dv-r.ok{color:var(--teal)}.dv-r.bad{color:var(--rose)}.dv-r.look{color:var(--gold)}
.dv-req{background:var(--card2);border-radius:12px;padding:12px;margin-bottom:10px;font-size:13px;overflow-wrap:anywhere}
.dv-sw{display:flex;align-items:center;gap:10px;margin:0;text-transform:none;letter-spacing:0;font-size:14px;font-weight:600;color:var(--ink);cursor:pointer}.dv-sw input{width:20px;height:20px;accent-color:var(--teal)}
@media(max-width:980px){.dv-wrap{grid-template-columns:minmax(0,1fr)}}`;
  document.head.appendChild(css);

  /* ---------- staff: the gate ---------- */
  let st=null, timer=0;
  function deviceId(){ try{ let v=localStorage.getItem('smbDeviceId'); if(!v){ v=crypto.randomUUID(); localStorage.setItem('smbDeviceId',v); } return v; }catch(_){ return null; } }
  function signals(){
    const n=navigator,u=n.userAgentData;
    return {ua:n.userAgent,plat:n.platform||'',touch:n.maxTouchPoints||0,coarse:mq('(pointer: coarse)'),side:Math.min(screen.width,screen.height),
      uaPlat:u?u.platform:'',uaMobile:!!(u&&u.mobile),id:deviceId()};
  }
  /* null = could not check (SQL not installed, offline, slow): carry on as before */
  async function check(action){
    try{
      const {data,error}=await Promise.race([sb.rpc('device_check',{p_action:action,p_info:signals()}),new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),6000))]);
      if(error) throw error;
      if(data&&data.event) stMeta().then(m=>m.isp&&sb.rpc('device_isp',{p_event:data.event,p_isp:m.isp}).then(()=>{})).catch(()=>{});
      return data;
    }catch(e){ console.warn('Device check skipped:',e.message); return null; }
  }
  function apply(d){ if(d){ st=d; paint(); } }
  const Gate=window.DeviceGate={
    get blocked(){ return !!(st&&st.blocked); },
    async start(){ if(!me||me.role==='admin') return;
      if(!$('dvTold')) $('shiftTimer').insertAdjacentHTML('afterend','<div id="dvTold" class="muted" style="font-size:11.5px;margin-top:4px">Log-ins and log-outs record your device, browser and internet connection.</div>');
      apply(await check('STATE')); if(Gate.blocked&&view==='v-punch') $('dvCard')?.scrollIntoView({block:'start'}); },
    async allow(action){
      if(!me||me.role==='admin') return true;
      if(action==='SWITCH'&&!(st&&(st.blocked||(st.pass_until&&new Date(st.pass_until)<new Date())))) return true; // no extra call on a computer
      const d=await check(action); if(!d) return true;
      apply(d);
      if(d.blocked){ $('dvCard')?.scrollIntoView({block:'start'}); return false; }
      return true;
    }
  };
  function paint(){
    const sec=$('v-punch'); let box=$('dvCard'); const old=$('dvWhy')?.value||'';
    const blocked=Gate.blocked, pass=st&&st.kind!=='computer'&&st.pass_until;
    sec.classList.toggle('dv-blocked',blocked);
    $('actGrid').closest('.card').classList.add('dv-acts');
    clearTimeout(timer);
    if(!blocked&&!pass){ box?.remove(); return; }
    if(!box){ box=document.createElement('div'); box.id='dvCard'; sec.insertBefore(box,sec.firstChild); }
    if(pass){ box.innerHTML=`<div class="card dv-pass"><b style="color:var(--gold)">Phone pass: works until ${clock(st.pass_until)} PHT</b><div>Move back to your computer once it works.</div></div>`; return; }
    const r=st.request;
    box.innerHTML=`<div class="card"><h2>Please use your work computer</h2><div>The time tracker doesn't work on phones or tablets. Open the portal on your work computer to log in, switch activities or log out.</div>${curShift?'<div style="margin-top:8px"><b>Your shift is still running.</b> The timer below is view only.</div>':''}</div>
      <div class="card"><h3>Brownout or broken PC?</h3>${r==='pending'
        ?`<div role="status">Your request was sent to Sir Rendy. This page checks for the answer by itself.</div><button class="btn btn-ghost" id="dvAgain" style="margin-top:10px">Check now</button>`
        :`<div>${r==='declined'?'Your last request was declined. Message Sir Rendy on Slack, or ask again.':'Ask Sir Rendy for a phone pass. Tell him what happened.'}</div>
          <label for="dvWhy" style="text-transform:none;letter-spacing:0;font-size:13px">What happened?</label><input id="dvWhy" maxlength="300" placeholder="e.g. No power since 9:40 PM">
          <button class="btn btn-gold" id="dvAsk" style="margin-top:10px">Ask for a phone pass</button><div id="dvMsg" role="alert" style="color:var(--rose);margin-top:8px"></div>`}</div>
      <div class="card"><b>You can still use these on your phone</b><div class="muted">My Calendar, Requests, Contractor Ledger and Bulletin Board.</div></div>`;
    if($('dvWhy')) $('dvWhy').value=old;
    if($('dvAsk')) $('dvAsk').onclick=ask;
    if($('dvAgain')) $('dvAgain').onclick=again;
    if(r==='pending') timer=setTimeout(function t(){ if(document.hidden) timer=setTimeout(t,45000); else again(); },45000);
  }
  async function again(){ const b=$('dvAgain'); if(b){ b.disabled=true; b.textContent='Checking…'; } const d=await check('STATE'); if(d) apply(d); else paint(); }
  async function ask(){
    const b=$('dvAsk'),m=$('dvMsg'),why=$('dvWhy').value.trim();
    if(why.length<5){ m.textContent='Please say what happened.'; $('dvWhy').focus(); return; }
    b.disabled=true; m.textContent='';
    const {error}=await sb.rpc('device_pass_request',{p_reason:why});
    if(error){ m.textContent=say(error); b.disabled=false; return; }
    sendSlackNotice('/api/device/pass-notice',{}).catch(e=>console.warn('Pass notice:',e.message));
    st={...st,request:'pending'}; await again();
  }

  if(typeof me!=='undefined'&&me) Gate.start(); // the page signed in before this file finished loading

  /* ---------- admin: device log ---------- */
  let D=null, F={days:1,staff:'',look:true}, busy=false;
  const nameOf=id=>staffList.find(s=>s.id===id)?.full_name||'Removed staff';
  const needsLook=l=>l.result==='blocked'||l.result==='phone'||l.posing||l.new_device||l.new_network;
  /* "This shift" = until 1 hour after the shift ends, so they can still log out */
  function shiftEnd(id){
    const now=new Date(), c=clients.find(x=>x.id===staffList.find(s=>s.id===id)?.client_id), t=phDate(now);
    for(const d of [phDate(new Date(now-86400000)),t]){ const w=c&&shiftWindowFor(c,d); if(w&&now<w.end&&w.end-now<16*3600000) return new Date(w.end.getTime()+3600000); }
    return new Date(now.getTime()+10*3600000);
  }
  const until=(id,v)=>(v==='2h'?new Date(Date.now()+2*3600000):shiftEnd(id)).toISOString();
  function result(l){
    const [c,t]={ok:['ok','OK'],pass:['ok','OK with pass'],blocked:['bad','Blocked'],phone:['look','Phone, not blocked']}[l.result];
    const why=[]; if(l.posing) why.push('Phone posing as a computer');
    if(l.new_device) why.push('New computer or browser'); if(l.new_network) why.push('New provider');
    if(l.pass_reason) why.push(l.pass_reason);
    const k=c==='ok'&&(l.new_device||l.new_network)?['look','OK, check']:[c,t];
    return `<span class="dv-r ${k[0]}">${k[1]}</span>${why.length?`<small>${esc(why.join(' · '))}</small>`:''}`;
  }
  const len=id=>`<label for="${id}" style="text-transform:none;letter-spacing:0;font-size:12.5px">How long?</label><select id="${id}"><option value="shift">Until 1 hour after the shift ends</option><option value="2h">Next 2 hours</option></select>`;
  function draw(){
    const root=$('dvRoot'), rows=D.log.filter(l=>!F.look||needsLook(l)), pend=D.passes.filter(p=>p.status==='pending'), live=D.passes.filter(p=>p.status==='approved');
    const people=staffList.filter(s=>s.active&&s.role!=='admin'&&!ncHideNow(s)), opts=people.map(s=>`<option value="${s.id}">${esc(s.full_name)}</option>`).join('');
    root.innerHTML=`<div class="card" style="margin-top:12px"><div class="hdr" style="margin:0"><div><label class="dv-sw"><input type="checkbox" id="dvOn" ${D.on?'checked':''}>Block phones and tablets</label>
        <div class="muted" style="font-size:12.5px;margin-top:4px">${D.on?'On. Staff need a computer, or a phone pass from you.':'Off. Phones can still use the time tracker, but they show up in this log.'}</div></div>
        <div class="row"><select id="dvDays" aria-label="Period" style="width:auto"><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="180">Last 6 months</option></select>
        <select id="dvStaff" aria-label="Staff" style="width:auto;max-width:200px"><option value="">All staff</option>${opts}</select><button class="btn btn-ghost" id="dvRefresh">↻ Refresh</button></div></div></div>
      <div class="dv-wrap"><div class="card"><div class="row" style="margin-bottom:8px"><button class="btn ${F.look?'btn-gold':'btn-ghost'}" id="dvLook" aria-pressed="${F.look}">Needs a look (${D.log.filter(needsLook).length})</button><button class="btn ${F.look?'btn-ghost':'btn-gold'}" id="dvAll" aria-pressed="${!F.look}">All (${D.log.length})</button></div>
        ${rows.length?`<div class="dv-tbl" tabindex="0" role="region" aria-label="Device log"><table><thead><tr><th>Staff</th><th>Time (PHT)</th><th>Action</th><th>Device</th><th>Internet</th><th>Result</th></tr></thead><tbody>${rows.map(l=>`<tr><td><b>${esc(nameOf(l.staff_id))}</b></td><td class="mono" style="white-space:nowrap">${day(l.at)}, ${clock(l.at)}</td><td>${l.action==='SWITCH'?'Activity':l.action}</td><td>${esc(l.label)}</td><td>${esc(l.isp||'Not known')}<small class="mono">${esc(l.ip||'')}</small></td><td>${result(l)}</td></tr>`).join('')}</tbody></table></div>${D.log.length>=400?'<div class="muted" style="margin-top:8px">Showing the newest 400. Pick one person or a shorter period to see more.</div>':''}`
          :`<div class="muted" style="padding:18px 4px;font-size:13.5px">${D.log.length?'Nothing needs a look in this period.':'No log-ins recorded in this period yet.'}</div>`}
        <div class="note" style="margin-top:12px">A flag is a reason to ask, not proof. A new computer, browser or provider can be a repair, cleared history or a new router.</div></div>
      <div class="card"><h3 style="font-size:15px">Phone passes</h3><div id="dvPassMsg" role="status" style="font-size:13px"></div>
        ${pend.map(p=>`<div class="dv-req" data-p="${p.id}" data-s="${p.staff_id}"><b>${esc(nameOf(p.staff_id))} is asking</b> <span class="muted">${clock(p.created_at)}</span><div style="margin:4px 0">${esc(p.reason)}</div>${len('dvL'+p.id)}<div class="row" style="margin-top:8px"><button class="btn btn-teal" data-yes>Allow phone</button><button class="btn btn-ghost" data-no>Decline</button></div></div>`).join('')||'<div class="muted" style="font-size:13px;margin-bottom:10px">No requests waiting.</div>'}
        ${live.map(p=>`<div class="dv-req" data-p="${p.id}"><b>${esc(nameOf(p.staff_id))}</b><div>Works until ${day(p.expires_at)}, ${clock(p.expires_at)}</div><div class="muted">${esc(p.reason)}</div><button class="btn btn-ghost" data-end style="margin-top:8px">End pass now</button></div>`).join('')}
        <div style="border-top:1px solid var(--line);padding-top:6px"><label for="dvGiveTo" style="text-transform:none;letter-spacing:0;font-size:12.5px">Give a pass without a request</label><select id="dvGiveTo"><option value="">Choose staff</option>${opts}</select>${len('dvGiveLen')}<label for="dvGiveWhy" style="text-transform:none;letter-spacing:0;font-size:12.5px">Reason</label><input id="dvGiveWhy" maxlength="200" placeholder="e.g. PC under repair"><button class="btn btn-teal" id="dvGive" style="margin-top:10px;width:100%">Give phone pass</button></div></div></div>`;
    $('dvDays').value=F.days; $('dvStaff').value=F.staff;
    $('dvDays').onchange=e=>{F.days=+e.target.value;load();}; $('dvStaff').onchange=e=>{F.staff=e.target.value;load();}; $('dvRefresh').onclick=load;
    $('dvLook').onclick=()=>{F.look=true;draw();}; $('dvAll').onclick=()=>{F.look=false;draw();};
    $('dvOn').onchange=e=>{ const on=e.target.checked;
      if(on&&!confirm('Block phones and tablets?\n\nStaff on a phone will not be able to log in, switch activities or log out unless you give them a pass.')){ e.target.checked=false; return; }
      act(sb.rpc('device_admin_switch',{p_on:on}),on?'Phones are now blocked.':'Phones are allowed again.'); };
    root.querySelectorAll('.dv-req').forEach(el=>{ const id=+el.dataset.p,s=el.dataset.s;
      const y=el.querySelector('[data-yes]'),n=el.querySelector('[data-no]'),x=el.querySelector('[data-end]');
      if(y) y.onclick=()=>act(sb.rpc('device_pass_decide',{p_id:id,p_allow:true,p_until:until(s,$('dvL'+id).value)}),'Pass approved.');
      if(n) n.onclick=()=>act(sb.rpc('device_pass_decide',{p_id:id,p_allow:false}),'Request declined.');
      if(x) x.onclick=()=>act(sb.rpc('device_pass_end',{p_id:id}),'Pass ended.'); });
    $('dvGive').onclick=()=>{ const s=$('dvGiveTo').value,w=$('dvGiveWhy').value.trim();
      if(!s||w.length<3) return note(s?'Please type a reason.':'Choose a staff member.',true);
      act(sb.rpc('device_pass_give',{p_staff:s,p_until:until(s,$('dvGiveLen').value),p_reason:w}),'Pass given to '+nameOf(s)+'.'); };
  }
  function note(t,bad){ const m=$('dvPassMsg'); if(m){ m.textContent=t; m.style.cssText=`font-size:13px;margin-bottom:8px;color:var(--${bad?'rose':'teal'})`; } }
  async function act(q,ok){ if(busy) return; busy=true; const {error}=await q; busy=false; await load(); note(error?say(error):ok,!!error); }
  async function load(){
    const {data,error}=await sb.rpc('device_admin',{p_days:F.days,p_staff:F.staff||null});
    if(error){ $('dvRoot').innerHTML=`<div class="err" style="margin-top:12px">${esc(say(error))}</div>`; return; }
    D=data; draw();
  }
  window.DeviceLog={open(){ if(me?.role!=='admin') return; if(!D) $('dvRoot').innerHTML='<div class="muted" style="margin-top:12px">Loading…</div>'; load(); }};
})();
