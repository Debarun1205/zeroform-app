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

function check(m,d){const e=[],w=[];
 if(m=='cbcs'){const seen={};for(const c of d.c)if(c.d!=null){const k=c.d+'-'+c.h;if(seen[k])e.push(`slot clash ${D[c.d]} ${c.h}:00 (${seen[k]} / ${c.name})`);seen[k]=c.name}}
 if(m=='exam'){const rolls=new Set();d.seats.forEach((s,i)=>{if(!s.s)return;const r=String(s.s.roll);if(s.bk)e.push(`${r} assigned to a broken desk (room ${s.room})`);if(rolls.has(r))e.push('duplicate roll '+r);rolls.add(r);
  const n=d.seats[i+1];if(n&&n.s&&n.room==s.room&&n.r==s.r&&n.c==s.c+1&&n.s.b==s.s.b)w.push(`same-branch neighbours ${r} / ${n.s.roll} in room ${s.room}`)})}
 if(m=='teams'){const rolls=new Set(),cnt={},f={};for(const x of d.st){const r=String(x.roll);if(rolls.has(r))e.push('duplicate roll '+r);rolls.add(r);if(x.t!=null){cnt[x.t]=(cnt[x.t]||0)+1;if(x.g=='F')f[x.t]=(f[x.t]||0)+1}}
  for(const t in cnt){if(d.size&&cnt[t]>d.size)e.push(`team ${+t+1} has ${cnt[t]} members (max ${d.size})`);if(d.minF&&(f[t]||0)<d.minF)w.push(`team ${+t+1} has fewer than ${d.minF} female member(s)`)}}
 if(m=='tch'){const P={},Rm={},g={},mc=d.R&&d.R.maxC;for(const l of d.lec)if(l.d!=null){const kp=`${l.prof}|${l.d}|${l.h}`,kr=`${l.room}|${l.d}|${l.h}`;
  if(P[kp])e.push(`Prof. ${l.prof} double-booked ${D[l.d]} ${l.h}:00`);if(Rm[kr])e.push(`room ${l.room} double-booked ${D[l.d]} ${l.h}:00`);P[kp]=Rm[kr]=1;(g[l.prof+'|'+l.d]=g[l.prof+'|'+l.d]||[]).push(l.h)}
  if(mc)for(const k in g){const hs=g[k].sort((a,b)=>a-b);let run=1;for(let i=1;i<hs.length;i++){run=hs[i]==hs[i-1]+1?run+1:1;if(run>mc){w.push(`Prof. ${k.split('|')[0]} exceeds ${mc} consecutive classes`);break}}}}
 return{errors:e,warnings:w}}
module.exports={summarize,bulk,derive,check};
