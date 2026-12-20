// npm run backup   (use: node --env-file=.env scripts/backup.js  to target your Neon DB)
const db=require('../src/db'),b=require('../src/backup'),fs=require('fs'),path=require('path');
(async()=>{await db.init();const d=await b.exportAll();fs.mkdirSync('backups',{recursive:true});
 const f=path.join('backups',`zeroform-${new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')}.json`);fs.writeFileSync(f,JSON.stringify(d));
 console.log('Saved',f,Object.fromEntries(Object.entries(d).filter(([,v])=>Array.isArray(v)).map(([k,v])=>[k,v.length])));process.exit(0)})().catch(e=>{console.error(e.message);process.exit(1)});
