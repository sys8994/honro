// 84종 전체와 모든 경지 644가지의 정량 검사. 표본은 skill-bench.mjs가 실제 전투 엔진에서 잰다.
// node tools/balance/audit.mjs 표본.json [--before=이전표본.json] [--full]
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {C}=await import(root+'/topview/tests/descendant-contact-fixture.mjs');
const read=file=>JSON.parse(readFileSync(file,'utf8')),args=process.argv.slice(2),file=args.find(a=>!a.startsWith('--'));
const BASIC={mage:'M01',archer:'A01',knight:'S00',occultist:'O01'},blank=C.defaults().heroes;
const hero=(cls,level,ranks={},statTraining=0)=>{const h={...blank[cls],ranks:{...blank[cls].ranks,...ranks},statTraining,xp:0};while(C.levelOf(h)<level)h.xp+=25;return h;};

export function analyse({level,rows}){
  const at=new Map(rows.map(r=>[r.id+':'+r.rank,r])),ctx={},out=new Map(),flags=[];
  for(const [cls,id] of Object.entries(BASIC)){
    const s=C.heroStats(hero(cls,level),cls),b=at.get(id+':1');
    ctx[cls]={basic:b.solo.direct,hp:s.hp,mp:s.mp,regen:s.regen,enemyHp:C.monsterStats('human',level).hp};
  }
  const sum=(a,b)=>a+b;
  for(const {id,rank} of C.auditCases()){
    const skill=C.SKILLS[id],cls=skill.cls;
    if(skill.passive)continue;
    const r=at.get(id+':'+rank);if(!r){flags.push([id,rank,'표본 없음']);continue;}
    const worth=C.skillWorth(r,ctx[cls]),short=C.battleWorth(worth.total,r.cost,C.AUDIT.short,ctx[cls]),long=C.battleWorth(worth.total,r.cost,C.AUDIT.long,ctx[cls]);
    out.set(id+':'+rank,{id,rank,cls,...worth,cost:r.cost,sp:C.investedPoints(id,rank),short:short.total/C.AUDIT.short,long:long.total/C.AUDIT.long,casts:long.casts});
  }
  // 경지 역전, 멈춘 경지
  for(const {id,rank} of C.auditCases())if(rank>1&&out.has(id+':'+rank)){
    const a=out.get(id+':'+(rank-1)),b=out.get(id+':'+rank),gain=b.long/a.long-1;
    if(b.total<a.total*.985)flags.push([id,rank,`한 번의 값 역전 ${(b.total/a.total-1)*100|0}%`]);
    else if(gain<.004&&b.total<a.total*1.004&&b.cost>=a.cost)flags.push([id,rank,'늘지 않는 경지']);
  }
  // 같은 직업의 중앙값에서 멀리 벗어난 기예
  const learned=[...out.values()].filter(v=>v.rank===8),median=a=>a.sort((x,y)=>x-y)[a.length>>1];
  for(const cls of Object.keys(BASIC)){
    const mine=learned.filter(v=>v.cls===cls),m=median(mine.map(v=>v.long)),q=median(mine.map(v=>v.total));
    for(const v of mine){
      if(v.long<m*.62)flags.push([v.id,8,`장기 값이 직업 중앙값의 ${(v.long/m*100)|0}%`]);
      if(v.long>m*1.7)flags.push([v.id,8,`장기 값이 직업 중앙값의 ${(v.long/m*100)|0}%`]);
      if(v.total<.95)flags.push([v.id,8,`한 번의 값 ${v.total.toFixed(2)} · 기본기보다 낮음`]);
      v.vsClass=v.long/m;v.vsCast=v.total/q;
    }
  }
  // 완전한 상위 호환: 더 싼 SP와 기력으로 모든 축에서 나은 다른 기예
  for(const v of learned)for(const w of learned)if(v!==w&&v.cls===w.cls&&w.cost<=v.cost&&w.sp<=v.sp&&
    ['damage','control','guard','support'].every(k=>w[k]>=v[k]*1.03+(v[k]?0:0))&&w.total>v.total*1.15)flags.push([v.id,8,`${w.id}가 모든 값에서 앞섬`]);
  // 패시브: 다음 1SP를 같은 1SP의 기초 단련과 견준다
  const passives=[];
  for(const [id,role] of Object.entries(C.SP_PASSIVE_ROLES)){
    const cls=C.SKILLS[id].cls,w=C.SP_ROLES[role];
    for(let rank=1;rank<=8;rank++){
      const row={id,rank};
      for(const s of C.SP_SCENARIOS){
        const base=C.spBuildAxes(hero(cls,level,{[id]:rank-1}),cls,s);
        const next=C.spMarginal(base,C.spBuildAxes(hero(cls,level,{[id]:rank}),cls,s),w).utility;
        const stat=C.spMarginal(base,C.spBuildAxes(hero(cls,level,{[id]:rank-1},1),cls,s),w).utility;
        row[s.id]=next;row[s.id+'Ratio']=next/stat;
      }
      if(row.mixedRatio<.5)flags.push([id,rank,`단련의 ${row.mixedRatio.toFixed(2)}배`]);
      if(rank>1&&row.builtRatio>3.2)flags.push([id,rank,`전문 빌드에서 단련의 ${row.builtRatio.toFixed(2)}배`]);
      passives.push(row);
    }
  }
  return {level,ctx,out,flags,passives,cases:out.size+passives.length};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const now=analyse(read(file)),prior=args.find(a=>a.startsWith('--before='))?.slice(9),old=prior&&analyse(read(prior)),full=args.includes('--full');
  const f=(v,n=2)=>v===undefined?'-':v.toFixed(n);
  console.log(`Lv${now.level} · 검사 ${now.cases}가지`);
  console.log('id 이름 | 계열 | 기력 r1→r8 | 한 번의 값 r1 r4 r8 | 피해/제어/방어/지원 r8 | 타수 | 짧은·긴 전투 | 직업 중앙값 대비'+(old?' | 이전 r8':''));
  for(const ids of Object.values(C.SKILL_LAYOUTS))for(const line of ids.slice(0,3))for(const id of line){
    const a=now.out.get(id+':1'),m=now.out.get(id+':4'),b=now.out.get(id+':8');if(!b)continue;
    console.log([id+' '+C.SKILLS[id].name,C.SKILLS[id].branch,`${a.cost}→${b.cost}`,[a,m,b].map(v=>f(v.total)).join(' '),[b.damage,b.control,b.guard,b.support].map(v=>f(v)).join('/'),f(b.hits,1),`${f(b.short)} ${f(b.long)}`,f(b.vsClass)+(old?` | ${f(old.out.get(id+':8')?.total)} ${f(old.out.get(id+':8')?.vsClass)}`:'')].join(' | '));
    if(full)console.log('   '+Array.from({length:8},(_,i)=>f(now.out.get(id+':'+(i+1)).total)).join(' '));
  }
  console.log('\n패시브 | 다음 1SP / 기초 단련 1SP (비활성 · 혼합 · 전문) r1 r2 r5 r8');
  for(const id of Object.keys(C.SP_PASSIVE_ROLES))console.log(id+' '+C.SKILLS[id].name,'|',[1,2,5,8].map(r=>now.passives.find(p=>p.id===id&&p.rank===r)).map(p=>`${f(p.offRatio,1)}·${f(p.mixedRatio,1)}·${f(p.builtRatio,1)}`).join(' | '));
  console.log('\n표시');for(const v of now.flags)console.log(v.join(' '));
  process.exit(0);
}
