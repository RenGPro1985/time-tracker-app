/* Bayani Shield records table. Used by the admin tab (training.js) and the view-only page (training-records.html).
   Draws only what it is given. It never calls the network. */
window.ShieldReport=(function(){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const LABEL={done:'Covered',overdue:'Overdue',started:'In progress',todo:'Not started',soon:'Not open yet',skip:'Not needed'};
  const ORDER=['done','started','todo','overdue'];
  const day=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'}):'–';
  const css=`
  .sr{font-size:14px;line-height:1.5}.sr *{box-sizing:border-box}
  .sr-card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin-bottom:12px}
  .sr-top{display:flex;flex-wrap:wrap;gap:16px 36px;align-items:center}
  .sr-big{font:700 26px/1.2 'Space Grotesk',sans-serif}
  .sr-bar{display:flex;gap:3px;margin-top:12px}.sr-bar i{flex:1;height:11px;border-radius:4px}
  .sr-key{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:9px;font-size:13px;color:#C9CBD3}.sr-key i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}
  .c-done{background:#3FBFAE}.c-started{background:#E3A63E}.c-todo{background:#6B7183}.c-overdue{background:#E2685F}
  .sr-act{flex:1 1 240px;display:flex;flex-direction:column;gap:8px}
  .sr-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding-bottom:8px}
  .sr-fil{display:flex;flex-wrap:wrap;gap:6px}
  .sr button.sr-f{all:unset;box-sizing:border-box;cursor:pointer;min-height:38px;padding:8px 13px;border-radius:10px;border:1px solid #3A4052;background:var(--card2);font-size:13px;font-weight:600}
  .sr button.sr-f[aria-pressed=true]{border-color:var(--gold);background:#211E1A}.sr button:focus-visible,.sr select:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
  .sr label.sr-l{display:flex;align-items:center;gap:8px;margin:0;font-size:13px;letter-spacing:0;text-transform:none;color:#C9CBD3}.sr select{width:auto;max-width:100%;min-height:38px;font-size:13px}
  .sr-wrap{overflow-x:auto}.sr table{min-width:760px;width:100%;border-collapse:collapse}
  .sr th,.sr td{text-align:left;padding:11px 10px;font-size:13.5px;border-bottom:1px solid var(--line);letter-spacing:0;text-transform:none;white-space:nowrap}
  .sr thead th{font-size:12.5px;color:#A3A8B6;font-weight:600}.sr tbody th{font-weight:600;color:var(--ink);white-space:normal;min-width:150px}
  .sr-pill{display:inline-block;border-radius:99px;padding:3px 10px;font-size:12.5px;font-weight:600}
  .t-done{background:#16302F;color:#7ADFD0}.t-started{background:#33291A;color:#F0C878}.t-todo,.t-soon,.t-skip{background:#262B3C;color:#D0D3DC}.t-overdue{background:#3A2020;color:#F5AFA9}
  .sr .ok{color:#7ADFD0}.sr .no{color:#A3A8B6}.sr-foot{color:#A3A8B6;font-size:13px}`;
  function addCss(){ if(document.getElementById('srCss')) return; const s=document.createElement('style'); s.id='srCss'; s.textContent=css; document.head.appendChild(s); }

  const cell=v=>{ let s=String(v??''); if(/^[=+\-@\t\r]/.test(s)) s="'"+s; return '"'+s.replace(/"/g,'""')+'"'; };
  function csv(r){
    const out=[['Name','Client','Course','Status','Due','Lessons done','Quiz tries','Best score','Questions','Passed on','Signed on','Weekly questions answered'].map(cell).join(',')];
    [...r.rows,...(r.past||[])].forEach(p=>r.modules.forEach(m=>{ const x=p.m[m.id]; if(!x) return;
      out.push([p.name,p.client||'',m.title,LABEL[x.s]||x.s,x.due||'',x.l.length+' of '+m.lessons,x.a,x.sc??'',m.n,x.p||'',m.ack?(x.g||''):'Not needed',p.w?p.w[0]+' of '+r.weeks:''].map(cell).join(',')); }));
    return '\ufeff'+out.join('\r\n');
  }
  function download(r){
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv(r)],{type:'text/csv'}));
    a.download='Bayani Shield training records '+r.today+'.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }
  /* ui = {module, status, client}; opts = {actions(html), rowAction(p)->html, onChange()} */
  function defaults(r){ const open=r.modules.filter(m=>m.opens<=r.today); const core=open.find(m=>m.kind==='core')||r.modules[0]; return {module:core?.id,status:'all',client:''}; }
  function render(el,r,ui,opts={}){
    addCss();
    const m=r.modules.find(x=>x.id===ui.module)||r.modules[0];
    if(!m){ el.innerHTML='<div class="sr"><div class="sr-card">No courses are set up yet.</div></div>'; return; }
    const st=p=>p.m[m.id]?.s||'todo';
    const need=r.rows.filter(p=>st(p)!=='skip'), n=k=>need.filter(p=>st(p)===k).length;
    const soon=m.opens>r.today;
    const names=(window.SHIELD_CONTENT?.modules?.[m.id]?.lessons||[]).map(l=>l.t);
    const cols=m.kind==='core'?(names.length===m.lessons?names:Array.from({length:m.lessons},(_,i)=>'Lesson '+(i+1))):['Lesson'];
    const list=need.filter(p=>(ui.status==='all'||st(p)===ui.status)&&(!ui.client||p.client===ui.client));
    const clients=[...new Set(r.rows.map(p=>p.client).filter(Boolean))].sort();
    el.innerHTML=`<div class="sr">
      <div class="sr-card sr-top"><div style="flex:1 1 320px;min-width:0"><div class="sr-big">${soon?`Opens ${esc(day(m.opens))}`:`${n('done')} of ${need.length} people covered`}</div>
        <div class="sr-bar" role="img" aria-label="${ORDER.map(k=>n(k)+' '+LABEL[k].toLowerCase()).join(', ')}">${ORDER.map(k=>`<i class="c-${k}"></i>`.repeat(n(k))).join('')||'<i class="c-todo"></i>'}</div>
        <div class="sr-key">${ORDER.map(k=>`<span><i class="c-${k}"></i>${LABEL[k]} ${n(k)}</span>`).join('')}</div></div>
        <div class="sr-act">${opts.actions?opts.actions(m,{overdue:n('overdue'),open:n('overdue')+n('started')+n('todo')}):''}<button type="button" class="btn btn-ghost" data-sr="csv">Download training records</button></div></div>
      <div class="sr-card"><div class="sr-tools"><div class="sr-fil" role="group" aria-label="Filter by status">${[['all','All '+need.length],...ORDER.map(k=>[k,LABEL[k]+' '+n(k)])].map(([k,t])=>`<button type="button" class="sr-f" data-st="${k}" aria-pressed="${ui.status===k}">${t}</button>`).join('')}</div>
        <div class="sr-fil"><label class="sr-l">Course <select data-sr="mod">${r.modules.map(x=>`<option value="${esc(x.id)}" ${x.id===m.id?'selected':''}>${esc((x.kind==='core'?'':day(x.opens).split(' ')[0]+': ')+x.title)}</option>`).join('')}</select></label>
        <label class="sr-l">Client <select data-sr="cl"><option value="">All clients</option>${clients.map(c=>`<option ${c===ui.client?'selected':''}>${esc(c)}</option>`).join('')}</select></label></div></div>
        <div class="sr-wrap"><table><thead><tr><th scope="col">Name</th><th scope="col">Client</th>${cols.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}<th scope="col">Quiz</th>${m.ack?'<th scope="col">Signed</th>':'<th scope="col">Passed</th>'}<th scope="col">Weekly</th><th scope="col">Status</th>${opts.rowAction?'<th scope="col"><span style="position:absolute;clip-path:inset(50%)">Options</span></th>':''}</tr></thead><tbody>
        ${list.map(p=>{const x=p.m[m.id],s=st(p);return `<tr><th scope="row">${esc(p.name)}</th><td>${esc(p.client||'–')}</td>${cols.map((_,i)=>`<td class="${x.l.includes(i)?'ok':'no'}">${x.l.includes(i)?'Done':'Not yet'}</td>`).join('')}<td class="mono">${x.sc==null?'–':x.sc+'/'+m.n}</td><td class="mono">${day(m.ack?x.g:x.p)}</td><td class="mono">${p.w[0]}/${r.weeks}</td><td><span class="sr-pill t-${s}">${LABEL[s]}</span></td>${opts.rowAction?`<td>${opts.rowAction(p)}</td>`:''}</tr>`;}).join('')||`<tr><td colspan="12">No one matches these filters.</td></tr>`}
        </tbody></table></div></div></div>`;
    const redraw=()=>{ render(el,r,ui,opts); opts.onChange?.(); };
    el.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{ui.status=b.dataset.st;redraw();el.querySelector(`[data-st="${ui.status}"]`)?.focus();});
    el.querySelector('[data-sr=mod]').onchange=e=>{ui.module=e.target.value;ui.status='all';redraw();};
    el.querySelector('[data-sr=cl]').onchange=e=>{ui.client=e.target.value;redraw();};
    el.querySelector('[data-sr=csv]').onclick=()=>download(r);
    opts.wire?.(el,m);
  }
  return {render,defaults,csv,esc,day,addCss};
})();
