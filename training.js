/* ============================================================
   Bayani Shield: cybersecurity, HIPAA and digital hygiene training (2026-12-25, Rendy)
   Tab v-shield. Staff: core course, monthly lessons, question of the week. Admin: records + controls.
   Lessons are in training-content.js (no answers). Grading, saving and permissions are database
   functions (supabase/training.sql). One small status call per page load; no polling. Records load
   when the admin opens the tab or presses Refresh. Render is used only for Slack reminders.
   ============================================================ */
(function(){
  'use strict';
  const C=window.SHIELD_CONTENT||{modules:{},weekly:{}}, R=window.ShieldReport, esc=R.esc, day=R.day;
  const TRAIN='Meeting/Coaching';
  let S=null, loading=null, tab='records', REP=null, ui=null, note='', run=null, wk={pick:null,res:null,busy:false};
  const adm=()=>!!me&&me.role==='admin', $id=id=>document.getElementById(id);
  const longDay=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',weekday:'long',month:'long',day:'numeric'});
  async function rpc(fn,args){ const {data,error}=await sb.rpc(fn,args||{}); if(error) throw new Error(/fetch|network/i.test(error.message)?'No connection. Please try again.':error.message); return data; }
  const css=`
  .sh{font-size:14.5px;line-height:1.55;display:grid;gap:14px}.sh h2{font-size:20px;line-height:1.25}.sh h3{font-size:15.5px}.sh p{margin:0}
  .sh .btn{min-height:44px;padding:12px 20px;font-size:14px}.sh .soft{color:#C9CBD3}.sh .dim{color:#A3A8B6;font-size:13px}
  .sh button:focus-visible,.sh input:focus-visible,#shStrip button:focus-visible,#shWeek button:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
  #shStrip{grid-column:1/-1;display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:#211E1A;border:1px solid #7A5C28;border-radius:14px;padding:12px 16px}#shStrip.hide,#shWeek.hide{display:none}#shWeek{order:-1}
  .sh-seg{display:flex;gap:5px;max-width:320px;margin-top:8px}.sh-seg i{flex:1;height:6px;border-radius:9px;background:#4A4335}.sh-seg i.on{background:var(--teal)}
  .sh-list{display:grid;gap:8px}.sh-mod{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;padding:14px 16px!important}.sh-mod>div{flex:1 1 260px;min-width:0}.sh-mod.off{opacity:.72}
  .sh-run{display:grid;grid-template-columns:230px minmax(0,1fr);gap:16px;align-items:start}@media(max-width:820px){.sh-run{grid-template-columns:1fr}}
  .sh-steps{display:grid;gap:6px}.sh button.sh-step{all:unset;box-sizing:border-box;display:flex;gap:11px;align-items:center;min-height:50px;padding:8px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.09);background:#11141D;cursor:pointer}
  .sh button.sh-step[disabled]{cursor:default;opacity:.7}.sh button.sh-step.cur{border-color:var(--gold);background:#211E1A}.sh-step b{display:block;font-size:14px}.sh-step small{color:#A3A8B6;font-size:12.5px}
  .sh-n{flex:0 0 26px;height:26px;border-radius:50%;display:grid;place-items:center;background:#2B3042;font:600 13px 'IBM Plex Mono',monospace}.cur .sh-n{background:var(--gold);color:#10131A}.dn .sh-n{background:var(--teal);color:#10131A}
  .sh-body{padding:22px!important;display:grid;gap:16px}.sh-card{background:var(--card2);border-radius:12px;padding:15px 17px}.sh-card h3{margin-bottom:5px}.sh-card p{color:#DDDCD6;max-width:75ch}
  .sh button.sh-o{all:unset;box-sizing:border-box;cursor:pointer;min-height:46px;padding:11px 14px;border-radius:11px;border:1px solid #3A4052;background:var(--card2);font-size:14px;line-height:1.4;display:block}
  .sh button.sh-o[aria-pressed=true]{border-color:var(--gold);background:#262B3C}.sh button.sh-o.good{border-color:var(--teal);background:#16302F}.sh button.sh-o.bad{border-color:var(--rose);background:#33201F}.sh button.sh-o[disabled]{cursor:default}
  .sh-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:8px}.sh fieldset{border:0;margin:0;padding:0;min-width:0}.sh legend{padding:0;font-weight:600;margin-bottom:8px}
  .sh .good-t{color:#7ADFD0}.sh .bad-t{color:#F5AFA9}
  .sh-mail{background:#F3F1E9;border-radius:14px;padding:16px;display:grid;gap:8px;justify-items:start}.sh .sh-mail button{all:unset;box-sizing:border-box;cursor:pointer;color:#1B1E27;border:2px solid #D3D0C4;border-radius:9px;padding:9px 11px;max-width:100%;overflow-wrap:anywhere}
  .sh .sh-mail button.hit{border-color:#B3392F;background:#FBE3E0}.sh .sh-mail button.ok{border-color:#7A7F8C;background:#E6E4DB}.sh-mail small{display:block;font-size:13px;font-weight:600;color:#9A2B22}.sh-mail .ok small{color:#4B505C}
  .sh-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}.sh-foot{border-top:1px solid var(--line);padding-top:16px}
  .sh label.sh-ck{display:flex;gap:13px;align-items:flex-start;margin:0;background:var(--card2);border-radius:12px;padding:13px 15px;cursor:pointer;text-transform:none;letter-spacing:0;font-size:14px;color:var(--ink)}.sh-ck input{width:21px;height:21px;flex:0 0 21px;margin-top:1px;accent-color:var(--teal)}.sh-ck small{display:block;color:#B4B8C4;font-size:13px}
  .sh label.sh-lb{font-size:14px;letter-spacing:0;text-transform:none;color:var(--ink);font-weight:600;margin:0 0 6px}.sh input[type=text],.sh input[type=email]{max-width:420px;min-height:46px;font-size:15px}
  .sh-msg{padding:12px 15px;border-radius:12px;background:var(--card2)}.sh-tabs{display:flex;flex-wrap:wrap;gap:6px}`;
  function addCss(){ if($id('shCss')) return; const s=document.createElement('style'); s.id='shCss'; s.textContent=css; document.head.appendChild(s); }

  /* on phones the menu sits above the page, so jump to the lesson instead of the top */
  function toTop(){ if(innerWidth<=820) ($id('shMain')||$id('shieldRoot')).scrollIntoView({block:'start'}); else window.scrollTo(0,0); }

  /* ---------- status (one call per page load) ---------- */
  function load(force){
    if(S&&!force) return Promise.resolve(S);
    if(!loading) loading=rpc('training_me').then(d=>{S=d;}).catch(e=>{ if(!S||S.err) S={live:false,err:e.message}; }).then(()=>{loading=null;if(!adm())showNav(S.live);return S;});
    return loading;
  }
  /* staff see the tab only while training is on */
  function showNav(on){
    const nav=$id('nav'); let b=nav.querySelector('[data-v="v-shield"]');
    if(!on){ b?.remove(); return; }
    if(b) return;
    b=document.createElement('button'); b.dataset.v='v-shield'; b.textContent=PAGES['v-shield'][0]; if(view==='v-shield') b.className='on'; b.onclick=()=>go('v-shield');
    nav.querySelector('[data-v="v-punch"]')?.after(b);
  }
  const mods=()=>(S?.modules||[]).filter(m=>C.modules[m.id]).map(m=>({...m,...S.mine[m.id],c:C.modules[m.id]}));
  const todo=()=>mods().filter(m=>['overdue','started','todo'].includes(m.s)).sort((a,b)=>a.due<b.due?-1:1);
  const stepsLeft=m=>m.lessons-m.l.length;

  /* ---------- Time Tracker: reminder + question of the week ---------- */
  async function punch(){
    const strip=$id('shStrip'), box=$id('shWeek'); if(!strip||!me||adm()) return;
    addCss(); await load();
    if(!S.live||S.left_out||S.err){ strip.classList.add('hide'); box.classList.add('hide'); return; }
    const m=todo()[0]; strip.classList.toggle('hide',!m);
    if(m){
      const left=stepsLeft(m), next=m.c.lessons.findIndex((_,i)=>!m.l.includes(i));
      const what=left?`Next: ${m.c.lessons[next].t}, about ${m.c.lessons[next].mins||m.mins||10} minutes.`:m.p?'Only your signature is left.':'Only the quiz is left.';
      strip.innerHTML=`<svg width="30" height="34" viewBox="0 0 34 38" fill="none" stroke="#E3A63E" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M17 2 31 7v11c0 9-6 15-14 18C9 33 3 27 3 18V7Z"/><path d="m11 18.5 4.5 4.5 8-8.5"/></svg>
        <div style="flex:1 1 280px;min-width:0;font-size:13.5px;line-height:1.5"><b style="font-size:14.5px">Bayani Shield: ${esc(m.title)}</b><div style="color:${m.s==='overdue'?'#F5AFA9':'#D8D4C6'}">${esc(what)} ${m.s==='overdue'?'This was due':'Finish by'} ${esc(longDay(m.due))}.</div>
        ${m.lessons>1?`<div class="sh-seg" role="img" aria-label="${m.l.length} of ${m.lessons} lessons done">${Array.from({length:m.lessons},(_,i)=>`<i class="${i<m.l.length?'on':''}"></i>`).join('')}</div>`:''}</div>
        <button type="button" class="btn btn-gold" id="shGo">${m.s==='todo'?'Start training':'Continue training'}</button>`;
      $id('shGo').onclick=()=>{ go('v-shield'); openRun(m.id); };
    }
    paintWeek();
  }
  function paintWeek(){
    const box=$id('shWeek'), q=S.week&&C.weekly[S.week];
    if(!q||(S.week_done&&!wk.res)){ box.classList.add('hide'); return; }
    box.classList.remove('hide');
    box.innerHTML=`<div class="sh" style="gap:10px"><div class="sh-row"><h3>Question of the week</h3><span class="dim">1 minute</span></div><p>${esc(q.q)}</p>
      ${q.o.map((o,i)=>`<button type="button" class="sh-o ${wk.res&&wk.pick===i?(wk.res.ok?'good':'bad'):''}" data-i="${i}" aria-pressed="${wk.pick===i}" ${wk.busy||wk.res?.ok?'disabled':''}>${esc(o)}</button>`).join('')}
      <div aria-live="polite">${wk.err?`<p class="bad-t">${esc(wk.err)}</p>`:wk.res?`<p class="sh-msg ${wk.res.ok?'good-t':'bad-t'}">${wk.res.ok?'Correct.':'Not the safe choice.'} ${wk.res.ok?esc(wk.res.why):'Think again and try another answer.'}</p>`:''}</div></div>`;
    box.querySelectorAll('[data-i]').forEach(b=>b.onclick=async()=>{
      wk={pick:+b.dataset.i,res:null,busy:true}; paintWeek();
      try{ wk.res=await rpc('training_weekly',{p_week:S.week,p_choice:'abc'[wk.pick]}); S.week_done=true; }catch(e){ wk.err=e.message; }
      wk.busy=false; paintWeek();
    });
  }

  /* ---------- the tab ---------- */
  async function init(){
    const h=$id('shieldRoot'); if(!h||!me) return; addCss();
    if(adm()&&tab==='records'){ if(!REP) loadReport(); else paint(); return; }
    if(!S) h.innerHTML='<div class="card muted">Loading…</div>';
    await load(); paint();
  }
  function paint(){
    const h=$id('shieldRoot'); if(!h) return;
    const bar=adm()?`<div class="sh-tabs"><button class="btn ${tab==='records'?'btn-gold':'btn-ghost'}" data-tab="records">Who is covered</button><button class="btn ${tab==='mine'?'btn-gold':'btn-ghost'}" data-tab="mine">My training and preview</button></div>`:'';
    h.innerHTML=`<div class="sh">${bar}<div id="shMain"></div></div>`;
    h.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;run=null;init();});
    if(adm()&&tab==='records') return paintRecords();
    run?paintRun():paintHome();
  }
  const CHIP={done:'Covered',overdue:'Overdue',started:'In progress',todo:'Ready',soon:'Not open yet',skip:'Not needed'};
  function paintHome(){
    const el=$id('shMain'); R.addCss();
    if(S.err){ el.innerHTML=`<div class="card"><p>${esc(adm()&&/function|schema cache/i.test(S.err)?'The training tables are not set up yet. Run bayani-shield-setup.sql in the Supabase SQL Editor, then reload this page.':S.err)}</p></div>`; return; }
    if(!S.live&&!adm()){ el.innerHTML='<div class="card"><p>Training is not open yet.</p></div>'; return; }
    const ms=mods().filter(m=>m.s!=='skip'), prev=adm()&&!S.live;
    el.innerHTML=`<div class="sh">${prev?'<p class="sh-msg" style="color:#F0C878">Preview: staff can\'t see this yet, and nothing you do here is saved.</p>':''}
      <p class="soft">Short lessons that keep our clients, their patients and you safe. Use <b>${TRAIN}</b> on your timer while you train.</p>
      <div class="sh-list">${ms.map(m=>{const off=m.s==='soon'&&!adm();return `<div class="card sh-mod ${off?'off':''}"><div><h3>${esc(m.title)}</h3><p class="soft">${esc(m.c.sub)}</p><p class="dim">${m.s==='done'?`Finished ${esc(day(m.g||m.p))} with ${m.sc} of ${m.n}`:m.s==='soon'?`Opens ${esc(day(m.opens))}`:`About ${m.c.mins} minutes, due ${esc(day(m.due))}`}</p></div>
        <span class="sr-pill t-${m.s}">${CHIP[m.s]}</span>${off?'':`<button type="button" class="btn ${m.s==='done'||m.s==='soon'?'btn-ghost':'btn-gold'}" data-run="${m.id}">${m.s==='done'?'Review':m.s==='soon'?'Preview':m.s==='todo'?'Start':'Continue'}</button>`}${m.g?`<button type="button" class="btn btn-ghost" data-cert="${m.id}">Certificate</button>`:''}</div>`;}).join('')}</div></div>`;
    el.querySelectorAll('[data-run]').forEach(b=>b.onclick=()=>openRun(b.dataset.run));
    el.querySelectorAll('[data-cert]').forEach(b=>b.onclick=()=>cert(b.dataset.cert));
  }
  async function openRun(id){
    addCss(); await load(); tab='mine';
    const m=mods().find(x=>x.id===id); if(!m) return paint();
    const lessons=new Set(m.l), done=m.s==='done', first=m.c.lessons.findIndex((_,i)=>!lessons.has(i));
    run={id,m,lessons,passed:!!m.p,signed:!!m.g,step:done?0:first>=0?first:m.p?m.lessons+1:m.lessons,prac:{},a:{},res:null,name:'',busy:false,err:''};
    paint(); toTop();
  }
  const steps=()=>[...run.m.c.lessons.map(l=>({t:l.t,d:l.sub||'Lesson'})),{t:'Quiz',d:run.m.n+' questions'},...(run.m.ack?[{t:'Sign',d:'Acknowledgment'}]:[])];
  const canOpen=i=>{ const L=run.m.lessons; if(i<L) return i===0||run.lessons.has(i)||run.lessons.has(i-1); if(i===L) return run.lessons.size>=L; return run.passed; };
  function timerNote(){
    if(adm()||!curShift||!curEntry||curEntry.activity===TRAIN) return '';
    return `<div class="sh-msg sh-row" style="color:#F0C878"><span>Your timer is on <b>${esc(curEntry.activity)}</b>. Switch to <b>${TRAIN}</b> before you continue.</span><button type="button" class="btn btn-ghost" id="shTimer">Go to Time Tracker</button></div>`;
  }
  function paintRun(focus){
    const el=$id('shMain'); if(!el||!run) return;
    const L=run.m.lessons, st=steps(), i=run.step, isDone=k=>k<L?run.lessons.has(k):k===L?run.passed:run.signed;
    el.innerHTML=`<div class="sh"><div class="sh-row"><div><h2>${esc(run.m.title)}</h2>${adm()&&(!S.live||run.m.opens>S.today)?'<p class="dim">Preview. Nothing is saved.</p>':''}</div><button type="button" class="btn btn-ghost" id="shBack">All lessons</button></div>${timerNote()}
      <div class="sh-run"><nav class="sh-steps" aria-label="Course steps">${st.map((s,k)=>`<button type="button" class="sh-step ${k===i?'cur':''} ${isDone(k)?'dn':''}" data-s="${k}" ${k===i?'aria-current="step"':''} ${canOpen(k)?'':'disabled'}><span class="sh-n">${isDone(k)?'✓':k+1}</span><span><b>${esc(s.t)}</b><small>${isDone(k)?'Done':esc(s.d)}</small></span></button>`).join('')}</nav>
      <section class="card sh-body" id="shBody">${i<L?lessonHtml(run.m.c.lessons[i],i):i===L?quizHtml():signHtml()}</section></div></div>`;
    $id('shBack').onclick=()=>{run=null;paint();};
    if($id('shTimer')) $id('shTimer').onclick=()=>go('v-punch');
    el.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{run.step=+b.dataset.s;run.err='';paintRun(true);});
    i<L?wireLesson(run.m.c.lessons[i],i):i===L?wireQuiz():wireSign();
    if(focus){ const h=$id('shBody').querySelector('h2'); if(h){ h.tabIndex=-1; h.style.outline='none'; h.focus({preventScroll:true}); } toTop(); }
  }
  const foot=(hint,label,ok)=>`<div class="sh-row sh-foot"><span class="dim" style="flex:1 1 200px" id="shHint">${esc(hint)}</span><button type="button" class="btn btn-gold" id="shNext" ${ok&&!run.busy?'':'disabled'}>${run.busy?'Saving…':esc(label)}</button></div><p class="bad-t" role="alert">${esc(run.err||'')}</p>`;

  /* ---------- lessons (cards are our own content, so <b> and <br> are allowed) ---------- */
  function pracState(l,i){
    const p=l.practice; if(!p) return {ok:true}; const v=run.prac[i]||(run.prac[i]={});
    if(p.kind==='flags'){ const t=p.items.filter(x=>x[1]).length,f=p.items.filter((x,k)=>x[1]&&v[k]).length; return {ok:f===t,h:`${f} of ${t} warning signs found`}; }
    if(p.kind==='sort'){ const n=Object.keys(v).length; return {ok:n===p.items.length,h:`${n} of ${p.items.length} answered`}; }
    const n=p.items.filter((_,k)=>v[k]).length; return {ok:n===p.items.length,h:`${n} of ${p.items.length} ticked. If you need help with one, message Sir Rendy.`};
  }
  function lessonHtml(l,i){
    const p=l.practice, v=run.prac[i]||{}, done=run.lessons.has(i), ps=pracState(l,i);
    let ph='';
    if(p){ ph=`<div style="display:grid;gap:10px"><div><h3>${esc(p.h)}</h3><p class="soft">${esc(p.p)}</p></div>`;
      if(p.kind==='flags') ph+=`<div class="sh-mail">${p.items.map((x,k)=>`<button type="button" data-p="${k}" class="${v[k]?(x[1]?'hit':'ok'):''}" aria-pressed="${!!v[k]}">${esc(x[0])}${v[k]?`<small>${esc(x[2])}</small>`:''}</button>`).join('')}</div>`;
      else if(p.kind==='sort') ph+=p.items.map((x,k)=>{const a=v[k],has=a!==undefined,ok=has&&(+a===x[1]);return `<div class="sh-card sh-row"><div style="flex:1 1 260px;min-width:0"><b>${esc(x[0])}</b>${has?`<p class="${ok?'good-t':'bad-t'}">${ok?'Right.':'Not quite.'} ${esc(x[2])}</p>`:''}</div><div style="display:flex;gap:8px">${[[1,'Protected'],[0,'Not protected']].map(([z,t])=>`<button type="button" class="sh-o ${a===z?(ok?'good':'bad'):''}" data-p="${k}" data-v="${z}" aria-pressed="${a===z}">${t}</button>`).join('')}</div></div>`;}).join('');
      else ph+=p.items.map((x,k)=>`<label class="sh-ck"><input type="checkbox" data-p="${k}" ${v[k]?'checked':''}><span><b>${esc(x[0])}</b><small>${esc(x[1])}</small></span></label>`).join('');
      ph+='</div>'; }
    const next=i+1<run.m.lessons?'Next: '+run.m.c.lessons[i+1].t:'Next: Quiz';
    return `<h2>${esc(l.t)}</h2>${l.cards.map(c=>`<div class="sh-card"><h3>${c[0]}</h3><p>${c[1]}</p></div>`).join('')}${ph}${foot(done?'':ps.h||'',next,done||ps.ok)}`;
  }
  function wireLesson(l,i){
    const p=l.practice, v=run.prac[i]||(run.prac[i]={});
    document.querySelectorAll('#shBody [data-p]').forEach(b=>{ const k=+b.dataset.p;
      const upd=()=>{ const y=scrollY; paintRun(); scrollTo(0,y); const same=document.querySelector(`#shBody [data-p="${k}"]${b.dataset.v!==undefined?`[data-v="${b.dataset.v}"]`:''}`); same?.focus({preventScroll:true}); };
      if(p.kind==='check') b.onchange=()=>{v[k]=b.checked;upd();}; else b.onclick=()=>{ if(p.kind==='flags') v[k]=!v[k]; else v[k]=+b.dataset.v; upd(); }; });
    $id('shNext').onclick=async()=>{
      if(!run.lessons.has(i)){ run.busy=true;run.err='';paintRun();
        try{ await rpc('training_lesson_done',{p_module:run.id,p_lesson:i}); run.lessons.add(i); S.mine[run.id].l=[...run.lessons]; if(S.mine[run.id].s==='todo'&&S.live) S.mine[run.id].s='started'; }
        catch(e){ run.busy=false; run.err=e.message; paintRun(); return; } run.busy=false; }
      run.step=i+1; paintRun(true);
    };
  }

  /* ---------- quiz ---------- */
  function quizHtml(){
    const q=run.m.c.quiz, n=Object.keys(run.a).length, r=run.res;
    return `<div><h2>Quiz</h2><p class="soft">Get ${run.m.pass} of ${run.m.n} right to pass. You can retake it as many times as you need.</p></div>
      ${r?`<p class="sh-msg ${r.passed?'good-t':'bad-t'}" role="status"><b>${r.passed?'You passed':'Not yet'}: ${r.score} of ${r.n}.</b> ${r.passed?'':'Read the notes below, then try again.'}</p>`:''}
      ${q.map((x,k)=>{const z=r?.results[x.id];return `<fieldset><legend>${k+1}. ${esc(x.q)}</legend><div class="sh-opts">${x.o.map((o,j)=>{const on=run.a[x.id]==='abc'[j];return `<button type="button" class="sh-o ${on&&z?(z.ok?'good':'bad'):''}" data-q="${esc(x.id)}" data-o="${'abc'[j]}" aria-pressed="${on}" ${r?'disabled':''}>${esc(o)}</button>`;}).join('')}</div>${z?`<p class="${z.ok?'good-t':'bad-t'}" style="margin-top:7px;font-size:13.5px">${z.ok?'Right.':'Not quite.'} ${esc(z.why)}</p>`:''}</fieldset>`;}).join('')}
      ${foot(r?'':`${n} of ${q.length} answered`,r?(r.passed||run.passed?(run.m.ack&&!run.signed?'Next: Sign':'Finish'):'Try again'):'Check my answers',r||n===q.length)}`;
  }
  function wireQuiz(){
    document.querySelectorAll('#shBody [data-q]').forEach(b=>b.onclick=()=>{ run.a[b.dataset.q]=b.dataset.o; const y=scrollY; paintRun(); scrollTo(0,y); document.querySelector(`#shBody [data-q="${b.dataset.q}"][data-o="${b.dataset.o}"]`)?.focus({preventScroll:true}); });
    $id('shNext').onclick=async()=>{
      if(run.res){ if(run.res.passed||run.passed){ if(run.m.ack&&!run.signed){run.step++;paintRun(true);} else {run=null;paint();toTop();} } else {run.res=null;run.a={};paintRun(true);} return; }
      run.busy=true;run.err='';{const y=scrollY;paintRun();scrollTo(0,y);}
      try{ run.res=await rpc('training_grade',{p_module:run.id,p_answers:run.a}); if(run.res.passed) run.passed=true; if(!run.res.preview) await load(true); }
      catch(e){ run.err=e.message; }
      run.busy=false; paintRun(!run.err);
    };
  }

  /* ---------- signature + certificate ---------- */
  function signHtml(){
    if(run.signed) return `<div style="display:grid;gap:12px;justify-items:start"><h2>You're covered for 2027</h2><p class="soft">Your score, date and signature are saved. Your next lesson opens next month.</p><div class="sh-row">${S.mine[run.id]?.g?'<button type="button" class="btn btn-gold" id="shCert">Download my certificate</button>':''}<button type="button" class="btn btn-ghost" id="shEnd">Done</button></div></div>`;
    return `<h2>Sign your acknowledgment</h2><ul style="margin:0;padding-left:20px;display:grid;gap:7px;color:#DDDCD6">${run.m.ack.split('\n').map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      <div><label class="sh-lb" for="shName">Type your full name to sign: ${esc(me.full_name)}</label><input type="text" id="shName" autocomplete="off" maxlength="120" value="${esc(run.name)}"></div>${foot('The date and these exact words are saved with your name.','Sign and finish',run.name.trim().length>3)}`;
  }
  function wireSign(){
    if($id('shCert')) $id('shCert').onclick=()=>cert(run.id);
    if($id('shEnd')) $id('shEnd').onclick=()=>{run=null;paint();};
    const n=$id('shName'); if(!n) return;
    n.oninput=()=>{run.name=n.value;$id('shNext').disabled=n.value.trim().length<4;};
    $id('shNext').onclick=async()=>{ run.busy=true;run.err='';paintRun();
      try{ const r=await rpc('training_sign',{p_module:run.id,p_name:run.name}); run.signed=true; if(!r.preview) await load(true); }catch(e){run.err=e.message;}
      run.busy=false;paintRun(!run.err); };
  }
  function cert(id){
    const m=mods().find(x=>x.id===id); if(!m?.g) return;
    const w=window.open('','_blank'); if(!w){ alert('Please allow pop-ups for this site, then try again.'); return; }
    const full=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'long',day:'numeric',year:'numeric'});
    w.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Bayani Shield certificate - ${esc(me.full_name)}</title><style>@page{size:A4 landscape;margin:0}body{margin:0;font:16px/1.6 Arial,sans-serif;color:#1B1E27}main{box-sizing:border-box;width:297mm;height:209mm;padding:24mm 28mm;display:flex;flex-direction:column;justify-content:center;border:6mm solid #151824}h1{font-size:40px;margin:26px 0 4px}h2{font-size:22px;margin:0;color:#8A5A0B}ul{margin:18px 0;padding-left:20px;font-size:14px}</style></head><body><main><h2>SMB Virtual Staffing</h2><p style="margin:0">Certificate of training completion</p><h1>${esc(me.full_name)}</h1><p style="margin:0">completed the <b>Bayani Shield ${esc(m.title.toLowerCase())}</b> (cybersecurity, HIPAA and digital hygiene) with a score of ${m.sc} of ${m.n}, and signed this acknowledgment on ${esc(full(m.g))}:</p><ul>${m.ack.split('\n').map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p style="font-size:13px;color:#555;margin:0">Internal training record of SMB Virtual Staffing. Electronically signed in the SMB VS Portal.</p></main></body></html>`);
    w.document.close(); w.focus(); setTimeout(()=>w.print(),400);
  }

  /* ---------- admin ---------- */
  async function loadReport(){ note=''; const h=$id('shieldRoot'); if(!REP) h.innerHTML='<div class="card muted">Loading…</div>';
    try{ const r=await rpc('training_report'); REP=r; ui=ui||R.defaults(r); }catch(e){ REP={err:e.message}; } paint(); }
  function say(t,bad){ note=t; const n=$id('shNote'); if(n){ n.textContent=t; n.className=bad?'bad-t':'good-t'; } }
  function paintRecords(){
    const el=$id('shMain');
    if(REP.err){ const setup=/function|schema cache/i.test(REP.err); el.innerHTML=`<div class="card sh"><p>${setup?'The training tables are not set up yet. Run <b>bayani-shield-setup.sql</b> in the Supabase SQL Editor, then press Refresh.':esc(REP.err)}</p><div><button class="btn btn-ghost" id="shRef">Refresh</button></div></div>`; REP=null; $id('shRef').onclick=loadReport; return; }
    const on=REP.live, v=REP.viewers||[];
    el.innerHTML=`<div class="sh">
      <div class="card sh-row" style="padding:15px 18px"><div style="flex:1 1 300px;min-width:0"><h3>${on?'Training is on':'Training is off'}</h3><p class="soft">${on?'Staff see the Bayani Shield tab, reminders and the question of the week.':'Staff see nothing yet. Open "My training and preview" to go through it first.'}</p></div><button class="btn ${on?'btn-ghost':'btn-gold'}" id="shLive">${on?'Turn off':'Turn on for all staff'}</button></div>
      <p id="shNote" role="status" class="good-t">${esc(note)}</p><div id="shRep"></div>
      <div class="card" style="padding:16px 18px"><div class="sh" style="gap:10px"><div><h3>View-only access</h3><p class="soft">For Corbin or a client reviewer. They see these records only, with no payroll, time logs or other tabs.</p></div>
        ${v.map(x=>`<div class="sh-card sh-row"><div style="min-width:0"><b>${esc(x.name)}</b><p class="dim" style="overflow-wrap:anywhere">${esc(x.email)}, ${x.active?(x.last_seen?'last opened '+esc(new Date(x.last_seen).toLocaleDateString('en-US',{month:'short',day:'numeric'})):'not opened yet'):'turned off'}</p></div><div class="sh-tabs"><button class="btn ${x.active?'btn-ghost':'btn-gold'}" data-von="${esc(x.email)}" data-to="${!x.active}">${x.active?'Turn off access':'Turn on access'}</button><button class="btn btn-ghost" data-vpw="${esc(x.email)}" data-nm="${esc(x.name)}">New password</button></div></div>`).join('')}
        <form id="shVForm" class="sh-row" style="justify-content:flex-start;align-items:flex-end"><div style="flex:0 1 200px"><label class="sh-lb" for="shVn">Name</label><input type="text" id="shVn" value="${v.length?'':'Corbin'}" required maxlength="80"></div><div style="flex:1 1 240px;max-width:340px"><label class="sh-lb" for="shVe">Email</label><input type="email" id="shVe" required maxlength="160"></div><button class="btn btn-gold">Give access</button></form>
        <div id="shVOut"></div></div></div>
      ${REP.left_out?.length?`<div class="card" style="padding:14px 18px"><h3>Left out of the list</h3><div class="sh-tabs" style="margin-top:8px">${REP.left_out.map(p=>`<button class="btn btn-ghost" data-back="${p.id}">Put back ${esc(p.name)}</button>`).join('')}</div></div>`:''}
      <div class="sh-row dim"><span>Last refreshed ${esc(new Date(REP.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))}. Loads only when you press Refresh.</span><button class="btn btn-ghost" id="shRef">Refresh</button></div></div>`;
    R.render($id('shRep'),REP,ui,{
      actions:(m,n)=>{ const k=n.overdue||n.open; return k&&m.opens<=REP.today&&on?`<button type="button" class="btn btn-gold" id="shRemind" data-od="${n.overdue?1:0}">Remind ${k} ${n.overdue?'overdue':'not finished'} by Slack DM</button>`:''; },
      rowAction:p=>`<button type="button" class="btn btn-ghost" style="min-height:34px;padding:7px 10px;font-size:12.5px" data-out="${p.id}" data-nm="${esc(p.name)}">Leave out</button>`,
      wire:(box,m)=>{ const b=$id('shRemind'); if(b) b.onclick=()=>remind(b,m);
        box.querySelectorAll('[data-out]').forEach(x=>x.onclick=()=>{ if(confirm(`Leave ${x.dataset.nm} out of the training list? Use this for test accounts only. You can put them back later.`)) set({leave_out:x.dataset.out}); }); } });
    $id('shRef').onclick=loadReport;
    $id('shLive').onclick=()=>{ if(confirm(on?'Turn training off? Staff will stop seeing it. Records are kept.':'Turn training on for all staff now? They will see the tab and a reminder on their Time Tracker.')) set({live:!on}); };
    el.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>set({put_back:b.dataset.back}));
    el.querySelectorAll('[data-von]').forEach(b=>b.onclick=async()=>{ b.disabled=true; try{ await rpc('training_viewer_active',{p_email:b.dataset.von,p_on:b.dataset.to==='true'}); await loadReport(); }catch(e){ say(e.message,true); b.disabled=false; } });
    el.querySelectorAll('[data-vpw]').forEach(b=>b.onclick=()=>{ if(confirm(`Make a new password for ${b.dataset.nm}? The old one stops working.`)) give(b.dataset.vpw,b.dataset.nm); });
    $id('shVForm').onsubmit=e=>{ e.preventDefault(); const em=$id('shVe').value.trim().toLowerCase(); if(v.some(x=>x.email===em)&&!confirm('This person already has access. Make a new password?')) return; give(em,$id('shVn').value); };
  }
  async function set(p){ try{ await rpc('training_set',{p}); S=null; await loadReport(); }catch(e){ say(e.message,true); } }
  async function give(email,name){
    try{ const r=await rpc('training_viewer_save',{p_email:email,p_name:name}); await loadReport();
      const link=new URL('training-records.html',location.href.split(/[?#]/)[0]).href;
      $id('shVOut').innerHTML=`<div class="sh-card"><p><b>Send these to ${esc(name)}. The password is shown only once.</b></p><p style="overflow-wrap:anywhere">Page: ${esc(link)}<br>Email: ${esc(r.email)}<br>Password: <span class="mono">${esc(r.password)}</span></p></div>`;
      $id('shVOut').scrollIntoView({block:'center'}); }catch(e){ say(e.message,true); }
  }
  async function remind(b,m){
    b.disabled=true; b.textContent='Sending…';
    try{ const r=await api('/api/training/remind',{method:'POST',body:JSON.stringify({module:m.id,overdue_only:b.dataset.od==='1'})});
      say(`Sent ${r.sent} private ${r.sent===1?'message':'messages'}.${r.already?` ${r.already} already got one today.`:''}${r.missed.length?` Not reached: ${r.missed.join(', ')}.`:''}`,!!r.missed.length); }
    catch(e){ say(e.message,true); }
    b.textContent='Done for today';
  }
  window.Shield={init,punch,get live(){return !!S?.live;}};
  if(typeof me!=='undefined'&&me){ if(view==='v-punch') punch(); else if(view==='v-shield') init(); } // the portal finished signing in before this file loaded
})();
