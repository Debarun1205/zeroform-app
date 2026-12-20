// Publication helpers: summaries, derived query rows, and SERVER-SIDE VALIDATION (hard errors reject, soft ones warn).
const D=['Mon','Tue','Wed','Thu','Fri'];
function summarize(m,d){if(m=='exam'){const s=d.seats;return `${s.filter(x=>x.s).length} seated, ${s.filter(x=>x.bk).length} broken desks`}
 if(m=='teams')return `${d.st.length} students, ${new Set(d.st.map(x=>x.t).filter(t=>t!=null)).size} teams`;
 if(m=='tch')return `${d.lec.filter(x=>x.d!=null).length}/${d.lec.length} lectures placed`;
 const p=d.c.filter(x=>x.d!=null);return `${p.length} courses, ${p.reduce((a,c)=>a+c.cr,0)} credits`}
async function bulk(run,t,cols,rs){for(let i=0;i<rs.length;i+=1500){const part=rs.slice(i,i+1500),n=cols.length;
 await run(`insert into ${t}(${cols}) values ${part.map((_,r)=>'('+cols.map((_,c)=>'$'+(r*n+c+1)).join(',')+')').join(',')}`,part.flat())}}
async function derive(m,d,id,run){
 if(m=='exam')await bulk(run,'seat_assignments',['pub_id','roll','branch','room','row_no','seat_no'],d.seats.filter(x=>x.s).map(x=>[id,String(x.s.roll),x.s.b,x.room,x.r+1,x.c+1]));
 if(m=='teams')await bulk(run,'team_members',['pub_id','roll','name','gender','skill','team_no'],d.st.filter(x=>x.t!=null).map(x=>[id,String(x.roll),x.name,x.g,x.skill,x.t+1]));
 if(m=='tch')await bulk(run,'lectures',['pub_id','prof','subject','room','day','hour'],d.lec.filter(x=>x.d!=null).map(x=>[id,x.prof,x.sub,x.room,x.d,x.h]))}

