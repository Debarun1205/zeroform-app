// ZeroForm AI API server (zero framework). Postgres-backed, versioned publications. See AGENTS.md.
const http=require('http'),fs=require('fs'),path=require('path'),db=require('./src/db'),A=require('./src/auth');
const{q,tx}=db,PORT=process.env.PORT||8000,PUB=path.join(__dirname,'public'),MODS=['cbcs','teams','exam','tch'];
const E=(c,m)=>Object.assign(new Error(m),{status:c}),ms=c=>`(extract(epoch from ${c})*1000)::float8`;
const pubU=u=>({u:u.username,r:u.role,n:u.name,prof:u.prof||undefined,roll:u.roll||undefined,teamRoll:u.team_roll||undefined,wallet:u.wallet_address||undefined});
const audit=(a,act,d='',run=q)=>run('insert into audit_log(actor,action,detail) values($1,$2,$3)',[a,act,d]);
const mod=m=>{if(!MODS.includes(m))throw E(404,'Unknown module');return m};
const canMod=(u,m,w)=>u.role=='admin'||(u.role=='teacher'&&(m=='teams'||(!w&&m=='tch')));
const shape={cbcs:'c',teams:'st',exam:'seats',tch:'lec'};
const lat=m=>`(select id from publications where module='${m}' order by version desc limit 1)`;
const{summarize,derive,check,report}=require('./src/publish'),backup=require('./src/backup'),W3=require('./src/web3');
async function savePub(by,m,d,label){if(!d||!Array.isArray(d[shape[m]]))throw E(400,'Invalid data for '+m);
 const v0=check(m,d);if(v0.errors.length)throw E(422,'Rejected — '+v0.errors.slice(0,5).join('; ')+(v0.errors.length>5?` (+${v0.errors.length-5} more)`:''));
 return tx(async run=>{const[{v}]=await run('select coalesce(max(version),0)+1 as v from publications where module=$1',[m]);
  const contentHash=W3.planHash(m,v,d);
  const[{id}]=await run('insert into publications(module,version,label,summary,data,created_by,content_hash) values($1,$2,$3,$4,$5,$6,$7) returning id::text as id',[m,v,label||null,summarize(m,d),JSON.stringify(d),by,contentHash]);
  await derive(m,d,id,run);await audit(by,'publish',`${m} v${v}${label?' — '+label:''}`,run);return{version:v,hash:contentHash,warnings:v0.warnings.slice(0,20)}})}
const getPub=async(m,v)=>(await q(`select version,label,data,created_by as by,content_hash as hash,anchor_tx as "anchorTx",anchor_chain as "anchorChain",${ms('created_at')} as at from publications where module=$1 ${v?'and version=$2':''} order by version desc limit 1`,v?[m,+v]:[m]))[0]||null;
const tries=new Map(),R=[];const route=(m,re,roles,fn)=>R.push({m,re,roles,fn});

route('GET',/^\/api\/health$/,'public',async()=>{await q('select 1');return{ok:true,db:db.mode()}});
route('POST',/^\/api\/login$/,'public',async({b,ip})=>{const now=Date.now(),rec=(tries.get(ip)||[]).filter(x=>now-x<6e4);if(rec.length>=10)throw E(429,'Too many attempts, wait a minute');
 const[u]=await q('select * from users where username=$1 and active',[String(b.u||'')]);if(!u||!A.chk(String(b.p||''),u.pw_hash)){tries.set(ip,[...rec,now]);throw E(401,'Wrong credentials')}
 await audit(u.username,'login',u.name);return{token:A.sign(u.username),me:pubU(u)}});
route('GET',/^\/api\/me$/,'any',({au})=>pubU(au));
route('POST',/^\/api\/password$/,'any',async({au,b})=>{if(!A.chk(String(b.old||''),au.pw_hash)||String(b.new||'').length<4)throw E(400,'Wrong current password or new one too short');
 await q('update users set pw_hash=$1 where username=$2',[A.hash(String(b.new)),au.username]);await audit(au.username,'password change');return{ok:1}});
// --- publications (versioned) ---
route('GET',/^\/api\/pub\/(\w+)$/,['admin','teacher'],({au,m})=>{if(!canMod(au,mod(m[1]),false))throw E(403,'Not allowed');return getPub(m[1])});
route('GET',/^\/api\/publications\/(\w+)$/,['admin','teacher'],async({au,m})=>{if(!canMod(au,mod(m[1]),false))throw E(403,'Not allowed');
 return q(`select version,label,summary,created_by as by,content_hash as hash,anchor_tx as "anchorTx",anchor_chain as "anchorChain",${ms('created_at')} as at from publications where module=$1 order by version desc limit 100`,[m[1]])});
route('GET',/^\/api\/publications\/(\w+)\/(\d+)$/,['admin','teacher'],async({au,m})=>{if(!canMod(au,mod(m[1]),false))throw E(403,'Not allowed');const p=await getPub(m[1],m[2]);if(!p)throw E(404,'No such version');return p});
route('POST',/^\/api\/publish\/(\w+)$/,['admin','teacher'],({au,m,b})=>{if(!canMod(au,mod(m[1]),true))throw E(403,'Not allowed');return savePub(au.username,m[1],b.data,String(b.label||'').slice(0,120))});
route('POST',/^\/api\/publications\/(\w+)\/(\d+)\/restore$/,['admin'],async({au,m})=>{const p=await getPub(mod(m[1]),m[2]);if(!p)throw E(404,'No such version');return savePub(au.username,m[1],p.data,`Restored v${m[2]}`)});
// --- student CBCS plans (versioned) ---
route('GET',/^\/api\/plan$/,['student','admin'],async({au,url})=>{const u=au.role=='admin'&&url.searchParams.get('u')||au.username;
 return(await q(`select version,data,${ms('created_at')} as at from plans where username=$1 order by version desc limit 1`,[u]))[0]||null});
route('GET',/^\/api\/plan\/history$/,['student','admin'],({au,url})=>q(`select version,${ms('created_at')} as at from plans where username=$1 order by version desc limit 50`,[au.role=='admin'&&url.searchParams.get('u')||au.username]));
route('PUT',/^\/api\/plan$/,['student'],async({au,b})=>{if(!b.data||!Array.isArray(b.data.c))throw E(400,'Invalid plan');const c0=check('cbcs',b.data);if(c0.errors.length)throw E(422,'Rejected — '+c0.errors.join('; '));
 const[{v}]=await q('select coalesce(max(version),0)+1 as v from plans where username=$1',[au.username]);await q('insert into plans(username,version,data) values($1,$2,$3)',[au.username,v,JSON.stringify(b.data)]);await audit(au.username,'saved plan',`v${v}`);return{version:v}});
