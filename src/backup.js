// Full logical backup/restore (JSON). Derived query tables are rebuilt on restore. Gemini key is intentionally excluded.
const{q,tx}=require('./db'),{derive}=require('./publish');
const T={users:'select * from users order by created_at',publications:'select * from publications order by module,version',plans:'select * from plans order by username,version',
 change_requests:'select * from change_requests order by id',audit_log:'select * from audit_log order by id'};
async function exportAll(){const o={app:'zeroform-ai',format:1,at:new Date().toISOString()};for(const k in T)o[k]=await q(T[k]);return o}
async function importAll(d){return tx(async run=>{const out={users:0,publications:0,plans:0,requests:0};
 for(const u of d.users||[]){const r=await run('insert into users(username,pw_hash,role,name,roll,team_roll,prof,active,created_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict(username) do nothing returning username',[u.username,u.pw_hash,u.role,u.name,u.roll,u.team_roll,u.prof,u.active,u.created_at]);out.users+=r.length}
 for(const p of d.publications||[]){const r=await run('insert into publications(module,version,label,summary,data,created_by,created_at) values($1,$2,$3,$4,$5,$6,$7) on conflict(module,version) do nothing returning id::text as id',[p.module,p.version,p.label,p.summary,JSON.stringify(p.data),p.created_by,p.created_at]);
  if(r.length){await derive(p.module,p.data,r[0].id,run);out.publications++}}
 for(const p of d.plans||[]){const r=await run('insert into plans(username,version,data,created_at) values($1,$2,$3,$4) on conflict(username,version) do nothing returning id',[p.username,p.version,JSON.stringify(p.data),p.created_at]);out.plans+=r.length}
 if(!(await run('select 1 from change_requests limit 1')).length)for(const r of d.change_requests||[]){await run('insert into change_requests(requested_by,body,status,decided_by,created_at,decided_at) values($1,$2,$3,$4,$5,$6)',[r.requested_by,r.body,r.status,r.decided_by,r.created_at,r.decided_at]);out.requests++}
 if((await run('select count(*)::int n from audit_log'))[0].n<2)for(const a of d.audit_log||[])await run('insert into audit_log(created_at,actor,action,detail) values($1,$2,$3,$4)',[a.created_at,a.actor,a.action,a.detail]);
 return out})}
module.exports={exportAll,importAll};
