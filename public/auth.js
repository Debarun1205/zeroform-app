const ZF={C:{},esc:s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),id:s=>String(s).replace(/[^\w-]/g,''),url:k=>k.startsWith('zf_pub_')?'/api/pub/'+k.slice(7):k.startsWith('zf_cbcs_')?'/api/plan':null,
 async api(p,b,m){const r=await fetch((window.ZF_API||'')+p,{method:m||(b?'POST':'GET'),headers:{'Content-Type':'application/json',Authorization:'Bearer '+(sessionStorage.zf_t||'')},body:b?JSON.stringify(b):undefined});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||r.statusText);return j},
 async login(u,p){try{const j=await ZF.api('/api/login',{u,p});sessionStorage.zf_t=j.token;sessionStorage.zf_me=JSON.stringify(j.me);return j.me}catch(e){return {err:e.message}}},
 me(){return JSON.parse(sessionStorage.zf_me||'null')},
 async boot(roles,keys=[]){const m=ZF.me();if(!m||(roles.length&&!roles.includes(m.r))){location='/signin.html';return new Promise(()=>{})}
  const L=keys.map(k=>k.replace('{u}',m.u)).map(async k=>{try{const u=ZF.url(k);ZF.C[k]=u?await ZF.api(u):null}catch(e){ZF.C[k]=null}});
  try{if(m.r=='admin')L.push(ZF.api('/api/users').then(v=>ZF.C.zf_users=v),ZF.api('/api/log').then(v=>ZF.C.zf_log=v));
  if(m.r!='student')L.push(ZF.api('/api/req').then(v=>ZF.C.zf_req=v));await Promise.all(L)}catch(e){ZF.out()}return m},
 users:()=>ZF.C.zf_users||[],get:k=>ZF.C[k]??null,
 async set(k,v,label){const r=k.startsWith('zf_pub_')?await ZF.api('/api/publish/'+k.slice(7),{data:v.data,label}):await ZF.api('/api/plan',{data:v.data},'PUT');ZF.C[k]={...v,version:r.version};return r},log(){},
 out(){sessionStorage.clear();location='/'},
 nav(m){const h='/'+m.r+'.html',p=location.pathname;document.body.insertAdjacentHTML('afterbegin',`<nav class="topnav"><a class="brand" href="${h}"><i></i>ZeroForm <b>AI</b></a><a href="${h}"${p==h?' aria-current="page"':''}>Overview</a><a href="/workspace.html"${p.startsWith('/workspace')?' aria-current="page"':''}>Workspace</a><span class="who">${ZF.esc(m.n)} · ${ZF.esc(m.r)}</span><button onclick="ZF.out()">Sign out</button></nav>`)},
 grid(hs,cell){return `<table><tr><th></th>${['Mon','Tue','Wed','Thu','Fri'].map(d=>`<th>${d}</th>`).join('')}</tr>${hs.map(h=>`<tr><th>${h}:00</th>${[0,1,2,3,4].map(d=>`<td>${cell(d,h)}</td>`).join('')}</tr>`).join('')}</table>`}
};