// --- per-person views & queries ---
route('GET',/^\/api\/my$/,'any',async({au})=>{const o={};
 if(au.roll){const[s]=await q(`select room,row_no as row,seat_no as seat from seat_assignments where pub_id=${lat('exam')} and roll=$1`,[au.roll]);if(s)o.seat={...s,ground:s.room<103}}
 if(au.team_roll){const[t]=await q(`select team_no from team_members where pub_id=${lat('teams')} and roll=$1`,[au.team_roll]);
  if(t)o.team={no:t.team_no,members:await q(`select roll,name,skill from team_members where pub_id=${lat('teams')} and team_no=$1 order by roll`,[t.team_no])}}
 if(au.prof)o.lec=await q(`select subject as sub,room,day as d,hour as h from lectures where pub_id=${lat('tch')} and prof=$1`,[au.prof]);return o});
route('GET',/^\/api\/search$/,['admin','teacher'],async({url})=>{const r=String(url.searchParams.get('roll')||'');
 return{seat:(await q(`select room,row_no as row,seat_no as seat from seat_assignments where pub_id=${lat('exam')} and roll=$1`,[r]))[0]||null,team:(await q(`select team_no,name,skill from team_members where pub_id=${lat('teams')} and roll=$1`,[r]))[0]||null}});
route('GET',/^\/api\/room\/(\d+)$/,['admin'],({m})=>q(`select roll,branch,row_no as row,seat_no as seat from seat_assignments where pub_id=${lat('exam')} and room=$1 order by row_no,seat_no`,[+m[1]]));
// --- admin: users, requests, audit ---
route('GET',/^\/api\/users$/,['admin'],async()=>(await q('select * from users where active order by created_at')).map(pubU));
route('POST',/^\/api\/users$/,['admin'],async({au,b})=>{if(!/^\w{2,30}$/.test(b.u||'')||!b.p)throw E(400,'Invalid username or password');const r=['admin','teacher','student'].includes(b.r)?b.r:'student',id=b.id||null;
 const x=await q(`insert into users(username,pw_hash,role,name,roll,team_roll,prof) values($1,$2,$3,$4,$5,$6,$7) on conflict(username) do update set pw_hash=$2,role=$3,name=$4,roll=$5,team_roll=$6,prof=$7,active=true where users.active=false returning username`,
  [b.u,A.hash(String(b.p)),r,b.n||b.u,r=='student'?id:null,r=='student'?id:null,r=='teacher'?id:null]);if(!x.length)throw E(400,'Username already exists');await audit(au.username,'added user',b.u);return{ok:1}});
route('DELETE',/^\/api\/users\/(\w+)$/,['admin'],async({au,m})=>{if(m[1]==au.username)throw E(400,'Cannot remove yourself');await q('update users set active=false where username=$1',[m[1]]);await audit(au.username,'removed user',m[1]);return{ok:1}});
route('GET',/^\/api\/req$/,['admin','teacher'],({au})=>q(`select r.id::text as id,u.name as by,r.body as t,r.status as s,${ms('r.created_at')} as at from change_requests r join users u on u.username=r.requested_by ${au.role=='admin'?'':'where r.requested_by=$1'} order by r.created_at desc limit 200`,au.role=='admin'?[]:[au.username]));
route('POST',/^\/api\/req$/,['teacher','admin'],async({au,b,url})=>{if(!b.t)throw E(400,'Empty request');await q('insert into change_requests(requested_by,body) values($1,$2)',[au.username,String(b.t).slice(0,300)]);await audit(au.username,'change request',String(b.t).slice(0,80));
 return q(`select r.id::text as id,u.name as by,r.body as t,r.status as s,${ms('r.created_at')} as at from change_requests r join users u on u.username=r.requested_by ${au.role=='admin'?'':'where r.requested_by=$1'} order by r.created_at desc`,au.role=='admin'?[]:[au.username])});
route('PATCH',/^\/api\/req\/(\d+)$/,['admin'],async({au,m,b})=>{if(!['approved','dismissed'].includes(b.s))throw E(400,'Bad status');const x=await q('update change_requests set status=$1,decided_by=$2,decided_at=now() where id=$3 returning id',[b.s,au.username,m[1]]);if(!x.length)throw E(404,'No such request');await audit(au.username,'request '+b.s,'#'+m[1]);return{ok:1}});
route('GET',/^\/api\/log$/,['admin'],()=>q(`select ${ms('created_at')} as t, actor||' · '||action||coalesce(' · '||detail,'') as m from audit_log order by id desc limit 60`));
route('GET',/^\/api\/stats$/,['admin'],async()=>({users:(await q('select count(*)::int n from users where active'))[0].n,modules:await q('select module,max(version)::int as latest,count(*)::int as versions from publications group by module'),pending:(await q("select count(*)::int n from change_requests where status='pending'"))[0].n}));
// --- backup / restore (disaster recovery on free tiers) ---
route('GET',/^\/api\/backup$/,['admin'],async({au})=>{await audit(au.username,'backup download');return backup.exportAll()});
route('POST',/^\/api\/restore$/,['admin'],async({au,b})=>{if(b.app!='zeroform-ai')throw E(400,'Not a ZeroForm backup');const r=await backup.importAll(b);await audit(au.username,'restore',JSON.stringify(r));return r});
// --- Gemini proxy / Structured AI extraction (routed via src/ai/router.js; CP-36, CP-45, CP-48, CP-49, CP-74) ---
route('POST',/^\/api\/key$/,['admin'],async({b})=>{await q('insert into settings(key,value) values($1,$2) on conflict(key) do update set value=$2',['gemini_key',String(b.key||'')]);return{ok:1}});
route('POST',/^\/api\/extract$/,'any',async({au,b})=>{
 const now=Date.now(),rec=(aiHits.get(au.username)||[]).filter(x=>now-x<6e4);if(rec.length>=AI_RATE)throw E(429,'Too many AI requests, wait a minute');aiHits.set(au.username,[...rec,now]);
 const m=b.module?mod(String(b.module)):(au.role=='student'?'cbcs':au.role=='teacher'?'teams':'cbcs');
 if(!(au.role=='admin'||(au.role=='teacher'&&m=='teams')||(au.role=='student'&&m=='cbcs')))throw E(403,'Not allowed for this module');
 const gk=((await q("select value from settings where key='gemini_key'"))[0]||{}).value||process.env.GEMINI_API_KEY;
 const r=await AI.extractDocument({module:m,mime:b.mime,data:b.data,prompt:b.prompt},{keys:{gemini:gk}});
 console.log(`ai extract module=${m} provider=${r.provider} rows=${r.rows.length} ms=${r.latencyMs} attempts=${r.attempts.map(a=>a.provider+':'+(a.ok?'ok':a.skipped||a.status)).join(',')}`);
 await audit(au.username,'AI scan',`${m} · ${r.provider} · ${r.rows.length} row(s)`);
 return r});

