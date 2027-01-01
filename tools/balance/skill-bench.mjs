// 액티브 기예의 실측 표본. 정식 WorldCombatEngine에서 실제로 조준·시전하고 사라질 때까지 물리 스텝을 돌린다.
// node tools/balance/skill-bench.mjs [--out=파일] [--level=15] [--ids=M06,M02] [--jobs=3]
import {fork} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const opt=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
// 적의 레벨. 동행은 그에 맞는 레벨(heroLevelFor)로 잰다.
const level=+opt('level',15);
/** 조율 중에는 --ranks=1,8처럼 필요한 경지만 재고, 전후 기록은 모든 경지로 남긴다. */
const ranks=opt('ranks','1,2,3,4,5,6,7,8').split(',').map(Number);

/** 처음 겨누는 거리(m). 무기가 실제로 쓰이는 거리에서 서로 비교한다. */
const RANGE={S00:1.6,S03:1.8,S05:1.9,S07:1.5,S02:1.8,S06:4,S01:5,S04:4,S15:4.5,S13:8,S09:6,S11:7,S10:7,S12:7,M14:4,M01:9};
const FORMATIONS={
  solo:[[0,0]],
  cluster:[[0,0],[.9,1.2],[.9,-1.2]],
  file:[[0,0],[2,.25],[4,-.25]],
};
const STEP=1/30;

async function measure(ids){
  const {C,fixture,tick}=await import(root+'/topview/tests/descendant-contact-fixture.mjs');
  const sc=C.COMBAT_UNITS_PER_METER,heroes=C.defaults().heroes,rows=[];
  const hero=(cls,ranks)=>{const h={...heroes[cls],ranks:{...heroes[cls].ranks,...ranks},xp:0};h.xp=C.xpAtLevel(C.heroLevelFor(level));return C.heroStats(h,cls);};
  const scene=(id,rank,formation)=>{
    const skill=C.SKILLS[id],d=RANGE[id]??11,spots=FORMATIONS[formation];
    const f=fixture(id,{targetAt:{x:10+d+spots[0][0],y:10+spots[0][1],z:0}}),s=hero(skill.cls,{});
    Object.assign(f.owner,{level:C.heroLevelFor(level),attack:s.attack,armor:s.armor,critChance:s.critChance,critMultiplier:s.critMultiplier,hp:s.hp,maxHp:s.hp,focus:1e4,maxFocus:s.mp,ranks:{[id]:rank},loadout:[id],critChance:0});
    const kind=C.MONSTER_KINDS.human,m=C.monsterStats('human',level);
    // 최대 체력은 실제 값을 쓴다. 독과 낙하 피해가 최대 체력에 비례하기 때문이다. 현재 체력만 넉넉히 두어 쓰러지지 않게 한다.
    Object.assign(f.target,{maxHp:m.hp,existenceDefense:undefined,existence:kind.existence,attack:m.attack,level});
    for(const [i,at] of spots.slice(1).entries()){
      const u=C.makeUnit('knight',1,(10+d+at[0])*sc,(10+at[1])*sc,{id:'e'+i,honroVariant:'human',h:f.target.h,r:f.target.r,hp:1e4,maxHp:m.hp,armor:0,awake:true,existence:kind.existence,attack:m.attack,level});
      u.y+=u.h*.5;f.b.units.push(u);f.e.worldBodies.place(u,{x:10+d+at[0],y:10+at[1],z:0},true);
    }
    f.b.physics.gravity={x:0,y:0};
    f.b.damageSequence={version:1,seed:7,index:0};
    f.foes=f.b.units.filter(u=>u.side===1);f.skill=skill;return f;
  };
  // 피해 편차는 평균으로 고정한다. 같은 조건의 전후 비교가 표본 운에 흔들리지 않는다.
  const spread=Object.fromEntries(ids.map(id=>[id,C.SKILLS[id].damageSpread]));for(const id of ids)C.SKILLS[id].damageSpread=0;
  const play=(f,seconds)=>{for(let i=0;i<seconds/STEP;i++){
    for(const u of f.b.units)if(u.meleeAction)C.tickWarrior(f.e,STEP);
    C.stepEffects(f.e,STEP);tick(f);
    if(i>20&&!f.b.projectiles.length&&!f.b.whirls?.length&&!f.b.units.some(u=>u.meleeAction||u.airborne||u.jumping||!u.hoist&&!u.hpx?.ground&&!u.hpx?.target))break;
  }};
  const lost=f=>f.foes.reduce((n,u)=>n+(1e4-u.hp),0);
  const aims=(f,id)=>{
    const limit=f.e.aimElevation(f.owner,f.skill),min=limit?.min??0,max=limit?.max??0,span=max-min,best=[];
    // 감기는 화살은 과녁의 옆을 겨눈다. 나머지는 정면이 정답이라 각도를 넓히지 않는다.
    const yaws=id==='A09'?Array.from({length:15},(_,i)=>i*2.5):[0];
    const look=(power,pitch,yaw)=>{
      const q=f.e.predict(f.owner,f.skill,yaw,power,f.target,true,false,pitch);
      const hits=(q.affected??[]).filter(h=>f.foes.some(u=>u.id===(h.id??h.unit?.id??h))).length;
      return {power,pitch,yaw,score:hits*1e3+(q.damage??0)-Math.max(0,q.closest??0)*.5};
    };
    const better=(a,b)=>!a||b.score>a.score?b:a;
    for(const power of [.15,.3,.45,.6,.8,1]){
      let top=null;
      for(const yaw of yaws)for(let i=0;i<=(span?14:0);i++)top=better(top,look(power,min+span*i/14,yaw));
      // 가장 가까운 각도 둘레를 두 번 좁혀, 손으로 맞춘 조준과 같은 정밀도로 겨눈다.
      if(span)for(const step of [span/42,span/170])for(const k of [-2,-1,1,2])top=better(top,look(power,Math.max(min,Math.min(max,top.pitch+k*step)),top.yaw));
      best.push(top);
    }
    return best.sort((a,b)=>b.score-a.score).slice(0,3);
  };
  for(const id of ids){
    const skill=C.SKILLS[id],picks={};
    for(const formation of Object.keys(FORMATIONS))picks[formation]=aims(scene(id,8,formation),id);
    for(const rank of skill.basic?[1]:ranks){
      const row={id,rank,cost:Math.round(skill.cost*C.skillManaFactor(rank)*C.MANA_COST_MULTIPLIER)};
      for(const formation of Object.keys(FORMATIONS)){
        let best=null;
        for(const pick of picks[formation]){
          const f=scene(id,rank,formation);if(!f.e.fire(id,pick.yaw,pick.power,false,pick.pitch))continue;
          play(f,9);
          const direct=lost(f),state=Object.fromEntries(['frozen','poison','weaken','hoist','lightness','earthbind','enthrall','manifest'].map(k=>[k,f.foes.filter(u=>u[k]).length]).filter(v=>v[1]));
          // 남은 효과가 실제 라운드에서 내는 피해까지 같은 관찰 시간(3라운드)으로 잰다.
          for(let r=0;r<3||f.b.units.some(u=>u.hoist)&&r<8;r++){f.e.newRound();play(f,2.5);}
          const lasting=lost(f)-direct,hits=f.foes.filter(u=>u.hp<1e4).length;
          const summons=f.b.units.filter(u=>u.summonKind&&!u.dead).map(u=>u.summonKind);
          const out={direct:+direct.toFixed(1),lasting:+lasting.toFixed(1),hits,state,summons,aim:[pick.power,+pick.pitch.toFixed(1)],self:+(f.owner.maxHp-f.owner.hp).toFixed(1)};
          if(!best||direct+lasting>best.direct+best.lasting)best=out;
        }
        row[formation]=best;
      }
      rows.push(row);
    }
  }
  for(const id of ids)C.SKILLS[id].damageSpread=spread[id];
  return rows;
}

