// npm run restore -- backups/file.json   (idempotent: existing rows are kept)
const db=require('../src/db'),b=require('../src/backup'),fs=require('fs');
(async()=>{const f=process.argv[2];if(!f)throw Error('usage: node scripts/restore.js <backup.json>');await db.init();
 console.log('Restored',await b.importAll(JSON.parse(fs.readFileSync(f))));process.exit(0)})().catch(e=>{console.error(e.message);process.exit(1)});
