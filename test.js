// Integration test (real SQL via embedded PGlite): `npm test`. Set DATABASE_URL to run against Postgres instead.
const{spawn}=require('child_process'),os=require('os'),fs=require('fs'),path=require('path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zf-')),PORT=8456,B='http://localhost:'+PORT,env={...process.env,PORT,DATA_DIR:dir,SESSION_SECRET:'test-secret',GEMINI_API_KEY:'',GROQ_API_KEY:'',VALIDATE_RATE_PER_MIN:'30'};
let srv,ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'PASS ':'FAIL ')+n)};
const start=async()=>{srv=spawn('node',['server.js'],{cwd:__dirname,env,stdio:'ignore'});for(let i=0;i<60;i++){try{if((await fetch(B+'/api/health')).ok)return}catch{}await new Promise(r=>setTimeout(r,500))}throw Error('server did not start')};
const call=async(p,tok,b,m)=>{const r=await fetch(B+p,{method:m||(b?'POST':'GET'),headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:b?JSON.stringify(b):undefined});return{s:r.status,j:await r.json().catch(()=>null)}};
const L=async(u,p)=>(await call('/api/login','',{u,p})).j;
const exam=(roll,row)=>({data:{seats:[{room:101,r:row,c:3,s:{roll,b:'IT'}},{room:102,r:0,c:0,s:{roll:'ECE-001',b:'ECE'}},{room:101,r:4,c:5,bk:true,s:null}]}});
(async()=>{try{await start();
 const A=(await L('admin','admin123')).token,Te=(await L('teacher','teach123')).token,St=(await L('student','stud123')).token;

 const get=async p=>{const r=await fetch(B+p);return{s:r.status,h:r.headers,t:await r.text()}};
 const pg=await get('/');t('landing page served with title',pg.s==200&&/ZeroForm AI/.test(pg.t)&&/Scan, speak, drag/.test(pg.t));
 t('all public pages exist',(await Promise.all(['/product','/security','/privacy','/contact','/workflows/course-planner','/workflows/student-arrangement','/workflows/exam-seating','/workflows/faculty-schedule'].map(async u=>(await get(u)).s))).every(s=>s==200));
 t('unknown page gives branded 404',await get('/nope').then(r=>r.s==404&&/Page not found/.test(r.t)));
 t('private pages are noindex',(await Promise.all(['/admin.html','/student.html','/teacher.html','/workspace.html','/signin.html'].map(async u=>/noindex/.test((await get(u)).t)))).every(Boolean));
 const rb=await get('/robots.txt'),sm=await get('/sitemap.xml');t('robots.txt blocks private pages and lists sitemap',/Disallow: \/workspace.html/.test(rb.t)&&/Sitemap:/.test(rb.t));t('sitemap lists public pages only',/workflows\/exam-seating/.test(sm.t)&&!/admin/.test(sm.t));
 t('security headers present',pg.h.get('x-content-type-options')=='nosniff'&&pg.h.get('x-frame-options')=='DENY'&&!!pg.h.get('referrer-policy'));
 t('health ok',(await call('/api/health','')).j.ok);t('wrong password rejected',(await call('/api/login','',{u:'admin',p:'no'})).s==401);
 t('unauthenticated rejected',(await call('/api/my','')).s==401);t('tampered token rejected',(await call('/api/my',St.slice(0,-3)+'abc')).s==401);
 t('admin publishes exam v1',(await call('/api/publish/exam',A,{...exam('IT-042',2),label:'first draft'})).j.version==1);
 let my=(await call('/api/my',St)).j;t('student gets own seat (SQL)',my.seat&&my.seat.room==101&&my.seat.row==3&&my.seat.seat==4&&my.seat.ground);
 t('student cannot read raw publication',(await call('/api/pub/exam',St)).s==403);t('student cannot publish',(await call('/api/publish/exam',St,exam('X',0))).s==403);
 t('invalid data rejected',(await call('/api/publish/exam',A,{data:{}})).s==400);t('unknown module 404',(await call('/api/publish/nope',A,exam('X',0))).s==404);
 t('admin publishes exam v2',(await call('/api/publish/exam',A,{...exam('IT-042',0),label:'after broken desk'})).j.version==2);
 my=(await call('/api/my',St)).j;t('student sees newest seat',my.seat.row==1);
 const h=(await call('/api/publications/exam',A)).j;t('history lists 2 versions newest first',h.length==2&&h[0].version==2&&h[1].label=='first draft'&&/seated/.test(h[0].summary));
 t('old version retrievable',(await call('/api/publications/exam/1',A)).j.data.seats[0].r==2);
 t('restore v1 creates v3',(await call('/api/publications/exam/1/restore',A,{})).j.version==3);
 my=(await call('/api/my',St)).j;t('restore updates student seat',my.seat.row==3);
 t('room query (SQL)',(await call('/api/room/101',A)).j.length==1&&(await call('/api/room/102',A)).j[0].roll=='ECE-001');
 t('search by roll',(await call('/api/search?roll=IT-042',Te)).j.seat.room==101);
 t('teacher publishes teams',(await call('/api/publish/teams',Te,{data:{st:[{roll:14,name:'Riya',g:'F',skill:'ML',t:2},{roll:3,name:'Aman',g:'M',skill:'Web',t:2}]}})).j.version==1);
 t('student sees own team',(await call('/api/my',St)).j.team.members.length==2);
 t('teacher cannot publish timetable',(await call('/api/publish/tch',Te,{data:{lec:[]}})).s==403);
 await call('/api/publish/tch',A,{data:{lec:[{prof:'Sen',sub:'AI',room:201,d:1,h:11},{prof:'Das',sub:'OS',room:202,d:2,h:10},{prof:'Sen',sub:'ML',room:203,d:null,h:null}]}});
 const tl=(await call('/api/my',Te)).j.lec;t('teacher sees only own placed lectures',tl.length==1&&tl[0].sub=='AI');
 const rq=(await call('/api/req',Te,{t:'Move Thu 2 PM to Fri 11 AM'})).j;t('teacher files request',rq.length==1&&rq[0].s=='pending'&&rq[0].by=='Prof. Sen');
 t('student cannot file requests',(await call('/api/req',St,{t:'x'})).s==403);t('admin approves',(await call('/api/req/'+rq[0].id,A,{s:'approved'},'PATCH')).s==200);t('teacher sees approval',(await call('/api/req',Te)).j[0].s=='approved');
 t('admin adds user',(await call('/api/users',A,{u:'newbie',p:'pw12',n:'New B',r:'student',id:'ECE-007'})).s==200);t('duplicate user rejected',(await call('/api/users',A,{u:'newbie',p:'x',r:'student'})).s==400);
 const nb=(await L('newbie','pw12')).token;t('new user signs in',!!nb);
 t('removed user cannot sign in',(await call('/api/users/newbie',A,null,'DELETE')).s==200&&(await call('/api/login','',{u:'newbie',p:'pw12'})).s==401);
 t('removed user token dies',(await call('/api/my',nb)).s==401);
 t('student cannot list users',(await call('/api/users',St)).s==403);
 t('plan v1 saved',(await call('/api/plan',St,{data:{c:[{name:'ML',d:1,h:9,cr:4}]}},'PUT')).j.version==1);t('plan v2 saved',(await call('/api/plan',St,{data:{c:[{name:'ML',d:2,h:9,cr:4}]}},'PUT')).j.version==2);
 t('plan latest + history',(await call('/api/plan',St)).j.data.c[0].d==2&&(await call('/api/plan/history',St)).j.length==2);
 t('student cannot read another plan',(await call('/api/plan?u=teacher',St)).j.version==2);
 t('password change',(await call('/api/password',St,{old:'stud123',new:'newpass1'})).s==200&&!!(await L('student','newpass1')).token);
 t('audit log populated',(await call('/api/log',A)).j.length>8);t('stats',(await call('/api/stats',A)).j.modules.length==3);
 t('AI extract w/o key → clean 400',(await call('/api/extract',A,{module:'cbcs',mime:'image/png',data:Buffer.from('ok').toString('base64'),prompt:'x'})).s==400);
 t('AI extract rejects bad MIME → 400',(await call('/api/extract',A,{module:'cbcs',mime:'application/x-msdownload',data:'QQ==',prompt:'x'})).s==400);
 t('AI extract enforces module roles (student ≠ exam, teacher ≠ tch)',(await call('/api/extract',St,{module:'exam',mime:'image/png',data:'QQ=='})).s==403&&(await call('/api/extract',Te,{module:'tch',mime:'image/png',data:'QQ=='})).s==403);

 t('exam: student on broken desk rejected (422)',(await call('/api/publish/exam',A,{data:{seats:[{room:101,r:0,c:0,bk:true,s:{roll:'IT-9',b:'IT'}}]}})).s==422);
 t('tch: teacher double-booking rejected',(await call('/api/publish/tch',A,{data:{lec:[{prof:'Sen',sub:'A',room:201,d:0,h:10},{prof:'Sen',sub:'B',room:202,d:0,h:10}]}})).s==422);
 t('tch: room double-booking rejected',(await call('/api/publish/tch',A,{data:{lec:[{prof:'Sen',sub:'A',room:201,d:0,h:10},{prof:'Das',sub:'B',room:201,d:0,h:10}]}})).s==422);
 t('cbcs: slot clash in student plan rejected',(await call('/api/plan',St,{data:{c:[{name:'A',d:1,h:9,cr:4},{name:'B',d:1,h:9,cr:4}]}},'PUT')).s==422);
 const wr=(await call('/api/publish/teams',A,{data:{size:4,minF:1,st:[{roll:1,g:'M',t:0},{roll:2,g:'M',t:0}]}})).j;t('soft rule violations publish with warnings',wr.version>0&&wr.warnings.length==1);
 const wr2=(await call('/api/publish/exam',A,{data:{seats:[{room:101,r:0,c:0,s:{roll:'IT-1',b:'IT'}},{room:101,r:0,c:1,s:{roll:'IT-2',b:'IT'}}]}})).j;t('same-branch neighbours warn',wr2.warnings.length==1);
 await call('/api/publish/exam',A,exam('IT-042',2));
 const bk=await call('/api/backup',A);t('admin can export backup',bk.s==200&&bk.j.publications.length>=4&&bk.j.users.length>=3);t('student cannot export backup',(await call('/api/backup',St)).s==403);
 t('restore is idempotent',(await call('/api/restore',A,bk.j)).j.publications==0);
 const P2=8458,dir2=fs.mkdtempSync(path.join(os.tmpdir(),'zf2-')),s2=spawn('node',['server.js'],{cwd:__dirname,env:{...env,PORT:P2,DATA_DIR:dir2},stdio:'ignore'});
 for(let i=0;i<60;i++){try{if((await fetch('http://localhost:'+P2+'/api/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,500))}
 const c2=async(p,tok,b,m)=>{const r=await fetch('http://localhost:'+P2+p,{method:m||(b?'POST':'GET'),headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:b?JSON.stringify(b):undefined});return{s:r.status,j:await r.json().catch(()=>null)}};
 const A2=(await (await fetch('http://localhost:'+P2+'/api/login',{method:'POST',body:JSON.stringify({u:'admin',p:'admin123'})})).json()).token;
 const rr=await c2('/api/restore',A2,bk.j);t('restore into EMPTY database rebuilds history',rr.j.publications==bk.j.publications.length&&(await c2('/api/publications/exam',A2)).j.length==bk.j.publications.filter(p=>p.module=='exam').length);
 t('restore rebuilds derived query tables',(await c2('/api/room/101',A2)).j.some(x=>x.roll=='IT-042'));s2.kill();

 // --- validation report (CP-63): contract for all four workflows + read-only endpoint ---
 const{report,check:chk}=require('./src/publish');
 const wf=r=>r.items.every(i=>['error','warning'].includes(i.severity)&&/^[A-Z]+(_[A-Z]+)+$/.test(i.code)&&typeof i.message=='string'&&i.message&&Array.isArray(i.affected)&&i.affected.every(x=>typeof x=='string')&&typeof i.fix=='string'&&i.fix.length>10);
 const sev=(r,v)=>[...new Set(r.items.filter(i=>i.severity==v).map(i=>i.code))].sort().join();
 const V={
  cbcs:{c:[{name:'ML',cr:4,type:'core',d:1,h:9},{name:'OS',cr:4,type:'core',d:1,h:9},{name:'DBMS Lab',cr:2,type:'lab',d:4,h:13},{name:'NLP',cr:3,type:'elective',d:null,h:null}],R:{target:20,avoid:13,free:[{d:4,p:'pm'}]}},
  exam:{seats:[{room:101,r:0,c:0,s:{roll:'IT-001',b:'IT'}},{room:101,r:0,c:1,s:{roll:'IT-002',b:'IT'}},{room:101,r:0,c:2,bk:true,s:{roll:'ECE-001',b:'ECE'}},{room:101,r:1,c:0,s:{roll:'IT-001',b:'IT'}}],st:[1,2,3,4,5].map(i=>({roll:'X-'+i,b:'IT'}))},
  teams:{size:2,minF:1,st:[{roll:1,name:'A',g:'M',t:0},{roll:2,name:'B',g:'M',t:0},{roll:3,name:'C',g:'M',t:0},{roll:3,name:'D',g:'F',t:null}]},
  tch:{lec:[{prof:'Sen',sub:'AI',room:201,d:1,h:11},{prof:'Sen',sub:'ML',room:202,d:1,h:11},{prof:'Das',sub:'OS',room:201,d:1,h:11},{prof:'Das',sub:'DB',room:203,d:2,h:7},{prof:'Das',sub:'CN',room:203,d:2,h:8},{prof:'Das',sub:'AL',room:203,d:2,h:9},{prof:'Sen',sub:'XX',room:204,d:null,h:null}],R:{from:9,to:17,maxC:2,only:{Das:[1]}}},
 };
 const rp=Object.fromEntries(Object.entries(V).map(([k,d])=>[k,report(k,d)]));
 t('report: every item in all four modules has severity, code, message, affected[], fix',Object.values(rp).every(wf)&&Object.values(rp).every(r=>r.items.length>0));
 t('report cbcs: clash is an error; credit/lab-hour/free-window are warnings',sev(rp.cbcs,'error')=='CBCS_SLOT_CLASH'&&sev(rp.cbcs,'warning')=='CBCS_CREDITS_TARGET,CBCS_FREE_WINDOW,CBCS_LAB_AVOIDED_HOUR'&&rp.cbcs.stats.placed==3&&rp.cbcs.stats.total==4&&rp.cbcs.stats.credits==10);
 t('report exam: broken desk + duplicate roll errors; same-branch + unseated warnings',sev(rp.exam,'error')=='EXAM_BROKEN_DESK,EXAM_DUPLICATE_ROLL'&&sev(rp.exam,'warning')=='EXAM_SAME_BRANCH,EXAM_UNSEATED'&&rp.exam.stats.placed==4&&rp.exam.stats.total==5);
 t('report teams: duplicate roll + over size errors; min-female + unassigned warnings',sev(rp.teams,'error')=='TEAMS_DUPLICATE_ROLL,TEAMS_OVER_SIZE'&&sev(rp.teams,'warning')=='TEAMS_MIN_FEMALE,TEAMS_UNASSIGNED');
 t('report tch: prof/room double-booking errors; consecutive, window, prof-day, unplaced warnings',sev(rp.tch,'error')=='TCH_PROF_DOUBLE,TCH_ROOM_DOUBLE'&&sev(rp.tch,'warning')=='TCH_MAX_CONSECUTIVE,TCH_OUTSIDE_WINDOW,TCH_PROF_DAY,TCH_UNPLACED'&&rp.tch.stats.placed==6&&rp.tch.stats.total==7);
 t('report: counts and publishable flag agree with items',Object.values(rp).every(r=>r.counts.errors==r.items.filter(i=>i.severity=='error').length&&r.counts.warnings==r.items.length-r.counts.errors&&r.publishable===(r.counts.errors==0))&&report('cbcs',{c:[{name:'A',cr:4,d:0,h:9}]}).publishable===true);
 t('report: clean data -> no items',['cbcs','exam','teams','tch'].every(k=>report(k,{cbcs:{c:[{name:'A',cr:4,type:'core',d:0,h:9}],R:{target:4}},exam:{seats:[{room:101,r:0,c:0,s:{roll:'IT-1',b:'IT'}},{room:101,r:0,c:1,s:{roll:'ECE-1',b:'ECE'}}]},teams:{size:2,st:[{roll:1,name:'A',g:'F',t:0}]},tch:{lec:[{prof:'S',sub:'AI',room:1,d:0,h:9}],R:{from:9,to:17}}}[k]).items.length==0));
 t('check() (publish gate) is a strict view of report()',Object.keys(V).every(k=>JSON.stringify(chk(k,V[k]).errors)==JSON.stringify(rp[k].items.filter(i=>i.severity=='error').map(i=>i.message))&&JSON.stringify(chk(k,V[k]).warnings)==JSON.stringify(rp[k].items.filter(i=>i.severity=='warning').map(i=>i.message))));
 const vd=(tok,m,data)=>call('/api/validate/'+m,tok,{data});const pubN=()=>call('/api/publications/exam',A).then(r=>r.j.length);const pn0=await pubN();
 t('validate: sign-in required',(await vd('','cbcs',V.cbcs)).s==401);
 let vr=await vd(A,'cbcs',V.cbcs);t('validate: admin gets the report; payload matches the module contract',vr.s==200&&vr.j.counts.errors==1&&wf(vr.j)&&vr.j.publishable===false&&vr.j.module=='cbcs');
 const ve=await vd(A,'exam',V.exam),pe=await call('/api/publish/exam',A,{data:V.exam});
 t('validate: same hard errors the server would enforce at publish (422)',ve.j.counts.errors==2&&pe.s==422&&/broken desk/.test(pe.j.error)&&/duplicate roll IT-001/.test(pe.j.error));
 t('validate is read-only (no publication created)',(await pubN())==pn0&&(await call('/api/pub/cbcs',A)).j===null);
 t('validate: roles (student cbcs only, teacher teams only)',(await vd(St,'cbcs',V.cbcs)).s==200&&(await vd(St,'exam',V.exam)).s==403&&(await vd(Te,'teams',V.teams)).s==200&&(await vd(Te,'tch',V.tch)).s==403);
 t('validate: unknown module 404; bad shapes 400 (not 500)',(await vd(A,'nope',V.cbcs)).s==404&&(await vd(A,'exam',{})).s==400&&(await vd(A,'exam',{seats:[null]})).s==400&&(await vd(A,'tch',{lec:'x'})).s==400&&(await call('/api/validate/exam',A,{})).s==400);
 await call('/api/users',A,{u:'vrate',p:'pw12',n:'V R',r:'student',id:'ECE-011'});const vt=(await L('vrate','pw12')).token;let vl;for(let i=0;i<31;i++)vl=await vd(vt,'cbcs',V.cbcs);
 t('validate: per-user rate limit (31st check in a minute -> 429)',vl.s==429&&(await vd(A,'cbcs',V.cbcs)).s==200);

 // --- AI command parsing endpoint (no provider keys in the test env -> built-in rules tier; provider paths are covered by test-ai.js) ---
 const pc=(tok,module,text)=>call('/api/ai/parse-command',tok,{module,text});
 const pubsBefore=(await call('/api/publications/exam',A)).j.length;
 t('AI parse: sign-in required',(await pc('', 'cbcs','x')).s==401);
 let ai=await pc(A,'cbcs','Build a 20-credit timetable, avoid 8 AM labs, keep Friday afternoon free');
 t('AI parse: proposals returned, tier regex, confirmation required',ai.s==200&&ai.j.tier=='regex'&&ai.j.provider=='built-in'&&ai.j.needsConfirmation===true&&ai.j.proposals.map(p=>p.plain).join('|')=='Target 20 credits|No labs at 8:00|Keep Fri afternoon free');
 t('AI parse: proposals are typed rules with params',ai.j.proposals[0].type=='target_credits'&&ai.j.proposals[0].params.credits==20&&ai.j.proposals[2].params.day==4);
 t('AI parse never publishes or changes data',(await call('/api/publications/exam',A)).j.length==pubsBefore&&(await call('/api/pub/cbcs',A)).j===null);
 ai=await pc(A,'tch','hello there');t('AI parse: unknown intent -> empty proposals + message + example',ai.s==200&&ai.j.proposals.length==0&&!!ai.j.message&&ai.j.examples.length==1);
 t('AI parse: student may use cbcs only',(await pc(St,'cbcs','a 18-credit plan')).s==200&&(await pc(St,'exam','seat roll IT-042')).s==403);
 t('AI parse: teacher may use teams only',(await pc(Te,'teams','teams of five')).j.proposals[0].params.size==5&&(await pc(Te,'tch','schedule')).s==403);
 t('AI parse: unknown module 404, empty text 400, oversize text 400',(await pc(A,'nope','x')).s==404&&(await pc(A,'cbcs','   ')).s==400&&(await pc(A,'cbcs','a'.repeat(401))).s==400&&(await call('/api/ai/parse-command',A,{module:'cbcs',text:42})).s==400);
 const lg=(await call('/api/log',A)).j.map(x=>x.m).filter(m=>/AI command/.test(m));
 t('AI parse audited without the command text',lg.length>0&&lg.every(m=>/AI command · \w+ · built-in$/.test(m)));
 await call('/api/users',A,{u:'ratey',p:'pw12',n:'Rate Y',r:'student',id:'ECE-009'});const rt=(await L('ratey','pw12')).token;let last;for(let i=0;i<21;i++)last=await pc(rt,'cbcs','a 18-credit plan');
 t('AI parse: per-user rate limit (21st command in a minute -> 429), others unaffected',last.s==429&&(await pc(A,'cbcs','a 18-credit plan')).s==200);
 t('AI health forbidden for student -> 403',(await call('/api/ai/health',St)).s==403);
 const ah=await call('/api/ai/health',A);t('AI health returns order & providers without secrets',ah.s==200&&Array.isArray(ah.j.order)&&!!ah.j.providers&&!JSON.stringify(ah.j).includes('apiKey'));
 // --- Campus Companion API (attendance, feedback, notices, fees, library, events, placements) ---
 const ca0=await call('/api/attendance',St);t('campus: student sees seeded attendance summary',ca0.s==200&&ca0.j.records.length>=1&&ca0.j.overallPct>=0);
 t('campus: student cannot mark attendance -> 403',(await call('/api/attendance',St,{student:'student',subject:'AI',date:'2026-12-20',status:'present'})).s==403);
 t('campus: teacher marks attendance (upsert)',(await call('/api/attendance',Te,{student:'student',subject:'AI',date:'2026-12-20',status:'present'})).s==200);
 t('campus: student submits anonymous feedback',(await call('/api/feedback',St,{prof:'Sen',subject:'AI',rating:5,comment:'Great class'})).s==200);
 t('campus: teacher sees feedback for own prof without student username',await call('/api/feedback',Te).then(r=>r.s==200&&r.j.length>=1&&r.j.every(f=>f.student_username===undefined)));
 const cp=await call('/api/campus',St);t('campus: hub returns notices, fees, books, events, placements',cp.s==200&&cp.j.notices.length>=1&&cp.j.fees.length>=1&&cp.j.books.length>=1&&cp.j.events.length>=1&&cp.j.placements.length>=1);
 t('campus: student cannot post notice -> 403',(await call('/api/notices',St,{title:'x',body:'y'})).s==403);
 t('campus: admin posts notice',(await call('/api/notices',A,{title:'Test Circular',body:'Hello campus',category:'exam'})).s==200);
 const ev0=cp.j.events[0],evVt=await call('/api/events/'+ev0.id+'/vote',St,{});t('campus: event vote increments',evVt.s==200&&evVt.j.votes===ev0.votes+1);
 const avBk=cp.j.books.find(b=>b.status=='available');t('campus: student reserves available book',avBk&&(await call('/api/library/'+avBk.id+'/toggle',St,{})).j.status=='reserved');
 // --- Web3: plan hash verification, anchoring, wallet linking, Soulbound badges, deduplicated event voting ---
 const pubWithHash=await call('/api/publish/exam',A,{...exam('IT-042',1),label:'web3 cert test'});
 t('web3: publish returns SHA-256 content hash',pubWithHash.s==200&&/^0x[0-9a-f]{64}$/.test(pubWithHash.j.hash));
 const vrOk=await call('/api/verify/'+pubWithHash.j.hash,'');
 t('web3: public /api/verify/:hash confirms authentic plan with no PII',vrOk.s==200&&vrOk.j.authentic===true&&vrOk.j.kind=='publication'&&vrOk.j.data===undefined);
 t('web3: unknown hash returns 404',(await call('/api/verify/'+'0x'+'a'.repeat(64),'')).s==404);
 const fakeTx='0x'+'1'.repeat(64);
 const anOk=await call(`/api/publications/exam/${pubWithHash.j.version}/anchor`,A,{txHash:fakeTx,chain:'base-sepolia'});
 t('web3: admin anchors publication on-chain tx receipt',anOk.s==200&&anOk.j.txHash===fakeTx&&/basescan/.test(anOk.j.explorer));
 t('web3: student cannot anchor -> 403',(await call(`/api/publications/exam/${pubWithHash.j.version}/anchor`,St,{txHash:fakeTx})).s==403);
 const nc=await call('/api/web3/nonce',St,{});
 const lnk=await call('/api/web3/link',St,{address:'0x'+'b'.repeat(40),nonce:nc.j.nonce,signature:'0x'+'c'.repeat(130)});
 t('web3: wallet challenge + link works',nc.s==200&&lnk.s==200&&lnk.j.wallet==='0x'+'b'.repeat(40));
 const clm=await call('/api/web3/badges/claim',St,{});
 t('web3: student claims >=75% attendance Soulbound proof badge',clm.s==200&&/^0x[0-9a-f]{64}$/.test(clm.j.hash));
 t('web3: badge proof is publicly verifiable',(await call('/api/verify/'+clm.j.hash,'')).j.kind=='badge');
 const dupVote=await call('/api/events/'+ev0.id+'/vote',St,{});
 t('web3: duplicate event vote is deduplicated with receipt',dupVote.s==200&&dupVote.j.alreadyVoted===true&&/^0x[0-9a-f]{64}$/.test(dupVote.j.receiptHash));
 const w3s=await call('/api/web3/status',A);
 t('web3: status summarizes anchored pubs, badges & votes',w3s.s==200&&w3s.j.anchored>=1&&w3s.j.badges>=1&&w3s.j.signedVotes>=1);
 // --- Multiple Workspaces CRUD API (CP-15, CP-33) ---
 const wsList=await call('/api/workspaces',A);
 t('workspaces: admin sees 4 seeded sample workspaces',wsList.s==200&&wsList.j.length>=4);
 const wsNew=await call('/api/workspaces',A,{title:'Spring 2027 IT Exam',module:'exam',lifecycle:'DRAFT',data:{st:[]}});
 t('workspaces: create returns v1 workspace',wsNew.s==200&&wsNew.j.title=='Spring 2027 IT Exam'&&wsNew.j.version==1);
 const wsUp=await call('/api/workspaces/'+wsNew.j.id,A,{lifecycle:'VALIDATED',data:{st:[{roll:'IT-1',b:'IT'}]}},'PUT');
 t('workspaces: update bumps version and lifecycle',wsUp.s==200&&wsUp.j.version==2&&wsUp.j.lifecycle=='VALIDATED');
 t('workspaces: student cannot read admin exam workspace -> 403',(await call('/api/workspaces/'+wsNew.j.id,St)).s==403);
 t('workspaces: student cannot create exam workspace -> 403',(await call('/api/workspaces',St,{title:'No',module:'exam'})).s==403);
 const wsSt=await call('/api/workspaces',St,{title:'My Sem 6 CBCS',module:'cbcs'});
 t('workspaces: student creates & deletes own CBCS workspace',wsSt.s==200&&(await call('/api/workspaces/'+wsSt.j.id,St,null,'DELETE')).s==200);
 t('workspaces: admin deletes created workspace',(await call('/api/workspaces/'+wsNew.j.id,A,null,'DELETE')).s==200);
 // --- Track E USP: live ICS calendar feed + static hero assets/PWA manifest ---
 const icsUnauth=await get('/api/my/calendar.ics');t('calendar.ics requires auth -> 401',icsUnauth.s==401);
 const icsAuth=await fetch(B+'/api/my/calendar.ics',{headers:{Authorization:'Bearer '+St}});const icsTxt=await icsAuth.text();
 t('calendar.ics returns valid VCALENDAR for student',icsAuth.status==200&&/text\/calendar/.test(icsAuth.headers.get('content-type')||'')&&/BEGIN:VCALENDAR/.test(icsTxt)&&/END:VCALENDAR/.test(icsTxt));
 const icsTok=await get('/api/my/calendar.ics?token='+encodeURIComponent(St));t('calendar.ics accepts ?token= query param',icsTok.s==200&&/BEGIN:VCALENDAR/.test(icsTok.t));
 const mf=await get('/manifest.json');t('PWA manifest.json served',mf.s==200&&/ZeroForm AI/.test(mf.t));
 const hImg=await fetch(B+'/hero-dashboard.jpg');t('hero dashboard image served with image/jpeg',hImg.status==200&&/image\/jpeg/.test(hImg.headers.get('content-type')||''));
 // --- Student Achievements & Public Monthly Magazine ---
 const achRes=await call('/api/achievements',St,{category:'research',title:'Edge AI Paper',metric:'IEEE Access 2026',month:'2026-12',description:'Low-power campus sensor inference',link:'https://example.org/paper'});
 t('achievements: student submits research publication',achRes.s==200&&achRes.j.status=='pending'&&achRes.j.category=='research');
 const achCgpa=await call('/api/achievements',St,{category:'cgpa',title:'Semester 5 Topper',metric:'9.48 CGPA',month:'2026-12',description:'Department rank 1'});
 t('achievements: student submits CGPA milestone',achCgpa.s==200&&achCgpa.j.metric=='9.48 CGPA');
 t('achievements: javascript: proof link rejected -> 400',(await call('/api/achievements',St,{category:'certificate',title:'Bad',link:'javascript:alert(1)'})).s==400);
 t('achievements: teacher cannot approve -> 403',(await call('/api/achievements/'+achRes.j.id,Te,{status:'approved'},'PATCH')).s==403);
 const tAch=await call('/api/achievements',Te);t('achievements: teacher sees student achievements',tAch.s==200&&tAch.j.some(x=>x.title=='Edge AI Paper'));
 const aApr=await call('/api/achievements/'+achRes.j.id,A,{status:'featured'},'PATCH');
 t('achievements: admin features achievement',aApr.s==200&&aApr.j.status=='featured');
 t('achievements: student cannot publish magazine -> 403',(await call('/api/magazines',St,{month:'2026-12',title:'No'})).s==403);
 const magPub=await call('/api/magazines',A,{month:'2026-12',title:'December 2026 Digest',editorial:'Proud of our scholars!'});
 t('magazines: admin publishes monthly magazine',magPub.s==200&&magPub.j.count>=1);
 const magList=await call('/api/magazines','');
 t('magazines: publicly readable without sign-in',magList.s==200&&Array.isArray(magList.j)&&magList.j.some(m=>m.title=='December 2026 Digest'&&m.items.some(i=>i.title=='Edge AI Paper'&&i.featured)));
 srv.kill();await new Promise(r=>setTimeout(r,800));await start();
 t('data persists across restart',(await call('/api/publications/exam',A)).j.length==6);t('old token valid after restart (stateless)',(await call('/api/my',St)).s==401?false:true);
 }catch(e){console.log('ERROR',e.message);bad++}srv.kill();console.log(`\n${ok} passed, ${bad} failed`);process.exit(bad?1:0)})();
