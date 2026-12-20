// UI smoke test: loads the REAL pages in jsdom against the REAL server/DB and drives them. `npm run test:ui`
const{JSDOM,VirtualConsole}=require('jsdom'),{spawn}=require('child_process'),os=require('os'),fs=require('fs'),path=require('path');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zfui-')),PORT=8457,B='http://localhost:'+PORT;
const srv=spawn('node',['server.js'],{cwd:__dirname,env:{...process.env,PORT,DATA_DIR:dir,SESSION_SECRET:'ui'},stdio:'ignore'});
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
 w.cycleLang();t('language pill cycles EN → বাংলা',text(w,'#langBtn')=='বাংলা');w.cycleLang();w.cycleLang();
 await w.interpret('Build a 20-credit timetable, avoid 8 AM labs, keep Friday afternoon free');
 t('AI interpret renders confirmation chips + tier badge',await until(()=>/built-in/.test(text(w,'#proposals'))&&w.document.querySelectorAll('#proposals .pchip').length==3));
 w.toggleHard(0);t('confirmation chip hard/soft toggle works',text(w,'#proposals .pchip .ht')=='SOFT');
 w.dismissProposals();t('dismiss clears chips without changing state',w.document.getElementById('proposals').style.display=='none'&&ev("S.cbcs.c.filter(c=>c.d!=null).length")==0);
 await w.interpret('Build a 20-credit timetable, avoid 8 AM labs, keep Friday afternoon free');
 w.applyProposals();t('applyProposals runs solver from confirmed chips',ev("S.cbcs.c.filter(c=>c.d!=null).reduce((a,c)=>a+c.cr,0)")==20);
 w.undo();
 w.run('Build a 20-credit timetable, avoid 8 AM labs, keep Friday afternoon free');
 const cr=()=>ev("S.cbcs.c.filter(c=>c.d!=null).reduce((a,c)=>a+c.cr,0)");t('CBCS: command builds a 20-credit clash-free plan',cr()==20&&!ev("S.cbcs.c.some(c=>c.d==4&&c.h>=13)"));
 t('validation report panel renders ALL CHECKS PASS on clean CBCS',/ALL CHECKS PASS/.test(text(w,'#vr'))&&/20\/20 credits/.test(text(w,'#vr')));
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
 {const vw=await open('workspace.html?m=exam',A);await until(()=>vw.eval('S.exam&&S.exam.seats.length'));
  vw.eval(`S.exam.seats.push({room:101,r:0,c:0,bk:true,s:{roll:${JSON.stringify(evil)},b:'IT'}});render()`);await sleep(200);
  t('XSS-safe: workspace: validation report panel (hostile text)',/<img/.test(text(vw,'#vr'))&&!vw.__xss&&!vw.document.querySelector('#vr img[src="x"]'))}
 t('no uncaught script errors in any page',errs.length==0);if(errs.length)console.log(errs.slice(0,5));
 }catch(e){console.log('ERROR',e.stack);bad++}srv.kill();console.log(`\n${ok} passed, ${bad} failed`);process.exit(bad?1:0)})();
