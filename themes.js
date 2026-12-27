/* ============================================================
   Staff themes (2026-12-27, Rendy). Staff view only; admins always see the original look.
   The choice is saved in this browser (no Supabase use). The original look is the page's own
   CSS, untouched: other themes are extra rules on top, removed when the original is picked.
   Green = working/OK, gold = breaks/warnings, red = problems. That never changes.
   ============================================================ */
(function(){
  const T=[
    {id:'puyat',name:'Bayaning Puyat',note:'The original look.',sw:['#0B0D12','#151824','#E3A63E']},
    {id:'karagatan',name:'Karagatan',note:'Deep navy with sea blue.',bg:'#071521',side:'#091B2A',card:'#0E2436',card2:'#15314A',ink:'#EDF6FC',muted:'#9DB6C9',accent:'#5BB8F0',on:'#06182A',rose:'#F08A82'},
    {id:'kape',name:'Kape',note:'Warm brown, softer late in a shift.',bg:'#17100C',side:'#1C1410',card:'#261B15',card2:'#33251D',ink:'#F6EBDD',muted:'#C2AC99',accent:'#E0A26A',on:'#20130A',rose:'#F08A82'},
    {id:'ube',name:'Ube',note:'Purple, the playful one.',bg:'#130D20',side:'#180F28',card:'#211636',card2:'#2D1F49',ink:'#F4EEFC',muted:'#B7A8CF',accent:'#B792F2',on:'#170B2B',rose:'#F08A82'},
    {id:'linaw',name:'Linaw',note:'High contrast, easier to read.',bg:'#000000',side:'#000000',card:'#0B0B0B',card2:'#1C1C1C',ink:'#FFFFFF',muted:'#E0E0E0',accent:'#FFD23F',on:'#000000',line:'rgba(255,255,255,.5)',gold:'#FFD23F',teal:'#5FE3CF',rose:'#FF9A92'},
    {id:'umaga',name:'Umaga',note:'Light, for bright rooms.',light:1,bg:'#EEF2F6',side:'#FFFFFF',card:'#FFFFFF',card2:'#E9EEF4',ink:'#17202C',muted:'#4C5A6B',accent:'#1F5FBF',on:'#FFFFFF',line:'rgba(23,32,44,.17)',gold:'#805000',teal:'#0A6557',rose:'#AE2E26',slate:'#55606F'}
  ];
  const key=()=>'smbTheme:'+me.id, get=()=>{ try{ return localStorage.getItem(key())||'puyat'; }catch(_){ return 'puyat'; } };
  const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const lum=c=>{ const [r,g,b]=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4); return .2126*r+.7152*g+.0722*b; };
  const con=(a,b)=>{ const x=lum(a),y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
  const isWhite=c=>c.every(v=>v>=254);
  const RGB=/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)|#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi;
  const parse=(m,r,g,b,a)=>m[0]==='#'?[hex(m.length===4?'#'+[...m.slice(1)].map(x=>x+x).join(''):m),1]:[[+r,+g,+b],a===undefined?1:parseFloat(a)];
  let t=null, tag=null, watch=null;

  /* one CSS value, re-coloured for the theme */
  function text(v){ return !t.light?v:v.replace(RGB,(m,...g)=>{ let [c]=parse(m,...g); if(isWhite(c)) return m; const b=hex(t.card2); let n=0; while(con(c,b)<5.8&&n++<40) c=c.map(x=>Math.round(x*.93)); return `rgb(${c})`; }); }
  function paint(v){ return v.includes('gradient(')||v.includes('color-mix')&&!t.light?v:v.replace(RGB,(m,...g)=>{ const [c,a]=parse(m,...g);
    if(a<1) return t.light&&isWhite(c)?`rgba(23,32,44,${Math.min(1,a*1.3).toFixed(3)})`:m;
    return lum(c)<.05&&!c.every(x=>x<8)?t.card2:m; }); }
  function edge(v){ return !t.light?v:v.replace(RGB,(m,...g)=>{ const [c,a]=parse(m,...g); return a<1&&isWhite(c)?`rgba(23,32,44,${Math.min(1,a*2).toFixed(3)})`:m; }); }
  const FILLED=/^var\(--(gold|teal|rose|slate)\)$/;
  function decls(css){
    const out=[], ds=css.split(/;(?![^(]*\))/).map(d=>{ const i=d.indexOf(':'); return i<0?null:[d.slice(0,i).trim(),d.slice(i+1).trim()]; }).filter(Boolean);
    const filled=ds.some(([p,v])=>/^background(-color)?$/.test(p)&&FILLED.test(v.replace(/\s*!important/,'')));
    for(const [p,v] of ds){
      if(p==='color'||p==='fill') out.push(p+':'+(t.light&&filled&&/rgb|#/.test(v)?'#fff':text(v)));
      else if(/^background(-color|-image)?$/.test(p)) out.push(p+':'+paint(v));
      else if(/^(border|outline|box-shadow)/.test(p)&&/color|rgb|#|var|solid|shadow/.test(p+v)) out.push(p+':'+edge(v));
    }
    return out;
  }
  const SKIP=/#cts|\.cts|#ttOverlay|:root|\.sh-cert|\.sh-print|\.dv-swatch|\.th-/;
  const pre=s=>s.split(/,(?![^(]*\))/).map(x=>':where(html[data-theme]) '+x.trim()).join(',');
  function walk(rules){ let o=''; for(const r of rules){
    if(r instanceof CSSStyleRule){ if(SKIP.test(r.selectorText)) continue; const d=decls(r.style.cssText); if(d.length) o+=pre(r.selectorText)+'{'+d.join(';')+'}\n'; }
    else if(r instanceof CSSMediaRule&&!/print/.test(r.conditionText)){ const i=walk(r.cssRules); if(i) o+=`@media ${r.conditionText}{${i}}\n`; } } return o; }
  /* colours written straight into style="…" by the page's own scripts */
  let inlineSet=null;
  function inline(){
    if(!t.light) return '';
    if(!inlineSet){ inlineSet=new Set(); const src=document.body.innerHTML; for(const m of src.matchAll(/(?:^|[;"'\s`])((?:color|background):#[0-9a-fA-F]{3,6})\b/g)) inlineSet.add(m[1]); }
    let o=''; for(const d of inlineSet){ const [p,v]=d.split(':'), n=p==='color'?text(v):paint(v); if(n!==v) o+=['^="','*=";','*="; ','*=" '].map(k=>`html[data-theme] [style${k}${d}"]`).join(',')+`{${p}:${n}!important}\n`; }
    return o+`html[data-theme] [style*="background:var(--gold);color:#"],html[data-theme] [style*="background:var(--teal);color:#"],html[data-theme] [style*="background:var(--rose);color:#"]{color:#fff!important}\n`;
  }
  function build(){
    const v=`html[data-theme]{--bg:${t.bg};--card:${t.card};--card2:${t.card2};--ink:${t.ink};--muted:${t.muted};--line:${t.line||'rgba(255,255,255,.11)'}${['gold','teal','rose','slate'].map(k=>t[k]?`;--${k}:${t[k]}`:'').join('')};color-scheme:${t.light?'light':'dark'}}\n`;
    let o=''; for(const s of document.styleSheets){ if(s.ownerNode===tag||s.ownerNode?.tagName!=='STYLE') continue; try{ o+=walk(s.cssRules); }catch(_){} }
    const h='html[data-theme] ';
    tag.textContent=v+o+inline()+`${h}.side{background:${t.side}}
${h}a:not(.btn){color:${t.accent}}
${h}button.btn.btn-gold{background:${t.accent};color:${t.on}}
${h}.act.on{border-color:${t.accent};background:color-mix(in srgb,${t.accent} 14%,transparent)}
${h}.act-name:not(.stopped){color:${t.accent}}
${h}.nav button.on{box-shadow:inset 3px 0 0 ${t.accent},inset 0 0 0 1px var(--line)}
${h}input[type=month]{color-scheme:inherit}
${t.id==='linaw'?`${h}.bb-badge,${h}.bbm-new{color:#000}`:''}
${t.light?`${h}.btn.btn-teal,${h}.btn.btn-rose,${h}#notifBadge{color:#fff!important}`:''}`;
  }
  function set(id){
    t=T.find(x=>x.id===id&&x.bg)||null;
    watch?.disconnect();
    if(!t){ delete document.documentElement.dataset.theme; tag?.remove(); tag=null; return; }
    if(!tag){ tag=document.createElement('style'); tag.id='themeCss'; document.body.appendChild(tag); }
    document.documentElement.dataset.theme=t.id; build();
    /* some tabs add their own CSS the first time they open */
    watch=new MutationObserver(ms=>{ if(ms.some(m=>[...m.addedNodes].some(n=>n.tagName==='STYLE'&&n!==tag))){ document.body.appendChild(tag); build(); } });
    watch.observe(document.head,{childList:true}); watch.observe(document.body,{childList:true});
  }
  function pick(){
    const ov=document.createElement('div'), back=document.activeElement; ov.style.cssText='display:flex;position:fixed;inset:0;background:rgba(6,8,12,.72);z-index:80;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML=`<div class="card" role="dialog" aria-modal="true" aria-label="Choose your theme" style="width:100%;max-width:620px;max-height:92vh;overflow-y:auto;padding:18px"><div class="hdr"><h3 style="font-size:17px">Choose your theme</h3><button class="btn btn-ghost" data-x>Done</button></div>
      <div class="muted" style="font-size:13px;margin-bottom:12px">Only your own view changes, on this browser. Green, gold and red mean the same in every theme.</div><div class="th-grid"></div></div>`;
    const close=()=>{ ov.remove(); back?.focus?.(); }, g=ov.querySelector('.th-grid');
    g.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:10px';
    const draw=()=>{ g.innerHTML=T.map(x=>{ const [b,c,a]=x.sw||[x.bg,x.card,x.accent], on=get()===x.id, ink=x.ink||'#F3F1E9', mu=x.muted||'#A3A8B7';
      return `<button type="button" data-t="${x.id}" aria-pressed="${on}" style="all:unset;box-sizing:border-box;cursor:pointer;padding:12px;border-radius:12px;background:${b}!important;border:3px solid ${on?a:'rgba(128,128,128,.45)'}"><span style="display:flex;gap:6px;padding:10px;border-radius:8px;background:${c}!important">${[a,x.teal||'#3FBFAE',x.rose||'#E2685F'].map(k=>`<i style="width:20px;height:20px;border-radius:50%;background:${k}!important"></i>`).join('')}</span><b style="display:block;margin-top:9px;font-size:14px;color:${ink}!important">${x.name}${on?' ✓':''}</b><span style="font-size:12.5px;color:${mu}!important">${x.note}</span></button>`; }).join('');
      g.querySelectorAll('[data-t]').forEach(b=>{ b.onfocus=()=>b.style.outline='2px solid '+(t?t.accent:'#E3A63E'); b.onblur=()=>b.style.outline='';
        b.onclick=()=>{ const id=b.dataset.t; try{ localStorage.setItem(key(),id); }catch(_){} set(id); draw(); g.querySelector(`[data-t="${id}"]`).focus(); }; }); };
    draw(); ov.querySelector('[data-x]').onclick=close; ov.onclick=e=>{ if(e.target===ov) close(); }; ov.onkeydown=e=>{ if(e.key==='Escape') close(); };
    document.body.appendChild(ov); ov.querySelector('[data-x]').focus();
  }
  const start=()=>{ if(!me||me.role==='admin') return; $('themeBtn').classList.remove('hide'); $('themeBtn').onclick=pick; set(get()); };
  window.Themes={ start, set, list:T.map(x=>x.id) };
  if(typeof me!=='undefined'&&me) start(); // the page signed in before this file finished loading
})();