if(process.send){
  process.on('message',async ids=>{try{process.send(await measure(ids),()=>process.exit(0));}catch(e){console.error(ids,e);process.exit(1);}});
}else{
  const {C}=await import(root+'/topview/tests/descendant-contact-fixture.mjs');
  const want=opt('ids')?.split(',')??Object.values(C.SKILLS).filter(s=>!s.passive&&!s.enemyOnly&&!s.id.startsWith('L')&&/^[AMSO]\d\d$/.test(s.id)).map(s=>s.id);
  const jobs=+opt('jobs',3),queue=[...want],rows=[];
  await Promise.all(Array.from({length:jobs},async()=>{
    for(let id;id=queue.shift();)await new Promise((ok,fail)=>{
      const child=fork(fileURLToPath(import.meta.url),['--level='+level,'--ranks='+ranks],{stdio:['ignore','ignore','inherit','ipc']});
      child.on('message',r=>rows.push(...r));child.on('exit',code=>code?fail(Error(id)):ok());child.send([id]);
    }).catch(e=>console.error('FAIL',e.message));
  }));
  rows.sort((a,b)=>a.id.localeCompare(b.id)||a.rank-b.rank);
  const out=path.resolve(opt('out',root+'/_local/balance/bench.json'));mkdirSync(path.dirname(out),{recursive:true});
  writeFileSync(out,JSON.stringify({level,rows}));console.log(rows.length+' samples',out);process.exit(0);
}