// --- Multiple Workspaces CRUD API (CP-15, CP-33) ---
const LIFECYCLES=['DRAFT','GENERATED','VALIDATED','NEEDS_REVIEW','PUBLISHED'];
const canReadWs=(u,w)=>u.role=='admin'||w.owner==u.username||(u.role=='teacher'&&w.module=='teams');
route('GET',/^\/api\/workspaces$/,'any',async({au,url})=>{
 const mf=url.searchParams.get('module'),cond=[],p=[];
 if(mf&&MODS.includes(mf)){p.push(mf);cond.push(`module=$${p.length}`)}
 if(au.role=='student'){p.push(au.username);cond.push(`owner=$${p.length} and module='cbcs'`)}
 else if(au.role=='teacher'){p.push(au.username);cond.push(`(owner=$${p.length} or module='teams')`)}
 const where=cond.length?'where '+cond.join(' and '):'';
 return q(`select id::text as id,owner,title,module,lifecycle,data_state as "dataState",version,${ms('created_at')} as "createdAt",${ms('updated_at')} as "updatedAt" from workspaces ${where} order by updated_at desc limit 100`,p)});
route('POST',/^\/api\/workspaces$/,'any',async({au,b})=>{
 const m=mod(String(b.module||'cbcs'));
 if(!(canMod(au,m,true)||(au.role=='student'&&m=='cbcs')))throw E(403,'Not allowed for this module');
 const title=String(b.title||'').trim().slice(0,120)||`Untitled ${m.toUpperCase()} Workspace`;
 const life=LIFECYCLES.includes(b.lifecycle)?b.lifecycle:'DRAFT';
 const data=(b.data&&typeof b.data=='object'&&!Array.isArray(b.data))?b.data:{};
 const ds=b.data_state==='Sample'?'Sample':Object.keys(data).length?'Saved':'Draft';
 const[ws]=await q(`insert into workspaces(owner,title,module,lifecycle,data_state,version,data) values($1,$2,$3,$4,$5,1,$6) returning id::text as id,owner,title,module,lifecycle,data_state as "dataState",version,${ms('updated_at')} as "updatedAt"`,[au.username,title,m,life,ds,JSON.stringify(data)]);
 await audit(au.username,'workspace created',`${m} · ${title}`);return ws});
route('GET',/^\/api\/workspaces\/(\d+)$/,'any',async({au,m})=>{
 const[ws]=await q(`select id::text as id,owner,title,module,lifecycle,data_state as "dataState",version,data,${ms('created_at')} as "createdAt",${ms('updated_at')} as "updatedAt" from workspaces where id=$1`,[+m[1]]);
 if(!ws)throw E(404,'Workspace not found');if(!canReadWs(au,ws))throw E(403,'Not allowed');return ws});
route('PUT',/^\/api\/workspaces\/(\d+)$/,'any',async({au,m,b})=>{
 const[cur]=await q('select * from workspaces where id=$1',[+m[1]]);
 if(!cur)throw E(404,'Workspace not found');if(!(au.role=='admin'||cur.owner==au.username))throw E(403,'Not allowed');
 const title=b.title?String(b.title).trim().slice(0,120):cur.title;
 const life=LIFECYCLES.includes(b.lifecycle)?b.lifecycle:cur.lifecycle;
 const data=(b.data&&typeof b.data=='object'&&!Array.isArray(b.data))?b.data:cur.data;
 const ds=Object.keys(data||{}).length?'Saved':'Draft';
 const[up]=await q(`update workspaces set title=$1,lifecycle=$2,data_state=$3,data=$4,version=version+1,updated_at=now() where id=$5 returning id::text as id,owner,title,module,lifecycle,data_state as "dataState",version,${ms('updated_at')} as "updatedAt"`,[title,life,ds,JSON.stringify(data),+m[1]]);
 await audit(au.username,'workspace saved',`#${m[1]} v${up.version}`);return up});
route('DELETE',/^\/api\/workspaces\/(\d+)$/,'any',async({au,m})=>{
 const[cur]=await q('select * from workspaces where id=$1',[+m[1]]);
 if(!cur)throw E(404,'Workspace not found');if(!(au.role=='admin'||cur.owner==au.username))throw E(403,'Not allowed');
 await q('delete from workspaces where id=$1',[+m[1]]);
 await audit(au.username,'workspace deleted',`#${m[1]} · ${cur.title}`);return{ok:1}});

// --- Campus Companion API (attendance, feedback, notices, fees, library, events, placements) ---
route('GET',/^\/api\/students$/,['admin','teacher'],()=>q("select username as u,name as n,roll from users where role='student' and active order by name"));
route('GET',/^\/api\/attendance$/,'any',async({au,url})=>{
 const isSt=au.role=='student',sub=url.searchParams.get('subject')||'',roll=url.searchParams.get('roll')||'';
 const cond=[],p=[];
 if(isSt){p.push(au.username);cond.push(`student_username=$${p.length}`)}
 if(sub){p.push(sub);cond.push(`subject=$${p.length}`)}
 if(!isSt&&roll){p.push(roll);cond.push(`roll=$${p.length}`)}
 const where=cond.length?'where '+cond.join(' and '):'';
 const records=await q(`select id::text as id,student_username as student,roll,subject,session_date as date,status,marked_by as by from attendance ${where} order by session_date desc,subject limit 200`,p);
 const bySub={};for(const r of records){const k=r.subject;bySub[k]=bySub[k]||{subject:k,present:0,late:0,absent:0,total:0};bySub[k][r.status]++;bySub[k].total++}
 const summary=Object.values(bySub).map(s=>({...s,pct:s.total?Math.round(((s.present+s.late)/s.total)*100):0}));
 const tot=records.length,ok=records.filter(r=>r.status!='absent').length;
 return{overallPct:tot?Math.round((ok/tot)*100):0,summary,records}});