function report(m,d){
 const items=[];let placed=0,total=0;
 const add=(severity,code,message,affected=[],suggestion='')=>items.push({severity,code,message,affected,suggestion});
 if(m=='cbcs'){const cs=d.c||[];total=cs.length;placed=cs.filter(c=>c.d!=null).length;
  const seen={};let clashes=0;for(const c of cs)if(c.d!=null){const k=c.d+'-'+c.h;
   if(seen[k]){clashes++;add('fail','CBCS_SLOT_CLASH',`slot clash ${D[c.d]} ${c.h}:00 (${seen[k]} / ${c.name})`,[seen[k],c.name],'Drag one course to a free slot.')}
   seen[k]=c.name}
  if(!clashes)add('pass','CBCS_NO_CLASH','No timetable slot clashes',[]);
  const cr=cs.filter(c=>c.d!=null).reduce((a,c)=>a+(+c.cr||0),0),tg=(d.R&&+d.R.target)||0;
  if(tg&&cr<tg)add('warn','CBCS_CREDIT_TARGET',`${cr}/${tg} credits scheduled`,[],'Add or unlock courses to reach the target credit load.');
  else if(tg)add('pass','CBCS_CREDIT_TARGET',`Credit target met (${cr}/${tg} credits)`,[])}
 if(m=='exam'){const ss=d.seats||[];total=(d.st||[]).length||ss.filter(x=>x.s).length;placed=ss.filter(x=>x.s).length;
  const rolls=new Set();let broken=0,dups=0,adj=0;
  ss.forEach((s,i)=>{if(!s.s)return;const r=String(s.s.roll);
   if(s.bk){broken++;add('fail','EXAM_BROKEN_DESK',`${r} assigned to a broken desk (room ${s.room})`,[r,`Room ${s.room}`],'Move student to an available desk.')}
   if(rolls.has(r)){dups++;add('fail','EXAM_DUP_ROLL','duplicate roll '+r,[r],'Remove the duplicate seat assignment.')}rolls.add(r);
   const n=ss[i+1];if(n&&n.s&&n.room==s.room&&n.r==s.r&&n.c==s.c+1&&n.s.b==s.s.b){adj++;add('warn','EXAM_SAME_BRANCH',`same-branch neighbours ${r} / ${n.s.roll} in room ${s.room}`,[r,String(n.s.roll)],'Swap one desk with another branch.')}});
  if(!broken)add('pass','EXAM_NO_BROKEN','No students on broken desks',[]);
  if(!dups)add('pass','EXAM_NO_DUP','No duplicate roll numbers',[]);
  if(!adj)add('pass','EXAM_BRANCH_ALT','Branches separated across adjacent seats',[])}
 if(m=='teams'){const st=d.st||[];total=st.length;placed=st.filter(x=>x.t!=null).length;
  const rolls=new Set(),cnt={},f={};let dups=0,over=0,lowF=0;
  for(const x of st){const r=String(x.roll);if(rolls.has(r)){dups++;add('fail','TEAM_DUP_ROLL','duplicate roll '+r,[r],'Keep each roll in only one record.')}rolls.add(r);
   if(x.t!=null){cnt[x.t]=(cnt[x.t]||0)+1;if(x.g=='F')f[x.t]=(f[x.t]||0)+1}}
  for(const t in cnt){if(d.size&&cnt[t]>d.size){over++;add('fail','TEAM_OVERSIZE',`team ${+t+1} has ${cnt[t]} members (max ${d.size})`,[`Team ${+t+1}`],'Move an extra member to another team.')}
   if(d.minF&&(f[t]||0)<d.minF){lowF++;add('warn','TEAM_MIN_FEMALE',`team ${+t+1} has fewer than ${d.minF} female member(s)`,[`Team ${+t+1}`],'Swap members to meet the minimum rule.')}}
  if(!dups)add('pass','TEAM_NO_DUP','No duplicate roll numbers',[]);
  if(!over)add('pass','TEAM_SIZE_OK','All teams within max size',[]);
  if(d.minF&&!lowF)add('pass','TEAM_MIN_FEMALE','All teams meet minimum female rule',[])}
 if(m=='tch'){const lec=d.lec||[];total=lec.length;placed=lec.filter(l=>l.d!=null).length;
  const P={},Rm={},g={},mc=d.R&&d.R.maxC;let pc=0,rc=0,cc=0;
  for(const l of lec)if(l.d!=null){const kp=`${l.prof}|${l.d}|${l.h}`,kr=`${l.room}|${l.d}|${l.h}`;
   if(P[kp]){pc++;add('fail','TCH_PROF_CLASH',`Prof. ${l.prof} double-booked ${D[l.d]} ${l.h}:00`,[l.prof,`${D[l.d]} ${l.h}:00`],'Move one lecture to a different slot.')}
   if(Rm[kr]){rc++;add('fail','TCH_ROOM_CLASH',`room ${l.room} double-booked ${D[l.d]} ${l.h}:00`,[`Room ${l.room}`,`${D[l.d]} ${l.h}:00`],'Assign a free room or slot.')}
   P[kp]=Rm[kr]=1;(g[l.prof+'|'+l.d]=g[l.prof+'|'+l.d]||[]).push(l.h)}
  if(mc)for(const k in g){const hs=g[k].sort((a,b)=>a-b);let run=1;for(let i=1;i<hs.length;i++){run=hs[i]==hs[i-1]+1?run+1:1;
   if(run>mc){cc++;const pr=k.split('|')[0];add('warn','TCH_MAX_CONSEC',`Prof. ${pr} exceeds ${mc} consecutive classes`,[pr],'Spread one lecture to another day or hour.');break}}}
  if(!pc)add('pass','TCH_NO_PROF_CLASH','No teacher double-bookings',[]);
  if(!rc)add('pass','TCH_NO_ROOM_CLASH','No room double-bookings',[]);
  if(mc&&!cc)add('pass','TCH_MAX_CONSEC',`No teacher exceeds ${mc} consecutive classes`,[])}
 const fail=items.filter(x=>x.severity=='fail').length,warn=items.filter(x=>x.severity=='warn').length,pass=items.filter(x=>x.severity=='pass').length;
 return{module:m,ok:fail==0,counts:{pass,fail,warn,placed,total},items}}
function check(m,d){const r=report(m,d);return{errors:r.items.filter(x=>x.severity=='fail').map(x=>x.message),warnings:r.items.filter(x=>x.severity=='warn').map(x=>x.message)}}
module.exports={summarize,bulk,derive,check,report};
