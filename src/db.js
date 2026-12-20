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
 if(process.env.SEED_DEMO!=='false'){
  const[{hasSt}]=await q("select count(*)::int as \"hasSt\" from users where username='student'");
  if(hasSt){
   const[{n:an}]=await q('select count(*)::int as n from attendance');
   if(!an){const rows=[['student','IT-042','Machine Learning','2026-12-15','present','teacher'],['student','IT-042','Machine Learning','2026-12-17','present','teacher'],['student','IT-042','Machine Learning','2026-12-19','absent','teacher'],['student','IT-042','Operating Systems','2026-12-16','present','teacher'],['student','IT-042','Operating Systems','2026-12-18','present','teacher'],['student','IT-042','Database Systems','2026-12-16','present','teacher'],['student','IT-042','Database Systems','2026-12-19','late','teacher']];
    for(const r of rows)await q('insert into attendance(student_username,roll,subject,session_date,status,marked_by) values($1,$2,$3,$4,$5,$6) on conflict do nothing',r)}
   const[{n:fn}]=await q('select count(*)::int as n from feedback');
   if(!fn)await q('insert into feedback(student_username,prof,subject,rating,comment) values($1,$2,$3,$4,$5)',['student','Sen','Machine Learning',5,'Clear explanations and well-paced lab demos.']);
   const[{n:nn}]=await q('select count(*)::int as n from notices');
   if(!nn){await q('insert into notices(title,body,category,created_by) values($1,$2,$3,$4)',['End-Sem Exam Seating Published','Check your room, row, and seat inside the Student Portal before reporting.','exam','admin']);
    await q('insert into notices(title,body,category,created_by) values($1,$2,$3,$4)',['Hack Sangram Demo Day','Submit team presentations and project links by 5:00 PM today.','event','admin']);
    await q('insert into notices(title,body,category,created_by) values($1,$2,$3,$4)',['Semester 5 Fee Deadline','Tuition & lab fee installment due 31 Dec 2026.','fee','admin'])}
   const[{n:fe}]=await q('select count(*)::int as n from fees');
   if(!fe){await q('insert into fees(student_username,title,amount_inr,due_date,status) values($1,$2,$3,$4,$5)',['student','Semester 5 Tuition Fee',42500,'2026-10-15','paid']);
    await q('insert into fees(student_username,title,amount_inr,due_date,status) values($1,$2,$3,$4,$5)',['student','Exam & Lab Fee',3500,'2026-12-31','due'])}
   const[{n:lb}]=await q('select count(*)::int as n from library_books');
   if(!lb){await q('insert into library_books(title,author,status,issued_to,due_date) values($1,$2,$3,$4,$5)',['Pattern Recognition & Machine Learning','C. Bishop','issued','student','2026-12-28']);
    await q('insert into library_books(title,author,status) values($1,$2,$3)',['Operating System Concepts','Silberschatz','available']);
    await q('insert into library_books(title,author,status) values($1,$2,$3)',['Database System Concepts','Korth & Sudarshan','available']);
    await q('insert into library_books(title,author,status) values($1,$2,$3)',['Computer Networks','A. Tanenbaum','available'])}
   const[{n:ce}]=await q('select count(*)::int as n from campus_events');
   if(!ce){await q('insert into campus_events(title,event_date,venue,category,votes) values($1,$2,$3,$4,$5)',['Hack Sangram — Kernel 1.0','2026-12-20','Auditorium A','competition',24]);
    await q('insert into campus_events(title,event_date,venue,category,votes) values($1,$2,$3,$4,$5)',['AI/ML Paper Reading Circle','2026-12-23','Seminar Hall 2','club',11]);
    await q('insert into campus_events(title,event_date,venue,category,votes) values($1,$2,$3,$4,$5)',['Annual Coding League','2026-12-29','Lab Complex 1','competition',18])}
   const[{n:pl}]=await q('select count(*)::int as n from placements');
   if(!pl){await q('insert into placements(company,role_title,drive_date,eligibility,status) values($1,$2,$3,$4,$5)',['Acme Cloud Labs','SWE Intern (2027)','2027-01-12','CGPA ≥ 7.0 · IT/CSE/ECE','open']);
    await q('insert into placements(company,role_title,drive_date,eligibility,status) values($1,$2,$3,$4,$5)',['DataBridge AI','ML Engineer Trainee','2027-01-19','CGPA ≥ 7.5 · IT/CSE','open'])}
   const[{n:wn}]=await q('select count(*)::int as n from workspaces');
   if(!wn){
    await q('insert into workspaces(owner,title,module,lifecycle,data_state,version,data) values($1,$2,$3,$4,$5,$6,$7)',['admin','Fall 2026 CSE CBCS Course Plan (Sample)','cbcs','GENERATED','Sample',1,'{}']);
    await q('insert into workspaces(owner,title,module,lifecycle,data_state,version,data) values($1,$2,$3,$4,$5,$6,$7)',['admin','Capstone Project Team Roster (Sample)','teams','VALIDATED','Sample',2,'{}']);
    await q('insert into workspaces(owner,title,module,lifecycle,data_state,version,data) values($1,$2,$3,$4,$5,$6,$7)',['admin','Mid-Semester Hall Seating Block C (Sample)','exam','NEEDS_REVIEW','Sample',1,'{}']);
    await q('insert into workspaces(owner,title,module,lifecycle,data_state,version,data) values($1,$2,$3,$4,$5,$6,$7)',['admin','Department Faculty Weekly Timetable (Sample)','tch','DRAFT','Sample',1,'{}'])}
   const[{n:ac}]=await q('select count(*)::int as n from achievements');
   if(!ac){
    const demoAch=[
     ['student','research','Low-Power Edge Inference for Smart Campus Sensors','Published peer-reviewed work on quantized tinyML models for occupancy and energy monitoring across lecture halls.','IEEE Access 2026','https://ieeexplore.ieee.org/','2026-12','featured','admin'],
     ['student','cgpa','Semester 5 Academic Excellence — Rank 1','Achieved top department standing across core CS, ML, DBMS, and Cloud labs with zero backlogs.','9.62 CGPA','','2026-12','featured','admin'],
     ['student','certificate','AWS Certified Cloud Practitioner','Completed foundational cloud architecture, IAM security, and cost optimization certification.','Score 912/1000','https://aws.amazon.com/certification/','2026-12','approved','admin'],
     ['student','award','Winner — Hack Sangram (Kernel 1.0)','Built ZeroForm AI: a multimodal scan-speak-drag campus workspace with deterministic clash verification.','1st Place','','2026-12','approved','admin'],
     ['student','research','Transformer Pruning for Regional Language ASR','Co-authored study improving Bengali and Hindi speech command latency by reducing attention heads.','ACL Workshop 2026','','2026-12','approved','admin'],
     ['student','certificate','DeepLearning.AI Generative AI with LLMs','Completed hands-on fine-tuning, RLHF, and RAG evaluation labs.','Verified Certificate','https://www.coursera.org/','2026-12','pending',null]];
    for(const a of demoAch)await q('insert into achievements(username,category,title,description,metric,link_url,month_key,status,reviewed_by) values($1,$2,$3,$4,$5,$6,$7,$8,$9)',a)}
   const[{n:mg}]=await q('select count(*)::int as n from magazines');
   if(!mg){
    const pubRows=await q("select a.id::int as id,u.name as student,coalesce(u.roll,'') as roll,a.category,a.title,a.description,a.metric,a.link_url as link,a.file_name as \"fileName\",a.file_mime as \"fileMime\",a.file_data as \"fileData\",a.month_key as month,a.status from achievements a join users u on u.username=a.username where a.status in ('approved','featured') order by (a.status='featured') desc,a.created_at desc");
    if(pubRows.length)await q('insert into magazines(month_key,title,editorial,featured_ids,snapshot,published_by) values($1,$2,$3,$4,$5,$6)',
     ['2026-12','ZeroForm Campus Digest — Winter 2026','Welcome to our inaugural open-access monthly magazine! Here we celebrate student research breakthroughs, cloud & AI certifications, hackathon wins, and academic excellence across the campus.',JSON.stringify(pubRows.map(r=>r.id)),JSON.stringify(pubRows),'admin'])}
  }}
 return mode}
const q=(sql,p=[])=>(pool?pool.query(sql,p):pg.query(sql,p)).then(rows);
async function tx(fn){if(pool){const c=await pool.connect();try{await c.query('BEGIN');const r=await fn((s,p=[])=>c.query(s,p).then(rows));await c.query('COMMIT');return r}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
 return pg.transaction(t=>fn((s,p=[])=>t.query(s,p).then(rows)))}
module.exports={init,q,tx,mode:()=>mode};
