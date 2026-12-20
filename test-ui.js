// UI smoke test: loads the REAL pages in jsdom against the REAL server/DB and drives them. `npm run test:ui`
const{JSDOM,VirtualConsole}=require('jsdom'),{spawn}=require('child_process'),os=require('os'),fs=require('fs'),path=require('path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zfui-')),PORT=8457,B='http://localhost:'+PORT;
const srv=spawn('node',['server.js'],{cwd:__dirname,env:{...process.env,PORT,DATA_DIR:dir,SESSION_SECRET:'ui',GEMINI_API_KEY:'',GROQ_API_KEY:''},stdio:'ignore'});
let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'PASS ':'FAIL ')+n)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms=12000)=>{const e=Date.now()+ms;while(Date.now()<e){try{if(f())return true}catch{}await sleep(100)}return false};
const api=async(p,tok,b,m)=>(await fetch(B+p,{method:m||(b?'POST':'GET'),headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:b?JSON.stringify(b):undefined})).json();
const errs=[],text=(w,s)=>w.document.querySelector(s).textContent;
async function open(file,auth){const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/navigation/i.test(e.message))errs.push(file+': '+e.message)});
 const win=(await JSDOM.fromURL(B+'/'+file,{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
  w.fetch=(u,o)=>fetch(new URL(u,B).href,o);w.prompt=()=>'ui test';w.alert=()=>{};w.confirm=()=>true;w.URL.createObjectURL=()=>'blob:x';
  if(auth){w.sessionStorage.zf_t=auth.token;w.sessionStorage.zf_me=JSON.stringify(auth.me)}}})).window;
 if(win.document.readyState!='complete')await new Promise(r=>win.addEventListener('load',r));return win}