route('POST',/^\/api\/attendance$/,['admin','teacher'],async({au,b})=>{
 const su=String(b.student||'').trim(),sub=String(b.subject||'').trim().slice(0,80),dt=String(b.date||'').trim().slice(0,20),st=String(b.status||'');
 if(!su||!sub||!/^\d{4}-\d{2}-\d{2}$/.test(dt)||!['present','absent','late'].includes(st))throw E(400,'Provide student, subject, date (YYYY-MM-DD), and status');
 const[stu]=await q("select username,roll from users where username=$1 and role='student' and active",[su]);if(!stu)throw E(404,'Student not found');
 await q(`insert into attendance(student_username,roll,subject,session_date,status,marked_by) values($1,$2,$3,$4,$5,$6)
  on conflict(student_username,subject,session_date) do update set status=$5,marked_by=$6`,[su,stu.roll||null,sub,dt,st,au.username]);
 await audit(au.username,'attendance',`${su} · ${sub} · ${dt} · ${st}`);return{ok:1}});
route('GET',/^\/api\/feedback$/,'any',async({au})=>{
 if(au.role=='student')return q(`select id::text as id,prof,subject,rating,comment,${ms('created_at')} as at from feedback where student_username=$1 order by created_at desc limit 100`,[au.username]);
 if(au.role=='teacher')return q(`select id::text as id,prof,subject,rating,comment,${ms('created_at')} as at from feedback where lower(prof)=lower($1) order by created_at desc limit 100`,[au.prof||'']);
 return q(`select id::text as id,prof,subject,rating,comment,${ms('created_at')} as at from feedback order by created_at desc limit 200`)});
route('POST',/^\/api\/feedback$/,['student'],async({au,b})=>{
 const prof=String(b.prof||'').trim().slice(0,40),sub=String(b.subject||'').trim().slice(0,80),rating=Math.round(+b.rating),comment=String(b.comment||'').trim().slice(0,400);
 if(!prof||!sub||!(rating>=1&&rating<=5))throw E(400,'Provide professor, subject, and rating (1–5)');
 await q('insert into feedback(student_username,prof,subject,rating,comment) values($1,$2,$3,$4,$5)',[au.username,prof,sub,rating,comment]);
 await audit(au.username,'feedback',`${prof} · ${sub} · ${rating}/5`);return{ok:1}});
route('GET',/^\/api\/campus$/,'any',async({au})=>{
 const[notices,fees,books,events,placements]=await Promise.all([
  q(`select id::text as id,title,body,category,created_by as by,${ms('created_at')} as at from notices order by created_at desc limit 30`),
  au.role=='student'?q(`select id::text as id,title,amount_inr as amount,due_date as due,status from fees where student_username=$1 order by due_date`,[au.username]):q(`select id::text as id,student_username as student,title,amount_inr as amount,due_date as due,status from fees order by due_date limit 50`),
  q(`select id::text as id,title,author,status,issued_to as "issuedTo",due_date as due from library_books order by title`),
  q(`select id::text as id,title,event_date as date,venue,category,votes from campus_events order by event_date`),
  q(`select id::text as id,company,role_title as role,drive_date as date,eligibility,status from placements order by drive_date`)]);
 return{notices,fees,books,events,placements}});
route('POST',/^\/api\/notices$/,['admin','teacher'],async({au,b})=>{
 const title=String(b.title||'').trim().slice(0,120),body=String(b.body||'').trim().slice(0,500),cat=['academic','exam','event','fee','placement'].includes(b.category)?b.category:'academic';
 if(!title||!body)throw E(400,'Title and message required');
 await q('insert into notices(title,body,category,created_by) values($1,$2,$3,$4)',[title,body,cat,au.username]);
 await audit(au.username,'notice',title);return{ok:1}});
route('POST',/^\/api\/events\/(\d+)\/vote$/,'any',async({au,m,b})=>{
 const evId=+m[1],[ev]=await q('select id,votes from campus_events where id=$1',[evId]);if(!ev)throw E(404,'Event not found');
 const wallet=b&&W3.isEthAddress(b.wallet)?b.wallet.trim().toLowerCase():null;
 const sig=b&&W3.isEthSignature(b.signature)?b.signature.trim():null;
 const[prev]=await q('select receipt_hash from event_votes where event_id=$1 and username=$2',[evId,au.username]);
 if(prev)return{votes:ev.votes,alreadyVoted:true,receiptHash:prev.receipt_hash};
 const receipt=W3.voteReceiptHash(evId,wallet||au.username,W3.makeNonce());
 const r=await tx(async run=>{
  await run('insert into event_votes(event_id,username,wallet_address,signature,receipt_hash) values($1,$2,$3,$4,$5)',[evId,au.username,wallet,sig,receipt]);
  const[up]=await run('update campus_events set votes=votes+1 where id=$1 returning votes',[evId]);
  await audit(au.username,'event vote',`#${evId}${wallet?' · '+wallet.slice(0,10):''}`,run);return up});
 return{votes:r.votes,receiptHash:receipt,wallet:wallet||undefined}});
// --- Web3: tamper-evident plan certificates, optional on-chain anchor, wallet linking & Soulbound badges ---
route('GET',/^\/api\/verify\/(0x[0-9a-fA-F]{64})$/,'public',async({m})=>{
 const h=m[1].toLowerCase();
 const[p]=await q(`select module,version,label,summary,content_hash as hash,anchor_tx as "anchorTx",anchor_chain as "anchorChain",anchored_by as "anchoredBy",${ms('created_at')} as at from publications where lower(content_hash)=$1 limit 1`,[h]);
 if(p)return{authentic:true,kind:'publication',...p,explorer:W3.explorerUrl(p.anchorChain,p.anchorTx)};
 const[bd]=await q(`select badge_key as "badgeKey",title,description,proof_hash as hash,tx_hash as "txHash",${ms('created_at')} as at from web3_badges where lower(proof_hash)=$1 limit 1`,[h]);
 if(bd)return{authentic:true,kind:'badge',...bd,explorer:W3.explorerUrl('base-sepolia',bd.txHash)};
 const[vt]=await q(`select event_id::text as "eventId",receipt_hash as hash,${ms('created_at')} as at from event_votes where lower(receipt_hash)=$1 limit 1`,[h]);
 if(vt)return{authentic:true,kind:'vote',...vt};
 throw E(404,'No certificate matches this SHA-256 hash')});
