const fs=require('fs'),path=require('path');const D=path.join(__dirname,'out');
const strip=s=>String(s).replace(/<[^>]+>/g,'');
for(const s of process.argv.slice(2)){const j=JSON.parse(fs.readFileSync(path.join(D,s+'.json'),'utf8'));
console.log('\n##### '+j.name+' | '+j.region+' | '+j.start+(j.circa?'c':'')+' .. '+j.end+(j.endCirca?'c':'')+(j.span?' | span: '+j.span:''));
console.log('INFO: '+strip(j.info||''));
for(const [k,v] of Object.entries(j.facts||{}))console.log('  '+k+': '+strip(v));
(j.t||[]).forEach(x=>console.log('  T: '+strip(x)));console.log('  DYK: '+strip(j.dyk||''));
(j.ev||[]).forEach(e=>console.log('  EV '+e[0]+': '+strip(e[1])));
console.log('  SUMMARY: '+strip(j.summary||''));
const sec=j.sections||{};for(const k of (process.env.SECS||'opponents').split(','))console.log('  ['+k+'] '+strip(sec[k]||''));}