(async()=>{try{
 for(let i=0;i<60;i++){try{if((await fetch(B+'/api/health')).ok)break}catch{}await sleep(500)}
 const L=(u,p)=>api('/api/login','',{u,p}),A=await L('admin','admin123'),Te=await L('teacher','teach123'),St=await L('student','stud123');
 // login page
 let w=await open('signin.html');await w.go2('student','stud123');t('login page signs in',await until(()=>w.sessionStorage.zf_t));
 w=await open('signin.html');await w.go2('admin','wrong');t('login page shows error on bad password',await until(()=>/Wrong/.test(text(w,'#er'))));
 // admin workspace: all four modules end-to-end (voice command -> solver -> publish)
 w=await open('workspace.html?m=cbcs',A);const ev=c=>w.eval(c);
 t('workspace boots',await until(()=>ev('S.cbcs&&S.cbcs.c.length')));
 w.run('Build a 20-credit timetable, avoid 8 AM labs, keep Friday afternoon free');
 const cr=()=>ev("S.cbcs.c.filter(c=>c.d!=null).reduce((a,c)=>a+c.cr,0)");t('CBCS: command builds a 20-credit clash-free plan',cr()==20&&!ev("S.cbcs.c.some(c=>c.d==4&&c.h>=13)"));
 w.undo();t('undo reverts the command',cr()==0);w.run('Build a 20-credit timetable');
 await w.pub();t('CBCS published to server (v1)',(await api('/api/pub/cbcs',A.token)).version==1);
 w.go('exam');w.run('Seat IT and ECE students in alternating columns across rooms 101 to 104 and put roll IT-042 on a ground floor front row');
 t('Exam: 120 seated',ev("S.exam.seats.filter(x=>x.s).length")==120);t('Exam: IT-042 on ground-floor front row',ev("(()=>{const x=S.exam.seats.find(x=>x.s&&x.s.roll=='IT-042');return x.room<103&&x.r==0})()"));
 w.brk(5);t('Exam: broken desk re-flows seating (1 unseated)',ev("S.exam.seats.filter(x=>x.s).length")==119);w.brk(5);
 await w.pub();t('Exam published (v1)',(await api('/api/pub/exam',A.token)).version==1);
 w.go('teams');w.run('Arrange all students into teams of 4 with at least one female member');await w.pub();t('Teams published',(await api('/api/pub/teams',A.token)).version==1);
 w.go('tch');w.run('Schedule all lectures between 10 AM and 5 PM, no more than two consecutive classes, and keep Prof. Sen only on Monday and Wednesday');
 await w.pub();const tp=await api('/api/pub/tch',A.token);t('Timetable published, Sen only Mon/Wed',tp.version==1&&tp.data.lec.filter(l=>l.prof=='Sen'&&l.d!=null).every(l=>l.d==0||l.d==2));
 w=await open('workspace.html?m=exam&v=1',A);t('workspace opens an old version via ?v=',await until(()=>w.eval("S.exam&&S.exam.seats.filter(x=>x.s).length")==120));
 // student portal
 w=await open('student.html',St);t('student sees own exam room/seat',await until(()=>/Room 10\d/.test(text(w,'#seat'))));t('student sees own team',await until(()=>/Team \d/.test(text(w,'#team'))));
 w=await open('workspace.html',St);await until(()=>w.eval('S.cbcs&&S.cbcs.c.length'));t('student only gets the CBCS tab',w.document.getElementById('t_exam').style.display=='none');
 w.run('Build a 20-credit timetable, keep Monday free');await w.pub();t('student plan saved (v1)',(await api('/api/plan',St.token)).version==1);
 w=await open('student.html',St);t('student timetable renders saved plan',await until(()=>/cr/.test(text(w,'#tt'))));
 t('student hub renders attendance, fees, notices, books, events',await until(()=>/Overall/.test(text(w,'#att-badge'))&&/₹/.test(text(w,'#fees-tb'))&&/Test Circular|Hack Sangram/.test(text(w,'#notices-box'))&&/Reserve/.test(text(w,'#books-tb'))&&/Vote/.test(text(w,'#ev-tb'))));
 // teacher portal
 w=await open('teacher.html',Te);t('teacher routine shows own lectures',await until(()=>/Room/.test(text(w,'#rt'))));
 w.document.getElementById('rq').value='Move Thu 2 PM to Fri 11 AM';await w.send();t('teacher request appears as pending',await until(()=>/pending/.test(text(w,'#my'))));
 // admin portal
 w=await open('admin.html',A);t('admin lists users',await until(()=>/teacher/.test(text(w,'#users'))));t('admin sees 4 module cards with publish status',await until(()=>/Published/.test(text(w,'#mods'))));
 t('admin sees pending request',await until(()=>/Move Thu/.test(text(w,'#reqs'))));t('admin version history renders',await until(()=>/v1/.test(text(w,'#hist'))));
 await w.rest('exam',1);t('restore from UI creates a new version',await until(()=>/v2/.test(text(w,'#hist'))));
 w.document.getElementById('qq').value='IT-042';await w.find();t('admin roll lookup works',await until(()=>/Room/.test(text(w,'#qr'))));
 w.document.getElementById('rm').value='101';await w.room();t('admin room list works',await until(()=>/IT-|ECE-/.test(text(w,'#qr'))));

 // --- XSS: hostile data must render as inert text on every page ---
 const evil='<img src=x onerror="window.__xss=1">',evilId="c0');window.__xss=1;//";
 await api('/api/publish/teams',A.token,{label:evil,data:{size:4,minF:0,st:[{id:evilId,roll:14,name:evil,g:'M',skill:evil,t:0},{id:'s1',roll:3,name:'ok',g:'M',skill:'Web',t:0}]}});
 await api('/api/publish/exam',A.token,{data:{seats:[{room:101,r:0,c:0,s:{roll:evil,b:'x" onmouseover="window.__xss=1'}},{room:101,r:2,c:3,s:{roll:'IT-042',b:'IT'}}]}});
 await api('/api/publish/tch',A.token,{data:{lec:[{prof:'Sen',sub:evil,room:201,d:1,h:11},{prof:evil,sub:'X',room:202,d:2,h:10}]}});
 await api('/api/publish/cbcs',A.token,{data:{c:[{id:evilId,name:evil,cr:4,type:'core',d:0,h:9,lock:false}],R:{target:20,avoid:null,free:[]}}});
 await api('/api/plan',St.token,{data:{c:[{id:'c0',name:evil,cr:4,type:'core',d:0,h:9,lock:false}]}},'PUT');
 await api('/api/req',Te.token,{t:evil});await api('/api/users',A.token,{u:'evil1',p:'pw123',n:evil,r:'student',id:evil});
 const lit=sel=>w=>/<img/.test(w.document.querySelector(sel).textContent);
 const safe=async(name,file,auth,ready)=>{const w=await open(file,auth);const ok=await until(()=>ready(w),10000);
  w.document.querySelectorAll('.card,.seat').forEach(c=>['dragstart','click'].forEach(ev=>c.dispatchEvent(new w.Event(ev,{bubbles:true}))));await sleep(700);
  t('XSS-safe: '+name+' (hostile text shown literally, nothing executed)',ok&&!w.__xss&&!w.document.querySelector('img[src="x"]'))};
 await safe('admin page','admin.html',A,w=>lit('#users')(w)&&lit('#reqs')(w)&&lit('#hist')(w)&&lit('#log')(w));
 await safe('teacher page','teacher.html',Te,w=>lit('#my')(w)&&lit('#rt')(w));
 await safe('student page','student.html',St,w=>lit('#team')(w)&&lit('#tt')(w));
 await safe('workspace: teams','workspace.html?m=teams',A,lit('#main'));await safe('workspace: exam','workspace.html?m=exam',A,lit('#main'));
 await safe('workspace: timetable','workspace.html?m=tch',A,lit('#main'));await safe('workspace: CBCS (admin)','workspace.html?m=cbcs',A,lit('#main'));
 await safe('workspace: CBCS (student)','workspace.html',St,lit('#main'));

 // --- AI command flow: propose -> confirm chips -> apply (server has no provider keys here, so the built-in-rules tier answers) ---
 w=await open('workspace.html?m=cbcs',A);const e2=c=>w.eval(c),pr=()=>[...w.document.querySelectorAll('#prop .pc')];
 await until(()=>e2('S.cbcs&&S.cbcs.c.length'));w.load('cbcs');const cr2=()=>e2("S.cbcs.c.filter(c=>c.d!=null).reduce((a,c)=>a+c.cr,0)");
 w.ask('Build a 20-credit timetable, avoid 8 AM labs, keep Friday afternoon free');
 t('AI chips: 3 proposed rules shown with plain text',await until(()=>pr().length==3)&&pr().map(b=>b.textContent).join('|')=='Target 20 credits|No labs at 8:00|Keep Fri afternoon free');
 t('AI chips: header says which tier answered',/Interpreted by built-in rules/.test(text(w,'#prop .ph')));
 t('AI chips: nothing changes before confirmation',cr2()==0&&e2('S.cbcs.R.avoid')==null&&e2('S.cbcs.R.free.length')==0);
 pr()[1].click();t('AI chips: a chip can be switched off (aria-checked)',pr()[1].getAttribute('aria-checked')=='false');
 w.document.querySelector('#papply').click();
 t('AI chips: Apply runs only the selected rules, then arranges',cr2()==20&&e2('S.cbcs.R.avoid')==null&&e2('S.cbcs.R.free.some(f=>f.d==4&&f.p=="pm")')&&!e2("S.cbcs.c.some(c=>c.d==4&&c.h>=13)")&&pr().length==0);
 w.undo();t('AI chips: Apply is undoable',cr2()==0);
 w.ask('a 12-credit plan');await until(()=>pr().length==1);w.document.querySelector('#pno').click();
 t('AI chips: Dismiss changes nothing',pr().length==0&&cr2()==0&&e2('S.cbcs.R.target')==20);
 w.ask('a 12-credit plan');await until(()=>pr().length==1);w.go('teams');
 t('AI chips: switching module discards pending proposals',pr().length==0&&e2('S.cbcs.R.target')==20);
 w.go('cbcs');w.ask('banana');t('AI chips: unintelligible command -> message with an example, no chips',await until(()=>/Try:/.test(text(w,'#log')))&&pr().length==0);
 w.go('exam');w.load('exam');w.ask('put roll IT-042 on a ground floor front row');await until(()=>pr().length==1);w.document.querySelector('#papply').click();
 t('AI chips: exam pin applied + arranged',e2("S.exam.pin")=='IT-042'&&e2("(()=>{const x=S.exam.seats.find(x=>x.s&&x.s.roll=='IT-042');return !!x&&x.room<103&&x.r==0})()"));
 w.go('tch');w.ask('between 9 AM and 5 PM, no more than three consecutive, Prof Sen only Monday and Tuesday');await until(()=>pr().length==3);w.document.querySelector('#papply').click();
 t('AI chips: timetable rules applied',e2("S.tch.R.from")==9&&e2("S.tch.R.to")==17&&e2("S.tch.R.maxC")==3&&e2("JSON.stringify(S.tch.R.only.Sen)")=='[0,1]');
 w.go('teams');w.load('teams');w.ask('Make teams of five with at least one girl each');await until(()=>pr().length==2);w.document.querySelector('#papply').click();
 t('AI chips: teams rules applied + teams formed',e2('S.teams.size')==5&&e2('S.teams.minF')==1&&e2('S.teams.st.every(x=>x.t!=null)'));
 w.ask('empty all teams');await until(()=>pr().length==1);w.document.querySelector('#papply').click();
 t('AI chips: empty all teams unassigns everyone without re-solving',e2('S.teams.st.every(x=>x.t==null)'));
 w.undo();t('AI chips: undo restores emptied teams',e2('S.teams.st.every(x=>x.t!=null)'));
 w.ask('unassign roll #14');await until(()=>pr().length==1);w.document.querySelector('#papply').click();
 t('AI chips: unassign roll #14 moves student to tray',e2('S.teams.st.find(x=>x.roll==14).t===null&&S.teams.st.filter(x=>x.t!=null).length==31'));
 w.document.querySelector('.tm-clr').click();t('button: Empty all teams button works',e2('S.teams.st.every(x=>x.t==null)'));
 const rf=w.fetch;w.go('cbcs');w.fetch=(u,o)=>/ai\/parse-command/.test(String(u))?Promise.reject(new TypeError('Failed to fetch')):rf(u,o);
 w.ask('a 16-credit plan');t('AI chips: server unreachable -> built-in rules run on the device, visibly',await until(()=>/Offline/.test(text(w,'#log')))&&e2('S.cbcs.R.target')==16);
 w.fetch=rf;

 // --- validation report panel (server-computed; all four workflows, all severities, offline, XSS) ---
 w=await open('workspace.html?m=cbcs',A);const e3=c=>w.eval(c),vrt=()=>w.document.querySelector('#vr').textContent,li=c=>w.document.querySelector(`#vrl li[data-code=${c}]`);
 await until(()=>e3('S.cbcs&&S.cbcs.c.length'));w.load('cbcs');w.run('Build a 20-credit timetable');
 t('panel: clean plan -> "No hard conflicts" with placed/total',await until(()=>/No hard conflicts/.test(vrt())&&/\d+\/10 courses placed/.test(vrt())));
 e3("S.cbcs.c[0].d=1;S.cbcs.c[0].h=9;S.cbcs.c[1].d=1;S.cbcs.c[1].h=9");w.render();
 t('panel: hard clash shown as Error, expanded, with fix and affected records',await until(()=>li('CBCS_SLOT_CLASH'))&&/1 error/.test(vrt())&&/publishing will be rejected/.test(vrt())&&/Error/.test(li('CBCS_SLOT_CLASH').textContent)&&/slot clash Tue 9:00/.test(li('CBCS_SLOT_CLASH').textContent)&&/Fix: /.test(li('CBCS_SLOT_CLASH').textContent)&&/Affects: /.test(li('CBCS_SLOT_CLASH').textContent)&&w.document.querySelector('#vrt').getAttribute('aria-expanded')=='true');
 e3("S.cbcs.c[1].d=2;S.cbcs.R.target=99");w.render();
 t('panel: soft rule shown as Warning while hard conflicts are clear',await until(()=>li('CBCS_CREDITS_TARGET'))&&li('CBCS_CREDITS_TARGET').dataset.sev=='warning'&&/Warning/.test(li('CBCS_CREDITS_TARGET').textContent)&&/No hard conflicts/.test(vrt())&&/⚠ 1 warning/.test(vrt()));
 w.document.querySelector('#vrt').click();
 t('panel: summary button collapses the list (aria-expanded)',w.document.querySelector('#vrt').getAttribute('aria-expanded')=='false'&&!li('CBCS_CREDITS_TARGET'));
 w.document.querySelector('#vrt').click();
 const rf3=w.fetch;w.fetch=(u,o)=>/validate/.test(String(u))?Promise.reject(new TypeError('Failed to fetch')):rf3(u,o);w.render();
 t('panel: offline -> "Validation unavailable", never a green state',await until(()=>/Validation unavailable/.test(vrt()))&&!/No hard conflicts/.test(vrt()));w.fetch=rf3;
 w.go('exam');w.load('exam');e3("S.exam.seats[0].s={roll:'IT-001',b:'IT'};S.exam.seats[0].bk=true");w.render();
 t('panel: exam broken-desk error',await until(()=>li('EXAM_BROKEN_DESK'))&&/IT-001 assigned to a broken desk/.test(li('EXAM_BROKEN_DESK').textContent));
 w.go('teams');w.load('teams');e3("S.teams.st.forEach(x=>x.t=0)");w.render();
 t('panel: teams over-size error',await until(()=>li('TEAMS_OVER_SIZE'))&&/32 members \(max 4\)/.test(li('TEAMS_OVER_SIZE').textContent));
 w.go('tch');w.load('tch');e3("S.tch.lec[1].prof=S.tch.lec[0].prof;S.tch.lec[0].d=1;S.tch.lec[0].h=9;S.tch.lec[1].d=1;S.tch.lec[1].h=9");w.render();
 t('panel: timetable double-booking error',await until(()=>li('TCH_PROF_DOUBLE'))&&/double-booked Tue 9:00/.test(li('TCH_PROF_DOUBLE').textContent));
 e3("S.tch.lec[0].prof=S.tch.lec[1].prof='<img src=x onerror=window.__x=1>'");w.render();
 t('panel: XSS-safe (hostile professor name shown literally, nothing executed)',await until(()=>/<img src=x onerror/.test(vrt()))&&!w.document.querySelector('#vr img')&&!w.__x);
 // --- Antigravity additions: language pill, HARD/SOFT chip toggle, CSV parser + Import review (CP-42/50) ---
 w.cycleLang();t('language pill cycles EN → বাংলা',text(w,'#langBtn')=='বাংলা');w.cycleLang();w.cycleLang();
 w.go('cbcs');w.ask('Build a 20-credit timetable');await until(()=>w.document.querySelectorAll('#prop .ht').length==1);
 w.document.querySelector('#prop .ht').click();t('AI chip HARD/SOFT toggle flips label',text(w,'#prop .ht')=='SOFT');w.document.querySelector('#pno').click();
 const csvOk=w.eval(`parseCSV('\\uFEFFname,credits,type\\n"AI, Intro",4,core\\n"OS ""Lab""",2,lab')`);
 t('parseCSV handles BOM, quotes and embedded commas',csvOk.length==2&&csvOk[0].name=='AI, Intro'&&csvOk[1].name=='OS "Lab"');
 w.openImportReview([{name:'NLP',credits:3,type:'elective',confidence:0.95,source:{hint:'p.1'}},{name:'CV',credits:3,type:'elective',confidence:0.62,source:{hint:'handwritten'}},{name:'DropMe',credits:2,type:'lab',confidence:0.91}],'courses-scan.pdf','ai');
 t('import review renders source, confidence and auto-accepts >=90%',/courses-scan\.pdf/.test(text(w,'#import-review'))&&w.eval('importDraft.rows.filter(r=>r.accepted).length')==2);
 w.editImportField(1,'name','Computer Vision');
 t('import review inline edit keeps provenance and flags edited',w.eval('importDraft.rows[1].edited&&importDraft.rows[1].source.row==2&&importDraft.rows[1].original.name=="CV"')&&/edited/.test(text(w,'#import-review')));
 w.deleteImportRow(2);const prevLen=w.eval('S.cbcs.c.length');
 w.commitImport();t('commitImport applies reviewed rows and undo reverts',w.eval('S.cbcs.c.length')==2&&w.document.getElementById('import-review').style.display=='none');
 w.undo();t('undo reverts committed import',w.eval('S.cbcs.c.length')==prevLen);
 w.openImportReview([{name:'<img src=x onerror=window.__ir=1>',credits:3,type:'core',confidence:0.95}],'<img src=x onerror=window.__ir=1>','ai');await sleep(100);
 t('import review: XSS-safe (hostile text shown literally, nothing executed)',/<img src=x onerror/.test(text(w,'#import-review'))&&!w.document.querySelector('#import-review img')&&!w.__ir);
 // --- Track A4 + UX polish: redo, keyboard move, theme toggle, onboarding, export modal, dashboard search ---
 w.go('cbcs');w.load('cbcs');w.run('Build a 20-credit timetable');
 const crBeforeUndo=w.eval('S.cbcs.c.filter(c=>c.d!=null).reduce((a,c)=>a+c.cr,0)');
 w.undo();t('redo: undo clears then redo restores CBCS plan',w.eval('S.cbcs.c.filter(c=>c.d!=null).length')==0&&(w.redo(),w.eval('S.cbcs.c.filter(c=>c.d!=null).reduce((a,c)=>a+c.cr,0)')==crBeforeUndo));
 const firstCard=w.document.querySelector('.tray .card');
 if(firstCard){const cid=firstCard.dataset.cid;firstCard.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  t('a11y keyboard: Enter picks up card (.sel)',w.eval('kbPick')===cid);
  const freeCell=[...w.document.querySelectorAll('table.g td')].find(td=>!td.querySelector('.card'));freeCell.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  t('a11y keyboard: Enter on target slot drops card',w.eval(`S.cbcs.c.find(c=>c.id=='${cid}').d!=null`)&&w.eval('kbPick')===null)}
 else t('a11y keyboard: Enter picks up card (.sel)',false);
 w.eval('ZF.toggleTheme()');t('theme toggle switches to dark mode',w.document.documentElement.getAttribute('data-theme')=='dark');w.eval('ZF.toggleTheme()');
 w.eval('ZF.tour(true)');t('onboarding modal opens via ZF.tour(true)',w.document.getElementById('zf-tour').classList.contains('open'));w.document.getElementById('zf-tour-ok').click();
 w.openExport();t('export modal offers PDF, Excel, CSV, ICS & AI Summary',/PDF/.test(text(w,'#exp-modal'))&&/Excel/.test(text(w,'#exp-modal'))&&/CSV/.test(text(w,'#exp-modal'))&&/\.ics/.test(text(w,'#exp-modal'))&&/Summary/.test(text(w,'#exp-modal')));w.closeExport();
 const aw=await open('admin.html',A);await until(()=>/teacher/.test(text(aw,'#users')));
 aw.eval("ZF.filterRows('teacher','#users tr')");
 t('admin dashboard search bar filters user rows',aw.document.querySelectorAll('#users tr').length>1&&[...aw.document.querySelectorAll('#users tr')].slice(1).some(r=>r.style.display=='none'));
 const vfPage=await open('verify.html');t('public verify page renders cleanly',/Tamper-Evident Certificate Verifier/.test(text(vfPage,'body')));
 t('admin renders Recent Workspaces panel with seeded rows & filters',await until(()=>/Recent Workspaces/.test(text(aw,'#recent-ws'))&&/Fall 2026 CSE CBCS/.test(text(aw,'#recent-ws'))));
 const cw=await open('create-workspace.html',A);
 t('guided create-workspace wizard renders step 1 & stepper',await until(()=>/Create Planning Workspace/.test(text(cw,'body'))&&/1\. Select Workflow/.test(text(cw,'#stepper'))&&/CBCS Course Planner/.test(text(cw,'#step-body'))));
 cw.eval("pickMod('teams');nextStep()");
 t('guided create-workspace wizard advances to step 2 (details)',/2\. Workspace Details/.test(text(cw,'#step-body')));
 cw.eval("state.title='Spring Capstone Teams';nextStep()");
 t('guided create-workspace wizard advances to step 3 (input method) with summary',/3\. Input Method/.test(text(cw,'#step-body'))&&/Spring Capstone Teams/.test(text(cw,'#step-body'))&&/Ready to Create:/.test(text(cw,'#step-body')));
 const im=await open('imports.html?m=cbcs',A);await until(()=>im.document.getElementById('im-mod').options.length==4);
 im.eval('loadAltSample()');
 t('CSV mapper auto-maps unfamiliar headers and flags errors/duplicates',/2 Valid/.test(text(im,'#im-stats'))&&/1 Errors/.test(text(im,'#im-stats'))&&/1 Duplicates/.test(text(im,'#im-stats')));
 const mn=await open('manual.html?m=exam',A);await until(()=>mn.document.getElementById('f_roll'));
 mn.eval("document.getElementById('f_roll').value='IT-101';document.getElementById('f_branch').value='IT';addRec()");
 t('manual entry adds record and enables Create Workspace',text(mn,'#mn-cnt')=='1'&&!mn.document.getElementById('mn-go').disabled);
 w.eval("setPanel('vr')");t('workspace panel filter hides canvas and keeps validation visible',w.document.getElementById('main').style.display=='none'&&w.document.getElementById('vr').style.display=='');
 w.eval("setPanel('all')");
 // --- Track E USP UI checks: Why explainer, Diff modal, Accessibility & Fairness pills, Landing hero ---
 w.go('cbcs');w.load('cbcs');w.explainWhy();
 t('USP: ? Why panel explains unplaced courses / credit gap',w.document.getElementById('why-panel').style.display=='block'&&/Why can't I\?/.test(text(w,'#why-panel')));
 w.openDiff();t('USP: ⇄ Diff modal opens for current module',w.document.getElementById('diff-modal').classList.contains('open')&&/What-if Diff/.test(text(w,'#diff-modal')));w.document.getElementById('diff-modal').classList.remove('open');
 w.go('exam');w.load('exam');t('USP: exam shows ground-floor accessibility summary pill',/Ground floor:/.test(text(w,'#main')));
 w.go('tch');w.load('tch');t('USP: teacher schedule shows Load Fairness & Gap Score',/Load Fairness & Gap Score:/.test(text(w,'#main')));
 const lp=await open('index.html');t('landing page renders Campus Reimagined hero, dashboard image & USP section',/Campus/.test(text(lp,'h1'))&&/Reimagined/.test(text(lp,'h1'))&&!!lp.document.querySelector('img[src="/hero-dashboard.jpg"]')&&/Track E/.test(text(lp,'body')));
 t('landing page links directly to public Magazine',!!lp.document.querySelector('.hero-ctas a[href="/magazine.html"]')&&!!lp.document.querySelector('header a[href="/magazine.html"]'));
 const mp=await open('magazine.html');await until(()=>/Campus Magazine|No issues published yet/.test(text(mp,'body')));
 t('public magazine page renders without sign-in',/Campus/.test(text(mp,'h1'))&&/Magazine/.test(text(mp,'h1')));
 const stAch=await open('student.html',St);t('student portal includes Achievements upload panel',await until(()=>!!stAch.document.getElementById('ach-title')&&/My Achievements/.test(text(stAch,'#sec-ach'))));
 t('no uncaught script errors in any page',errs.length==0);if(errs.length)console.log(errs.slice(0,5));
 }catch(e){console.log('ERROR',e.stack);bad++}srv.kill();console.log(`\n${ok} passed, ${bad} failed`);process.exit(bad?1:0)})();