route('POST',/^\/api\/publications\/(\w+)\/(\d+)\/anchor$/,['admin'],async({au,m,b})=>{
 const k=mod(m[1]),v=+m[2],txHash=String(b.txHash||'').trim(),chain=String(b.chain||'base-sepolia').slice(0,40),wallet=W3.isEthAddress(b.wallet)?b.wallet.trim():au.wallet_address||null;
 if(!W3.isTxHash(txHash))throw E(400,'Valid 0x transaction hash (64 hex chars) required');
 const[up]=await q('update publications set anchor_tx=$1,anchor_chain=$2,anchored_by=$3 where module=$4 and version=$5 returning content_hash as hash',[txHash,chain,wallet||au.username,k,v]);
 if(!up)throw E(404,'Publication version not found');
 await audit(au.username,'web3 anchor',`${k} v${v} · ${chain} · ${txHash.slice(0,12)}`);
 return{ok:1,hash:up.hash,txHash,chain,explorer:W3.explorerUrl(chain,txHash)}});
route('POST',/^\/api\/web3\/nonce$/,'any',async({au})=>{
 const nonce=W3.makeNonce();
 await q("insert into web3_nonces(nonce,purpose,username) values($1,'link',$2)",[nonce,au.username]);
 return{nonce,message:`ZeroForm AI Wallet Verification\nAccount: ${au.username}\nNonce: ${nonce}\nNo gas fees or on-chain transaction required.`}});
route('POST',/^\/api\/web3\/link$/,'any',async({au,b})=>{
 const addr=String(b.address||'').trim(),nonce=String(b.nonce||'').trim(),sig=String(b.signature||'').trim();
 if(!W3.isEthAddress(addr)||!nonce||!W3.isEthSignature(sig))throw E(400,'Valid wallet address, nonce, and MetaMask signature required');
 const[n]=await q('select nonce from web3_nonces where nonce=$1 and username=$2',[nonce,au.username]);
 if(!n)throw E(400,'Expired or unknown nonce');
 await q('delete from web3_nonces where nonce=$1',[nonce]);
 await q('update users set wallet_address=$1 where username=$2',[addr,au.username]);
 await audit(au.username,'wallet linked',addr.slice(0,12));
 return{ok:1,wallet:addr,note:'Signature format & nonce checked. Add ethers/viem ecrecover on server for cryptographic SIWE.'}});
route('GET',/^\/api\/web3\/status$/,'any',async({au})=>{
 const[pc]=await q('select count(*)::int as total, count(anchor_tx)::int as anchored from publications');
 const[bc]=await q('select count(*)::int as badges from web3_badges');
 const[vc]=await q('select count(*)::int as votes from event_votes');
 return{wallet:au.wallet_address||null,publications:pc.total,anchored:pc.anchored,badges:bc.badges,signedVotes:vc.votes,chains:['base-sepolia','polygon-amoy']}});
route('GET',/^\/api\/web3\/badges$/,'any',async({au})=>{
 if(au.role=='student')return q(`select id::text as id,badge_key as "badgeKey",title,description,proof_hash as hash,wallet_address as wallet,tx_hash as "txHash",${ms('created_at')} as at from web3_badges where username=$1 order by created_at desc`,[au.username]);
 return q(`select id::text as id,username,badge_key as "badgeKey",title,description,proof_hash as hash,wallet_address as wallet,tx_hash as "txHash",${ms('created_at')} as at from web3_badges order by created_at desc limit 100`)});
route('POST',/^\/api\/web3\/badges\/claim$/,['student'],async({au})=>{
 const recs=await q('select status from attendance where student_username=$1',[au.username]);
 const tot=recs.length,ok=recs.filter(r=>r.status!='absent').length,pct=tot?Math.round((ok/tot)*100):0;
 if(!tot||pct<75)throw E(400,`Attendance is ${pct}% — need at least 75% to claim this Soulbound proof`);
 const key='attendance-75',title='75%+ Attendance Proof',desc=`Verified ${pct}% attendance (${ok}/${tot} sessions) — non-transferable Soulbound certificate.`;
 const hash=W3.badgeProofHash(au.username,key,title);
 await q(`insert into web3_badges(username,badge_key,title,description,proof_hash,wallet_address,issued_by) values($1,$2,$3,$4,$5,$6,$7) on conflict(username,badge_key) do nothing`,[au.username,key,title,desc,hash,au.wallet_address||null,au.username]);
 await audit(au.username,'badge claimed',`${key} · ${pct}%`);
 return{ok:1,badgeKey:key,title,pct,hash,verifyUrl:'/verify.html?hash='+hash}});
route('POST',/^\/api\/web3\/badges\/issue$/,['admin','teacher'],async({au,b})=>{
 const stu=String(b.student||'').trim(),key=String(b.badgeKey||'').trim().toLowerCase().replace(/[^a-z0-9-]/g,'-').slice(0,40),title=String(b.title||'').trim().slice(0,80),desc=String(b.description||'').trim().slice(0,200);
 if(!stu||!key||!title)throw E(400,'Student username, badge key, and title required');
 const[u]=await q('select username,wallet_address from users where username=$1 and active',[stu]);if(!u)throw E(404,'User not found');
 const hash=W3.badgeProofHash(stu,key,title);
 await q(`insert into web3_badges(username,badge_key,title,description,proof_hash,wallet_address,issued_by) values($1,$2,$3,$4,$5,$6,$7) on conflict(username,badge_key) do nothing`,[stu,key,title,desc,hash,u.wallet_address||null,au.username]);
 await audit(au.username,'badge issued',`${stu} · ${key}`);
 return{ok:1,hash,verifyUrl:'/verify.html?hash='+hash}});
route('POST',/^\/api\/library\/(\d+)\/toggle$/,'any',async({au,m})=>{
 const[bk]=await q('select * from library_books where id=$1',[+m[1]]);if(!bk)throw E(404,'Book not found');
 if(au.role=='student'){if(bk.status!='available')throw E(409,'Book is currently '+bk.status);
  await q("update library_books set status='reserved',issued_to=$1 where id=$2",[au.username,+m[1]]);await audit(au.username,'book reserve',bk.title);return{status:'reserved'}}
 const next=bk.status=='available'?'issued':'available';
 await q('update library_books set status=$1,issued_to=$2 where id=$3',[next,next=='available'?null:(bk.issued_to||au.username),+m[1]]);
 await audit(au.username,'book '+next,bk.title);return{status:next}});

