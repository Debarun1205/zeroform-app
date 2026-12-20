// ZeroForm AI API server (zero framework). Postgres-backed, versioned publications. See AGENTS.md.
const http=require('http'),fs=require('fs'),path=require('path'),db=require('./src/db'),A=require('./src/auth');
const{q,tx}=db,PORT=process.env.PORT||8000,PUB=path.join(__dirname,'public'),MODS=['cbcs','teams','exam','tch'];
const E=(c,m)=>Object.assign(new Error(m),{status:c}),ms=c=>`(extract(epoch from ${c})*1000)::float8`;
const pubU=u=>({u:u.username,r:u.role,n:u.name,prof:u.prof||undefined,roll:u.roll||undefined,teamRoll:u.team_roll||undefined});
const audit=(a,act,d='',run=q)=>run('insert into audit_log(actor,action,detail) values($1,$2,$3)',[a,act,d]);
const mod=m=>{if(!MODS.includes(m))throw E(404,'Unknown module');return m};
const canMod=(u,m,w)=>u.role=='admin'||(u.role=='teacher'&&(m=='teams'||(!w&&m=='tch')));
const shape={cbcs:'c',teams:'st',exam:'seats',tch:'lec'};
const lat=m=>`(select id from publications where module='${m}' order by version desc limit 1)`;
const{summarize,derive,check,report}=require('./src/publish'),backup=require('./src/backup');
async function savePub(by,m,d,label){if(!d||!Array.isArray(d[shape[m]]))throw E(400,'Invalid data for '+m);
 const v0=check(m,d);if(v0.errors.length)throw E(422,'Rejected — '+v0.errors.slice(0,5).join('; ')+(v0.errors.length>5?` (+${v0.errors.length-5} more)`:''));
 return tx(async run=>{const[{v}]=await run('select coalesce(max(version),0)+1 as v from publications where module=$1',[m]);
  const[{id}]=await run('insert into publications(module,version,label,summary,data,created_by) values($1,$2,$3,$4,$5,$6) returning id::text as id',[m,v,label||null,summarize(m,d),JSON.stringify(d),by]);
  await derive(m,d,id,run);await audit(by,'publish',`${m} v${v}${label?' — '+label:''}`,run);return{version:v,warnings:v0.warnings.slice(0,20)}})}
const getPub=async(m,v)=>(await q(`select version,label,data,created_by as by,${ms('created_at')} as at from publications where module=$1 ${v?'and version=$2':''} order by version desc limit 1`,v?[m,+v]:[m]))[0]||null;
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
 return q(`select version,label,summary,created_by as by,${ms('created_at')} as at from publications where module=$1 order by version desc limit 100`,[m[1]])});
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
// --- Gemini proxy ---
route('POST',/^\/api\/key$/,['admin'],async({b})=>{await q('insert into settings(key,value) values($1,$2) on conflict(key) do update set value=$2',['gemini_key',String(b.key||'')]);return{ok:1}});
route('POST',/^\/api\/extract$/,'any',async({au,b})=>{const key=((await q("select value from settings where key='gemini_key'"))[0]||{}).value||process.env.GEMINI_API_KEY;
 if(!key)throw E(400,'Gemini key not set — admin: press 🔑 in the workspace, or set GEMINI_API_KEY');
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key='+key,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({contents:[{parts:[{inline_data:{mime_type:b.mime,data:b.data}},{text:String(b.prompt)+' Output only JSON.'}]}],generationConfig:{responseMimeType:'application/json'}})});
 const j=await r.json();await audit(au.username,'AI scan');return JSON.parse(j.candidates[0].content.parts[0].text)});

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
route('POST',/^\/api\/events\/(\d+)\/vote$/,'any',async({au,m})=>{
 const r=await q('update campus_events set votes=votes+1 where id=$1 returning votes',[+m[1]]);if(!r.length)throw E(404,'Event not found');
 await audit(au.username,'event vote','#'+m[1]);return{votes:r[0].votes}});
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

const body=req=>new Promise(ok=>{let b=[],n=0;req.on('data',d=>{n+=d.length;if(n<30e6)b.push(d)});req.on('end',()=>{try{ok(JSON.parse(Buffer.concat(b))||{})}catch{ok({})}})});
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css'},ORIGIN=process.env.CORS_ORIGIN||'*';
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
  send(res,200,await rt.fn({au,b,url,m:p.match(rt.re),ip:req.socket.remoteAddress}))}
 catch(e){if(!e.status)console.error(e);send(res,e.status||500,{error:e.status?e.message:'Server error'})}});
db.init().then(m=>server.listen(PORT,()=>console.log(`ZeroForm AI → http://localhost:${PORT}  (db: ${m})`))).catch(e=>{console.error('DB init failed:',e.message);process.exit(1)});
