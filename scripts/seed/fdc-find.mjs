// Busca candidatos en los CSV oficiales de USDA FDC (SR Legacy + FNDDS) para elegir IDs del seed.
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2];
const pats = process.argv.slice(3);
function parseCsvLine(l){const o=[];let c='',q=false;for(let i=0;i<l.length;i++){const ch=l[i];if(q){if(ch=='"'){if(l[i+1]=='"'){c+='"';i++}else q=false}else c+=ch}else if(ch=='"')q=true;else if(ch==','){o.push(c);c=''}else c+=ch}o.push(c);return o}
const foods=[];
for (const d of fs.readdirSync(root)) { const dir=path.join(root,d,d); const f=path.join(dir,'food.csv'); if(!fs.existsSync(f)) continue;
  for (const l of fs.readFileSync(f,'utf8').split(/\r?\n/).slice(1)) { if(!l) continue; const [id,dt,desc]=parseCsvLine(l); foods.push({id,dt,desc}); } }
for (const p of pats) { const re=new RegExp(p,'i'); const m=foods.filter(f=>re.test(f.desc)).slice(0,8); console.log('## '+p); for (const f of m) console.log(`  ${f.id} [${f.dt.replace('_food','').replace('survey_fndds','fndds')}] ${f.desc}`); }