// --- validation report (read-only, same rules as publish; never writes or publishes) ---
const vHits=new Map(),V_RATE=+process.env.VALIDATE_RATE_PER_MIN||120;
route('POST',/^\/api\/validate\/(\w+)$/,'any',({au,m,b})=>{
 const now=Date.now(),rec=(vHits.get(au.username)||[]).filter(x=>now-x<6e4);if(rec.length>=V_RATE)throw E(429,'Too many checks, wait a minute');vHits.set(au.username,[...rec,now]);
 const k=mod(m[1]);if(!(au.role=='admin'||(au.role=='teacher'&&k=='teams')||(au.role=='student'&&k=='cbcs')))throw E(403,'Not allowed');
 const d=b.data;if(!d||!Array.isArray(d[shape[k]])||d[shape[k]].length>20000)throw E(400,'Invalid data for '+k);
 try{return report(k,d)}catch{throw E(400,'Invalid data for '+k)}});

// --- AI command parsing: proposes typed rules only; never applies, validates or publishes (src/ai, docs/AI_LAYER_SPEC.md) ---
const AI=require('./src/ai'),aiHits=new Map(),AI_RATE=+process.env.AI_RATE_PER_MIN||20;
route('POST',/^\/api\/ai\/parse-command$/,'any',async({au,b})=>{
 const now=Date.now(),rec=(aiHits.get(au.username)||[]).filter(x=>now-x<6e4);if(rec.length>=AI_RATE)throw E(429,'Too many commands, wait a minute');aiHits.set(au.username,[...rec,now]);
 const m=mod(String(b.module||''));if(!(au.role=='admin'||(au.role=='teacher'&&m=='teams')||(au.role=='student'&&m=='cbcs')))throw E(403,'Not allowed');
 const text=typeof b.text=='string'?b.text.trim():'';if(!text)throw E(400,'Type or say a command');if(text.length>AI.MAX_TEXT)throw E(400,`Command too long (max ${AI.MAX_TEXT} characters)`);
 const gk=((await q("select value from settings where key='gemini_key'"))[0]||{}).value||process.env.GEMINI_API_KEY;
 const r=await AI.parseCommand({module:m,text,lang:b.lang,context:b.context},{keys:{gemini:gk}});
 console.log(`ai parse-command module=${m} tier=${r.tier} provider=${r.provider} ms=${r.latencyMs} attempts=${r.attempts.map(a=>a.provider+':'+(a.ok?'ok':a.skipped||a.status)).join(',')}`);
 await audit(au.username,'AI command',`${m} · ${r.provider}`);return r});
