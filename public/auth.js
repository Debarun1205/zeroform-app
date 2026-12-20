const ZF={C:{},esc:s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),id:s=>String(s).replace(/[^\w-]/g,''),url:k=>k.startsWith('zf_pub_')?'/api/pub/'+k.slice(7):k.startsWith('zf_cbcs_')?'/api/plan':null,
 theme(){try{return localStorage.getItem('zf_theme')||'light'}catch{return'light'}},
 applyTheme(t){const dark=t==='dark';if(dark)document.documentElement.setAttribute('data-theme','dark');else document.documentElement.removeAttribute('data-theme');try{localStorage.setItem('zf_theme',dark?'dark':'light')}catch{}const b=document.getElementById('zf-theme-btn');if(b){b.textContent=dark?'☀':'☾';b.title=dark?'Switch to light theme':'Switch to dark theme';b.setAttribute('aria-label',b.title)}},
 toggleTheme(){ZF.applyTheme(ZF.theme()==='dark'?'light':'dark');ZF.toast(ZF.theme()==='dark'?'Dark theme enabled':'Light theme enabled','ok')},
 toast(msg,kind=''){let box=document.getElementById('zf-toasts');if(!box){box=document.createElement('div');box.id='zf-toasts';box.className='toast-box';box.setAttribute('aria-live','polite');document.body.appendChild(box)}
  const t=document.createElement('div');t.className='toast '+kind;t.textContent=String(msg||'');box.appendChild(t);setTimeout(()=>t.remove(),3600)},
 tour(force){try{if(!force&&localStorage.getItem('zf_onboarded'))return}catch{}
  let bg=document.getElementById('zf-tour');if(!bg){bg=document.createElement('div');bg.id='zf-tour';bg.className='zf-modal-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Quick tour');
   const steps=[['1. Bring your data','Upload a CSV, PDF or photo — or click <b>Sample</b> to try right away. Imports open in a review table with confidence dots.'],['2. Speak or type rules','Type plain English (or switch EN / বাংলা / हिन्दी and use the mic). AI proposes confirmable rule chips — nothing applies until you click <b>Apply</b>.'],['3. Drag or use keyboard','Drag cards with the mouse, or press <b>Tab → Enter</b> to pick up a card and <b>Enter</b> on a slot/pod to drop (<b>Esc</b> cancels).'],['4. Validate & export','Check the live Validation Report, press <b>Publish</b> for a versioned backup, or choose <b>Export</b> (PDF, Excel, CSV, ICS).']];
   bg.innerHTML=`<div class="zf-modal"><h3>Welcome to ZeroForm AI</h3><p class="m" style="margin:0 0 12px">Four steps from raw sheet to verified campus plan.</p><div class="m-opts">${steps.map(s=>`<div class="m-opt" style="cursor:default"><div>${s[0]}<small>${s[1]}</small></div></div>`).join('')}</div><div class="m-foot"><span class="m" style="font-size:12px">Re-open anytime via the <b>?</b> button.</span><button class="primary" type="button" id="zf-tour-ok">Got it</button></div></div>`;
   document.body.appendChild(bg);bg.querySelector('#zf-tour-ok').onclick=()=>{bg.classList.remove('open');try{localStorage.setItem('zf_onboarded','1')}catch{}};bg.onclick=e=>{if(e.target===bg)bg.querySelector('#zf-tour-ok').click()}}
  bg.classList.add('open')},
 filterRows(q,sel){const needle=String(q||'').trim().toLowerCase();document.querySelectorAll(sel).forEach(el=>{if(el.tagName==='TR'&&el.querySelector('th'))return;el.style.display=!needle||el.textContent.toLowerCase().includes(needle)?'':'none'})},
 async mountWorkspaces(sel,role){
  const box=document.querySelector(sel);if(!box)return;
  const NAMES={cbcs:'CBCS Course Planner',teams:'Student Arrangement',exam:'Exam Seating Arrangement',tch:'Teacher Class Schedule'};
  const SHORT={cbcs:'Course Planner',teams:'Student Arrangement',exam:'Exam Seating',tch:'Teacher Schedule'};
  const ALLOWED=role==='admin'?['cbcs','teams','exam','tch']:role==='teacher'?['teams']:['cbcs'];
  let list=await ZF.api('/api/workspaces').catch(()=>[]),filter='all';
  const draw=()=>{
   const rows=filter==='all'?list:list.filter(w=>w.module===filter);
   const pills=[['all',`All (${list.length})`],...ALLOWED.map(k=>[k,SHORT[k]])];
   box.innerHTML=`<div class="ws-head"><div><h3 style="margin:0">Recent Workspaces</h3><span class="m" style="font-size:13px">${list.length?`${list.length} saved workspace(s) — open any draft or start a new one.`:'No saved workspaces yet — start a fresh draft.'}</span></div>`+
    `<div class="ws-pills">${pills.map(([k,l])=>`<button type="button" class="ws-pill${filter===k?' on':''}" data-wf="${k}">${ZF.esc(l)}</button>`).join('')}`+
    `<button type="button" class="primary" id="ws-new-btn">+ New Workspace</button></div></div>`+
    `<table><thead><tr><th>Workspace</th><th>Lifecycle</th><th>Data State</th><th>Version</th><th>Updated</th><th>Action</th></tr></thead><tbody>`+
    (rows.length?rows.map(w=>`<tr><td><b>${ZF.esc(w.title)}</b><br><span class="m" style="font-size:12px">${ZF.esc(NAMES[w.module]||w.module)}</span></td>`+
     `<td><span class="ws-life ${ZF.id(w.lifecycle)}">● ${ZF.esc(w.lifecycle)}</span></td>`+
     `<td><span class="ws-ds ${ZF.id(w.dataState)}">● ${ZF.esc(w.dataState)}</span></td>`+
     `<td>v${ZF.esc(w.version)}</td>`+
     `<td class="m" style="font-size:12.5px">${w.dataState==='Sample'?'Synthetic seed':new Date(w.updatedAt).toLocaleString()}</td>`+
     `<td style="white-space:nowrap"><a class="b" href="workspace.html?m=${ZF.id(w.module)}&ws=${ZF.id(w.id)}">Open</a>${role==='admin'||w.owner===ZF.me()?.u?` <button type="button" data-wdel="${ZF.id(w.id)}" title="Delete workspace" aria-label="Delete workspace">✕</button>`:''}</td></tr>`).join(''):`<tr><td colspan="6" class="m">No workspaces in this view yet.</td></tr>`)+
    `</tbody></table>`;
   box.querySelectorAll('[data-wf]').forEach(b=>b.onclick=()=>{filter=b.dataset.wf;draw()});
   box.querySelectorAll('[data-wdel]').forEach(b=>b.onclick=async()=>{
    try{await ZF.api('/api/workspaces/'+b.dataset.wdel,null,'DELETE');list=list.filter(x=>x.id!==b.dataset.wdel);ZF.toast('Workspace deleted','ok');draw()}catch(e){ZF.toast(e.message,'bad')}});
   box.querySelector('#ws-new-btn').onclick=()=>{
    let bg=document.getElementById('ws-modal');if(!bg){bg=document.createElement('div');bg.id='ws-modal';bg.className='zf-modal-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');document.body.appendChild(bg)}
    bg.innerHTML=`<div class="zf-modal"><h3>Create New Workspace</h3><p class="m" style="margin:0 0 10px">Save separate drafts per semester, section, or exam hall.</p>`+
     `<label for="ws-t" style="font-weight:600;font-size:13px">Workspace title</label><input id="ws-t" placeholder="e.g. Spring 2027 IT Exam Seating" style="width:100%;margin:6px 0 12px">`+
     `<label for="ws-m" style="font-weight:600;font-size:13px">Workflow</label><select id="ws-m" style="width:100%;margin:6px 0 14px">${ALLOWED.map(k=>`<option value="${k}">${ZF.esc(NAMES[k])}</option>`).join('')}</select>`+
     `<div class="m-foot"><button type="button" id="ws-cancel">Cancel</button><button type="button" class="primary" id="ws-create">Create &amp; Open</button></div></div>`;
    bg.classList.add('open');
    bg.querySelector('#ws-cancel').onclick=()=>bg.classList.remove('open');
    bg.onclick=e=>{if(e.target===bg)bg.classList.remove('open')};
    bg.querySelector('#ws-create').onclick=async()=>{
     const title=bg.querySelector('#ws-t').value.trim(),module=bg.querySelector('#ws-m').value;
     try{const w=await ZF.api('/api/workspaces',{title,module,lifecycle:'DRAFT'});bg.classList.remove('open');location=`workspace.html?m=${module}&ws=${w.id}`}
     catch(e){ZF.toast(e.message,'bad')}};
   };
  };
  draw();
 },
 async api(p,b,m){const r=await fetch((window.ZF_API||'')+p,{method:m||(b?'POST':'GET'),headers:{'Content-Type':'application/json',Authorization:'Bearer '+(sessionStorage.zf_t||'')},body:b?JSON.stringify(b):undefined});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||r.statusText);return j},
 async login(u,p){try{const j=await ZF.api('/api/login',{u,p});sessionStorage.zf_t=j.token;sessionStorage.zf_me=JSON.stringify(j.me);return j.me}catch(e){return {err:e.message}}},
 me(){return JSON.parse(sessionStorage.zf_me||'null')},
 async boot(roles,keys=[]){ZF.applyTheme(ZF.theme());const m=ZF.me();if(!m||(roles.length&&!roles.includes(m.r))){location='/signin.html';return new Promise(()=>{})}
  const L=keys.map(k=>k.replace('{u}',m.u)).map(async k=>{try{const u=ZF.url(k);ZF.C[k]=u?await ZF.api(u):null}catch(e){ZF.C[k]=null}});
  try{if(m.r=='admin')L.push(ZF.api('/api/users').then(v=>ZF.C.zf_users=v),ZF.api('/api/log').then(v=>ZF.C.zf_log=v));
  if(m.r!='student')L.push(ZF.api('/api/req').then(v=>ZF.C.zf_req=v));await Promise.all(L)}catch(e){ZF.out()}return m},
 users:()=>ZF.C.zf_users||[],get:k=>ZF.C[k]??null,
 async set(k,v,label){const r=k.startsWith('zf_pub_')?await ZF.api('/api/publish/'+k.slice(7),{data:v.data,label}):await ZF.api('/api/plan',{data:v.data},'PUT');ZF.C[k]={...v,version:r.version};return r},log(){},
 out(){sessionStorage.clear();location='/'},
 nav(m){const h='/'+m.r+'.html',p=location.pathname,dark=ZF.theme()==='dark';document.body.insertAdjacentHTML('afterbegin',`<nav class="topnav"><a class="brand" href="${h}"><i></i>ZeroForm <b>AI</b></a><a href="${h}"${p==h?' aria-current="page"':''}>Overview</a><a href="/workspace.html"${p.startsWith('/workspace')?' aria-current="page"':''}>Workspace</a><span class="who">${ZF.esc(m.n)} · ${ZF.esc(m.r)}</span><button type="button" id="zf-theme-btn" onclick="ZF.toggleTheme()" title="${dark?'Switch to light theme':'Switch to dark theme'}" aria-label="${dark?'Switch to light theme':'Switch to dark theme'}">${dark?'☀':'☾'}</button><button type="button" onclick="ZF.tour(true)" title="Quick tour" aria-label="Quick tour">?</button><button onclick="ZF.out()">Sign out</button></nav>`)},
 grid(hs,cell){return `<table><tr><th></th>${['Mon','Tue','Wed','Thu','Fri'].map(d=>`<th>${d}</th>`).join('')}</tr>${hs.map(h=>`<tr><th>${h}:00</th>${[0,1,2,3,4].map(d=>`<td>${cell(d,h)}</td>`).join('')}</tr>`).join('')}</table>`}
};
if(typeof document!=='undefined')ZF.applyTheme(ZF.theme());
