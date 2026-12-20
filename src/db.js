// DB adapter: Postgres via DATABASE_URL (Neon/Supabase/Render) or embedded PGlite for zero-setup local dev/tests.
const fs=require('fs'),path=require('path'),A=require('./auth');let pool,pg,mode;
const rows=r=>r.rows;
async function init(){const SQL=fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8');
 if(process.env.DATABASE_URL){const{Pool}=require('pg'),u=process.env.DATABASE_URL;
  pool=new Pool({connectionString:u,ssl:/localhost|127\.0\.0\.1/.test(u)?false:{rejectUnauthorized:false},max:5,idleTimeoutMillis:20000});await pool.query(SQL);mode='postgres'}
 else{const{PGlite}=require('@electric-sql/pglite'),dir=path.join(process.env.DATA_DIR||path.join(__dirname,'..','data'),'pg');fs.mkdirSync(dir,{recursive:true});pg=new PGlite(dir);await pg.exec(SQL);mode='pglite'}
 const[{n}]=await q('select count(*)::int as n from users');
 if(!n){const ins=(u,p,r,nm,x={})=>q('insert into users(username,pw_hash,role,name,roll,team_roll,prof) values($1,$2,$3,$4,$5,$6,$7)',[u,A.hash(p),r,nm,x.roll||null,x.team||null,x.prof||null]);
  await ins('admin',process.env.ADMIN_PASSWORD||'admin123','admin','Exam Cell Admin');
  if(process.env.SEED_DEMO!=='false'){await ins('teacher','teach123','teacher','Prof. Sen',{prof:'Sen'});await ins('student','stud123','student','Riya Banerjee',{roll:'IT-042',team:'14'})}}
 return mode}
const q=(sql,p=[])=>(pool?pool.query(sql,p):pg.query(sql,p)).then(rows);
async function tx(fn){if(pool){const c=await pool.connect();try{await c.query('BEGIN');const r=await fn((s,p=[])=>c.query(s,p).then(rows));await c.query('COMMIT');return r}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
 return pg.transaction(t=>fn((s,p=[])=>t.query(s,p).then(rows)))}
module.exports={init,q,tx,mode:()=>mode};