route('GET',/^\/api\/ai\/health$/,['admin'],async()=>{const gk=((await q("select value from settings where key='gemini_key'"))[0]||{}).value||process.env.GEMINI_API_KEY||'';
 const groqKey=process.env.GROQ_API_KEY||'',order=(process.env.AI_PROVIDER_ORDER||'gemini,groq').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
 const probe=async(url,hdr)=>{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),5000);try{const r=await fetch(url,{headers:hdr,signal:ac.signal});return{ok:r.ok,status:r.status}}catch{return{ok:false,status:'unreachable'}}finally{clearTimeout(tm)}};
 const gm=gk?{configured:true,model:process.env.GEMINI_MODEL||'gemini-flash-latest',...(await probe((process.env.GEMINI_BASE_URL||'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/,'')+'/models',{'x-goog-api-key':gk}))}:{configured:false};
 const gq=groqKey&&process.env.GROQ_TEXT_MODEL?{configured:true,model:process.env.GROQ_TEXT_MODEL,...(await probe((process.env.GROQ_BASE_URL||'https://api.groq.com/openai/v1').replace(/\/+$/,'')+'/models',{Authorization:'Bearer '+groqKey}))}:{configured:false};
 return{order,providers:{gemini:gm,groq:gq}}});

// --- Achievements & Public Monthly Magazine ---
const ACH_CATS=['research','certificate','cgpa','award','other'];
const ACH_STS=['pending','approved','featured','rejected'];
const ACH_MIMES=['image/png','image/jpeg','image/webp','application/pdf'];
const safeHttp=u=>{const s=String(u||'').trim();if(!s)return'';return/^https?:\/\//i.test(s)?s.slice(0,500):''};
const monthOk=m=>/^\d{4}-(0[1-9]|1[0-2])$/.test(String(m||''))?String(m):new Date().toISOString().slice(0,7);

route('GET',/^\/api\/achievements$/,'any',async({au,url})=>{
 const st=url.searchParams.get('status'),mo=url.searchParams.get('month'),cond=[],p=[];
 if(au.role=='student'){p.push(au.username);cond.push(`a.username=$${p.length}`)}
 if(st&&ACH_STS.includes(st)){p.push(st);cond.push(`a.status=$${p.length}`)}
 if(mo&&/^\d{4}-\d{2}$/.test(mo)){p.push(mo);cond.push(`a.month_key=$${p.length}`)}
 const where=cond.length?'where '+cond.join(' and '):'';
 const rows=await q(`select a.id::int as id,a.username,u.name as student,coalesce(u.roll,'') as roll,a.category,a.title,a.description,a.metric,a.link_url as link,a.file_name as "fileName",a.file_mime as "fileMime",(a.file_data<>'') as "hasFile",a.month_key as month,a.status,a.reviewed_by as "reviewedBy",${ms('a.created_at')} as "createdAt" from achievements a join users u on u.username=a.username ${where} order by a.created_at desc limit 200`,p);
 return rows});

route('POST',/^\/api\/achievements$/,['student'],async({au,b})=>{
 const cat=ACH_CATS.includes(String(b.category||'').toLowerCase())?String(b.category).toLowerCase():'other';
 const title=String(b.title||'').trim().slice(0,160);if(!title)throw E(400,'Achievement title is required');
 const desc=String(b.description||'').trim().slice(0,1000);
 const metric=String(b.metric||'').trim().slice(0,80);
 const link=safeHttp(b.link);if(b.link&&!link)throw E(400,'Link must start with http:// or https://');
 const mo=monthOk(b.month);
 let fileName='',fileMime='',fileData='';
 if(b.fileData){
  const m=String(b.fileMime||'').toLowerCase();if(!ACH_MIMES.includes(m))throw E(400,'Proof file must be PNG, JPEG, WebP, or PDF');
  const raw=String(b.fileData).replace(/^data:[^;]+;base64,/,'');
  if(raw.length>3e6)throw E(400,'Proof file is too large (max ~2 MB)');
  fileName=String(b.fileName||'proof').replace(/[^a-zA-Z0-9._-]/g,'_').slice(0,80);fileMime=m;fileData=raw}
 const[row]=await q(`insert into achievements(username,category,title,description,metric,link_url,file_name,file_mime,file_data,month_key,status) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending') returning id::int as id,category,title,description,metric,link_url as link,file_name as "fileName",file_mime as "fileMime",(file_data<>'') as "hasFile",month_key as month,status,${ms('created_at')} as "createdAt"`,
  [au.username,cat,title,desc,metric,link,fileName,fileMime,fileData,mo]);
 await audit(au.username,'achievement submit',`${cat} · ${title.slice(0,40)}`);
 return row});

route('PATCH',/^\/api\/achievements\/(\d+)$/,['admin'],async({au,m,b})=>{
 const status=String(b.status||'').toLowerCase();if(!ACH_STS.includes(status))throw E(400,'Invalid status');
 const[row]=await q(`update achievements set status=$1,reviewed_by=$2 where id=$3 returning id::int as id,status,reviewed_by as "reviewedBy",title`,[status,au.username,+m[1]]);
 if(!row)throw E(404,'Achievement not found');
 await audit(au.username,'achievement review',`#${row.id} → ${status}`);
 return row});

route('DELETE',/^\/api\/achievements\/(\d+)$/,['student','admin'],async({au,m})=>{
 const[ex]=await q('select id::int as id,username,status from achievements where id=$1',[+m[1]]);
 if(!ex)throw E(404,'Achievement not found');
 if(au.role=='student'&&(ex.username!=au.username||ex.status!='pending'))throw E(403,'Students can only delete their own pending achievements');
 await q('delete from achievements where id=$1',[+m[1]]);
 await audit(au.username,'achievement delete',`#${ex.id}`);
 return{ok:1}});

route('GET',/^\/api\/achievements\/(\d+)\/proof$/,'any',async({au,m})=>{
 const[r]=await q('select username,file_name,file_mime,file_data from achievements where id=$1',[+m[1]]);
 if(!r||!r.file_data)throw E(404,'Proof file not found');
 if(au.role=='student'&&r.username!=au.username)throw E(403,'Not allowed');
 return{_buf:Buffer.from(r.file_data,'base64'),_type:r.file_mime||'application/octet-stream',_name:r.file_name||'proof'}});

route('POST',/^\/api\/magazines$/,['admin'],async({au,b})=>{
 const mo=monthOk(b.month);
 const title=String(b.title||'').trim().slice(0,160)||`ZeroForm Campus Digest — ${mo}`;
 const editorial=String(b.editorial||'').trim().slice(0,1500);
 const rawIds=Array.isArray(b.ids)?b.ids.map(x=>+x).filter(x=>Number.isInteger(x)&&x>0):[];
 let rows;
 if(rawIds.length){rows=await q(`select a.id::int as id,u.name as student,coalesce(u.roll,'') as roll,a.category,a.title,a.description,a.metric,a.link_url as link,a.file_name as "fileName",a.file_mime as "fileMime",a.file_data as "fileData",a.month_key as month,a.status from achievements a join users u on u.username=a.username where a.id=any($1::bigint[]) and a.status in ('approved','featured') order by (a.status='featured') desc,a.created_at desc`,[rawIds])}
 else{rows=await q(`select a.id::int as id,u.name as student,coalesce(u.roll,'') as roll,a.category,a.title,a.description,a.metric,a.link_url as link,a.file_name as "fileName",a.file_mime as "fileMime",a.file_data as "fileData",a.month_key as month,a.status from achievements a join users u on u.username=a.username where a.month_key=$1 and a.status in ('approved','featured') order by (a.status='featured') desc,a.created_at desc`,[mo])}
 if(!rows.length)throw E(400,'Approve or feature at least one achievement for '+mo+' before publishing');
 const[mag]=await q(`insert into magazines(month_key,title,editorial,featured_ids,snapshot,published_by) values($1,$2,$3,$4,$5,$6) returning id::int as id,month_key as month,title,editorial,${ms('created_at')} as "publishedAt"`,
  [mo,title,editorial,JSON.stringify(rows.map(r=>r.id)),JSON.stringify(rows),au.username]);
 await audit(au.username,'magazine publish',`${mo} · ${rows.length} item(s)`);
 return{...mag,count:rows.length}});

route('GET',/^\/api\/magazines$/,'public',async()=>{
 const rows=await q(`select id::int as id,month_key as month,title,editorial,snapshot,published_by as "publishedBy",${ms('created_at')} as "publishedAt" from magazines order by month_key desc,created_at desc limit 24`);
 return rows.map(m=>{const items=Array.isArray(m.snapshot)?m.snapshot:[];
  return{id:m.id,month:m.month,title:m.title,editorial:m.editorial,publishedAt:m.publishedAt,count:items.length,
   items:items.map(it=>({id:it.id,student:it.student,roll:it.roll,category:it.category,title:it.title,description:it.description,metric:it.metric,link:it.link||'',featured:it.status=='featured',hasFile:!!it.fileData,fileName:it.fileName||'',proofUrl:it.fileData?`/api/magazines/${m.id}/proof/${it.id}`:''}))}})});

route('GET',/^\/api\/magazines\/(\d+)\/proof\/(\d+)$/,'public',async({m})=>{
 const[mag]=await q('select snapshot from magazines where id=$1',[+m[1]]);
 if(!mag||!Array.isArray(mag.snapshot))throw E(404,'Magazine not found');
 const it=mag.snapshot.find(x=>+x.id===+m[2]);
 if(!it||!it.fileData)throw E(404,'Proof not found');
 return{_buf:Buffer.from(it.fileData,'base64'),_type:it.fileMime||'application/octet-stream',_name:it.fileName||'proof'}});

// --- Live calendar feed (USP #8: RFC-5545 .ics from saved CBCS plan or published lectures) ---
const icsEsc=s=>String(s||'').replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,' ');
const toIcs=items=>{const p=n=>String(n).padStart(2,'0'),b=new Date();b.setDate(b.getDate()-((b.getDay()+6)%7)+7);
 const ev=items.filter(x=>x&&Number.isInteger(+x.d)&&Number.isInteger(+x.h)).map((x,i)=>{
  const dt=new Date(b);dt.setDate(dt.getDate()+ +x.d);const f=`${dt.getFullYear()}${p(dt.getMonth()+1)}${p(dt.getDate())}`;
  return `BEGIN:VEVENT\r\nUID:zf-${i}-${+x.d}-${+x.h}@zeroform\r\nSUMMARY:${icsEsc(x.summary)}\r\n${x.loc?'LOCATION:'+icsEsc(x.loc)+'\r\n':''}DTSTART:${f}T${p(+x.h)}0000\r\nDTEND:${f}T${p(+x.h+1)}0000\r\nRRULE:FREQ=WEEKLY;COUNT=16\r\nEND:VEVENT`});
 return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//ZeroForm AI//Campus Calendar//EN\r\nCALSCALE:GREGORIAN\r\n${ev.join('\r\n')}${ev.length?'\r\n':''}END:VCALENDAR\r\n`};
route('GET',/^\/api\/my\/calendar\.ics$/,'public',async({au,url,hdr})=>{
 // Support Authorization header OR ?token= for calendar apps; both use stateless HMAC verification.
 const tok=(hdr&&hdr.authorization||'').startsWith('Bearer ')?hdr.authorization.slice(7):(url.searchParams.get('token')||'');
 let user=au;if(!user&&tok){const un=A.verify(tok);user=un&&(await q('select * from users where username=$1 and active',[un]))[0]}
 if(!user)throw E(401,'Sign in required');
 let items=[];
 if(user.role=='student'){
  const pl=(await q('select data from plans where username=$1 order by version desc limit 1',[user.username]))[0];
  if(pl&&pl.data&&pl.data.data&&Array.isArray(pl.data.data.c))items=pl.data.data.c.filter(c=>c.d!=null).map(c=>({d:c.d,h:c.h,summary:c.name,loc:c.type||'CBCS'}));
 }else{
  const lv=(await q("select max(version) v from publications where module='tch'"))[0]?.v;
  if(lv){const rows=user.role=='teacher'?await q('select day_i,hour_i,subject,room,prof from lectures where pub_version=$1 and lower(prof)=lower($2)',[lv,user.prof||user.name]):await q('select day_i,hour_i,subject,room,prof from lectures where pub_version=$1',[lv]);
   items=rows.map(r=>({d:r.day_i,h:r.hour_i,summary:`${r.subject} (${r.prof})`,loc:`Room ${r.room}`}))}
 }
 return{_raw:toIcs(items),_type:'text/calendar; charset=utf-8',_name:`zeroform-${user.role}.ics`}});

const body=req=>new Promise(ok=>{let b=[],n=0;req.on('data',d=>{n+=d.length;if(n<30e6)b.push(d)});req.on('end',()=>{try{ok(JSON.parse(Buffer.concat(b))||{})}catch{ok({})}})});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.ico':'image/x-icon','.ics':'text/calendar; charset=utf-8'},ORIGIN=process.env.CORS_ORIGIN||'*';
const send=(res,c,o)=>{res.writeHead(c,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
const PUBLIC_PAGES=['/','/product','/workflows/course-planner','/workflows/student-arrangement','/workflows/exam-seating','/workflows/faculty-schedule','/security','/privacy','/contact'];
const base=req=>(req.headers['x-forwarded-proto']||'http')+'://'+req.headers.host;
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 res.setHeader('Permissions-Policy','camera=(self), microphone=(self)');res.setHeader('Strict-Transport-Security','max-age=15552000');
 res.setHeader('Access-Control-Allow-Origin',ORIGIN);res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,PATCH,DELETE,OPTIONS');
 if(req.method=='OPTIONS'){res.writeHead(204);return res.end()}
 const url=new URL(req.url,'http://x'),p=url.pathname;
 if(p=='/robots.txt'){res.writeHead(200,{'Content-Type':'text/plain'});return res.end(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /signin.html\nDisallow: /admin.html\nDisallow: /teacher.html\nDisallow: /student.html\nDisallow: /workspace.html\nSitemap: ${base(req)}/sitemap.xml\n`)}
 if(p=='/sitemap.xml'){res.writeHead(200,{'Content-Type':'application/xml'});return res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PUBLIC_PAGES.map(u=>`<url><loc>${base(req)}${u}</loc></url>`).join('\n')}\n</urlset>\n`)}
 if(!p.startsWith('/api/')){let f=path.join(PUB,p=='/'?'index.html':p);if(!path.extname(f)&&fs.existsSync(f+'.html'))f+='.html';
  if(!f.startsWith(PUB)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){const nf=path.join(PUB,'404.html');res.writeHead(404,{'Content-Type':'text/html'});return res.end(fs.existsSync(nf)?fs.readFileSync(nf):'Not found')}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});return fs.createReadStream(f).pipe(res)}
 try{const rt=R.find(r=>r.m==req.method&&r.re.test(p));if(!rt)throw E(404,'Unknown endpoint');
  let au=null;if(rt.roles!='public'){const un=A.verify((req.headers.authorization||'').slice(7));au=un&&(await q('select * from users where username=$1 and active',[un]))[0];
   if(!au)throw E(401,'Sign in required');if(rt.roles!='any'&&!rt.roles.includes(au.role))throw E(403,'Not allowed')}
  const b=['POST','PUT','PATCH'].includes(req.method)?await body(req):{};
  const out=await rt.fn({au,b,url,hdr:req.headers,m:p.match(rt.re),ip:req.socket.remoteAddress});
  if(out&&Buffer.isBuffer(out._buf)){res.writeHead(200,{'Content-Type':out._type||'application/octet-stream','Content-Disposition':`inline; filename="${String(out._name||'file').replace(/[^a-zA-Z0-9._-]/g,'_')}"`});return res.end(out._buf)}
  if(out&&typeof out._raw==='string'){res.writeHead(200,{'Content-Type':out._type||'text/plain','Content-Disposition':`inline; filename="${out._name||'export.txt'}"`});return res.end(out._raw)}
  send(res,200,out)}
 catch(e){if(!e.status)console.error(e);send(res,e.status||500,{error:e.status?e.message:'Server error'})}});
db.init().then(m=>server.listen(PORT,()=>console.log(`ZeroForm AI → http://localhost:${PORT}  (db: ${m})`))).catch(e=>{console.error('DB init failed:',e.message);process.exit(1)});
