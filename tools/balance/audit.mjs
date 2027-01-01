// 84종 644경지를 원천 수치로 나란히 본다. 전투 표본 파일은 필요 없다.
// node tools/balance/audit.mjs [--full] [--json=파일] [--before=이전 파일]
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {C}=await import(root+'/topview/tests/descendant-contact-fixture.mjs');
const opt=k=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3),full=process.argv.includes('--full');
const rows=new Map(C.auditCases().map(({id,rank})=>[id+':'+rank,C.balanceRow(id,rank)]));
if(opt('json'))writeFileSync(opt('json'),JSON.stringify([...rows.values()]));
const old=opt('before')&&new Map(JSON.parse(readFileSync(opt('before'),'utf8')).map(r=>[r.id+':'+r.rank,r]));
const n=v=>String(+v.toFixed(1)),per=r=>r.cost?n(r.compare/r.cost):'∞';
const names={mage:'담허',archer:'설오',knight:'휘겸',occultist:'소단'};
const line=(id,ranks)=>{
  const list=ranks.map(r=>rows.get(id+':'+r)),[a]=list,z=list.at(-1),was=old?.get(id+':'+z.rank);
  return [id+' '+C.SKILLS[id].name,`SP ${a.sp}→${z.sp}`,`기력 ${a.cost}→${z.cost}`,`위력 ${n(a.power)}→${n(z.power)}`,`K ${a.k.toFixed(2)}`,`비교 ${n(a.compare)}→${n(z.compare)}`,
    `기력당 ${per(a)}→${per(z)}`,`다음 1SP ${ranks.slice(1).map(r=>n(rows.get(id+':'+r).compare-rows.get(id+':'+(r-1)).compare)).join(' ')}`,[a.why&&'K 근거: '+a.why,a.condition&&'조건: '+a.condition].filter(Boolean).join(' · '),...(was?[`이전 ${n(was.power)}/${was.cost}`]:[])].join(' | ');
};
const ranks=[1,2,3,4,5,6,7,8],values=row=>row.values.map(v=>`${v.label} ${v.value}`).join(', ');
for(const [cls,lines] of Object.entries(C.SKILL_LAYOUTS)){
  console.log(`\n${names[cls]}`);
  console.log(line({mage:'M01',archer:'A01',knight:'S00',occultist:'O01'}[cls],[1]));
  for(const id of lines.flat()){
    const [a,z]=[rows.get(id+':1'),rows.get(id+':8')];
    if(z.power>0)console.log(line(id,ranks));else console.log(`${id} ${C.SKILLS[id].name} | SP ${a.sp}→${z.sp} | 기력 ${a.cost}→${z.cost} | 1경지 ${values(a)} | 8경지 ${values(z)}`);
    if(full)for(const r of ranks)console.log('   '+r+' '+values(rows.get(id+':'+r)));
  }
}
const faults=C.balanceFaults();
console.log(`\n검사 ${rows.size}가지 · 이상 ${faults.length}`);for(const f of faults)console.log(f);
process.exit(faults.length?1:0);
