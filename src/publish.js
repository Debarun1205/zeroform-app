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

// Structured validation report (CP-63). One model for all four workflows: {severity, code, message, affected, fix}.
// Hard errors (severity "error") reject a publish; warnings publish but need attention. check() below is the legacy string view.
const FIX={
 CBCS_SLOT_CLASH:'Move one of the two courses to a free slot, or remove one from the plan.',
 CBCS_CREDITS_TARGET:'Add or remove a course, or change the credit target and press Apply & arrange.',
 CBCS_LAB_AVOIDED_HOUR:'Move the lab to another hour, or drop the "avoid" rule.',
 CBCS_FREE_WINDOW:'Move the course out of the protected window, or remove the "keep free" rule.',
 EXAM_BROKEN_DESK:'Move the candidate to a working desk, or mark the desk usable again.',
 EXAM_DUPLICATE_ROLL:'Keep one seat for this roll number and clear the other.',
 EXAM_SAME_BRANCH:'Swap one candidate with a neighbour from another branch.',
 EXAM_UNSEATED:'Free a desk (undo a broken-desk mark) or add room capacity, then re-arrange.',
 TEAMS_DUPLICATE_ROLL:'Check the student list: this roll number appears more than once.',
 TEAMS_OVER_SIZE:'Move a student to a team with space, or raise the team size.',
 TEAMS_MIN_FEMALE:'Swap a student between teams, or lower the minimum.',
 TEAMS_UNASSIGNED:'Drag the remaining students into a team, or press Apply & arrange.',
 TCH_PROF_DOUBLE:'Move one of the lectures to a different slot.',
 TCH_ROOM_DOUBLE:'Move one lecture to another room or slot.',
 TCH_MAX_CONSECUTIVE:'Insert a gap between the lectures, or raise the consecutive limit.',
 TCH_OUTSIDE_WINDOW:'Move the lecture inside the working hours, or widen the window.',
 TCH_PROF_DAY:'Move the lecture to one of the days this professor is available.',
 TCH_UNPLACED:'Drag the lecture onto the grid; a slot that is free for the professor and room will be accepted.',
};
function report(m,d){
 const items=[];let stats={placed:0,total:0,unit:'items'};
 const add=(severity,code,message,affected=[])=>items.push({severity,code,message,affected:affected.map(String).slice(0,10),fix:FIX[code]});
 const hrs=h=>`${h}:00`;
 if(m=='cbcs'){const seen={},R=d.R||{},placed=d.c.filter(c=>c.d!=null),warned=new Set();
  for(const c of d.c)if(c.d!=null){const k=c.d+'-'+c.h;if(seen[k])add('error','CBCS_SLOT_CLASH',`slot clash ${D[c.d]} ${hrs(c.h)} (${seen[k]} / ${c.name})`,[seen[k],c.name]);seen[k]=c.name}
  const cr=placed.reduce((a,c)=>a+(+c.cr||0),0);stats={placed:placed.length,total:d.c.length,unit:'courses placed',credits:cr};
  if(R.target&&cr!=R.target)add('warning','CBCS_CREDITS_TARGET',`plan has ${cr} credits, target is ${R.target}`);
  for(const c of placed){
   if(R.avoid!=null&&c.type=='lab'&&c.h==R.avoid)add('warning','CBCS_LAB_AVOIDED_HOUR',`${c.name} (lab) starts at ${hrs(c.h)}, which you asked to avoid`,[c.name]);
   for(const f of R.free||[])if(f.d==c.d&&(f.p=='all'||(f.p=='am'?c.h<12:c.h>=12))&&!warned.has(c.name)){warned.add(c.name);add('warning','CBCS_FREE_WINDOW',`${c.name} is on ${D[c.d]} ${hrs(c.h)}, which you asked to keep free`,[c.name])}}}
 if(m=='exam'){const rolls=new Set();d.seats.forEach((s,i)=>{if(!s.s)return;const r=String(s.s.roll);
   if(s.bk)add('error','EXAM_BROKEN_DESK',`${r} assigned to a broken desk (room ${s.room})`,[r,'room '+s.room]);
   if(rolls.has(r))add('error','EXAM_DUPLICATE_ROLL','duplicate roll '+r,[r]);rolls.add(r);
   const n=d.seats[i+1];if(n&&n.s&&n.room==s.room&&n.r==s.r&&n.c==s.c+1&&n.s.b==s.s.b)add('warning','EXAM_SAME_BRANCH',`same-branch neighbours ${r} / ${n.s.roll} in room ${s.room}`,[r,n.s.roll])});
  const seated=d.seats.filter(x=>x.s).length,total=Array.isArray(d.st)?d.st.length:seated;stats={placed:seated,total,unit:'candidates seated'};
  if(total>seated)add('warning','EXAM_UNSEATED',`${total-seated} candidate(s) have no seat`)}
 if(m=='teams'){const rolls=new Set(),cnt={},f={};for(const x of d.st){const r=String(x.roll);if(rolls.has(r))add('error','TEAMS_DUPLICATE_ROLL','duplicate roll '+r,[r]);rolls.add(r);if(x.t!=null){cnt[x.t]=(cnt[x.t]||0)+1;if(x.g=='F')f[x.t]=(f[x.t]||0)+1}}
  for(const t in cnt){if(d.size&&cnt[t]>d.size)add('error','TEAMS_OVER_SIZE',`team ${+t+1} has ${cnt[t]} members (max ${d.size})`,['team '+(+t+1)]);if(d.minF&&(f[t]||0)<d.minF)add('warning','TEAMS_MIN_FEMALE',`team ${+t+1} has fewer than ${d.minF} female member(s)`,['team '+(+t+1)])}
  const un=d.st.filter(x=>x.t==null);stats={placed:d.st.length-un.length,total:d.st.length,unit:'students in teams'};
  if(un.length)add('warning','TEAMS_UNASSIGNED',`${un.length} student(s) are not in a team`,un.map(x=>x.name||x.roll))}
 if(m=='tch'){const P={},Rm={},g={},R=d.R||{},mc=R.maxC;
  for(const l of d.lec)if(l.d!=null){const kp=`${l.prof}|${l.d}|${l.h}`,kr=`${l.room}|${l.d}|${l.h}`;
   if(P[kp])add('error','TCH_PROF_DOUBLE',`Prof. ${l.prof} double-booked ${D[l.d]} ${hrs(l.h)}`,[l.prof,l.sub]);
   if(Rm[kr])add('error','TCH_ROOM_DOUBLE',`room ${l.room} double-booked ${D[l.d]} ${hrs(l.h)}`,['room '+l.room,l.sub]);P[kp]=Rm[kr]=1;(g[l.prof+'|'+l.d]=g[l.prof+'|'+l.d]||[]).push(l.h)}
  if(mc)for(const k in g){const hs=g[k].sort((a,b)=>a-b);let run=1;for(let i=1;i<hs.length;i++){run=hs[i]==hs[i-1]+1?run+1:1;if(run>mc){add('warning','TCH_MAX_CONSECUTIVE',`Prof. ${k.split('|')[0]} exceeds ${mc} consecutive classes`,[k.split('|')[0]]);break}}}
  const only=R.only||{};
  for(const l of d.lec)if(l.d!=null){
   if(R.from!=null&&R.to!=null&&(l.h<R.from||l.h>=R.to))add('warning','TCH_OUTSIDE_WINDOW',`${l.sub} (Prof. ${l.prof}) at ${D[l.d]} ${hrs(l.h)} is outside ${hrs(R.from)}–${hrs(R.to)}`,[l.sub,l.prof]);
   if(Array.isArray(only[l.prof])&&!only[l.prof].includes(l.d))add('warning','TCH_PROF_DAY',`Prof. ${l.prof} is set to teach only ${only[l.prof].map(x=>D[x]).join(', ')}, but ${l.sub} is on ${D[l.d]}`,[l.prof,l.sub])}
  const un=d.lec.filter(l=>l.d==null);stats={placed:d.lec.length-un.length,total:d.lec.length,unit:'lectures placed'};
  if(un.length)add('warning','TCH_UNPLACED',`${un.length} lecture(s) not placed`,un.map(l=>`${l.sub} (${l.prof})`))}
 const errors=items.filter(i=>i.severity=='error').length;
 return{module:m,items,counts:{errors,warnings:items.length-errors},stats,publishable:errors==0};
}
function check(m,d){const r=report(m,d);return{errors:r.items.filter(i=>i.severity=='error').map(i=>i.message),warnings:r.items.filter(i=>i.severity=='warning').map(i=>i.message)}}
module.exports={summarize,bulk,derive,check,report};
