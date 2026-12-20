// Password hashing (scrypt) + stateless signed session tokens (survive Render restarts/spin-downs).
const crypto=require('crypto');
const SECRET=process.env.SESSION_SECRET||(console.warn('WARN: SESSION_SECRET not set — sessions reset on restart'),crypto.randomBytes(24).toString('hex'));
const b64=b=>Buffer.from(b).toString('base64url'),mac=s=>crypto.createHmac('sha256',SECRET).update(s).digest('base64url');
const hash=(p,s=crypto.randomBytes(8).toString('hex'))=>s+':'+crypto.scryptSync(p,s,32).toString('hex');
const chk=(p,h)=>{try{return crypto.timingSafeEqual(Buffer.from(hash(p,h.split(':')[0])),Buffer.from(h))}catch{return false}};
const sign=(u,days=7)=>{const p=b64(JSON.stringify({u,exp:Date.now()+days*864e5}));return p+'.'+mac(p)};
const verify=t=>{try{const[p,s]=String(t).split('.');if(!p||!s||s.length!==mac(p).length||!crypto.timingSafeEqual(Buffer.from(s),Buffer.from(mac(p))))return null;const o=JSON.parse(Buffer.from(p,'base64url'));return o.exp>Date.now()?o.u:null}catch{return null}};
module.exports={hash,chk,sign,verify};
