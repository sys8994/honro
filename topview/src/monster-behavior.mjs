import {rouseCompany} from './cte/beat.mjs';

// Intelligence describes search and memory, independent of body and assignment.
export function temperament(u){
  return u.tvBehavior?.mind??(u.boss||u.honroMidboss||u.id==='boss'?'command':
    u.honroType==='beast'?'instinct':'tactical');
}

export const missions={hunt:'사냥',defend:'영역 수비',hold:'자리 고정',escort:'호위',objective:'목적 수행',wait:'사건 대기'};
export const minds={instinct:'본능',tactical:'전술',command:'지휘'};
export const triggers={approach:'접근',hit:'피격',flag:'사건 깃발'};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const pending=(u,round)=>u.honroMonsterWindup||u.enemyEffectCast||u.enemyEffectRecovery||
  u.honroMonsterState?.recovery||u.aiAim||u.honroTargetId&&u.honroTargetUntil>=round;
export function combatSites(manifest){
  return Object.entries({...manifest.actorSites,...manifest.spawnSites}).filter(([id,s])=>
    !['npc','ally','site','target'].includes(s.kind)&&id!=='objective');
}
export function checkBehaviors(manifest,bad){
  const rows=manifest.behaviors;
  if(rows===undefined)return;
  if(!rows||typeof rows!=='object'||Array.isArray(rows))bad('behaviors','배치별 임무를 지정하세요.');
  const ids=new Set(combatSites(manifest).map(([id])=>id));
  // A companion may be given a post to keep (shared/runtime/allies.js).
  const posted=([id,v])=>['npc','ally'].includes(manifest.actorSites?.[id]?.kind)&&v?.mission==='defend'&&v.anchor&&v.radius;
  for(const row of Object.entries(rows))if(posted(row))ids.add(row[0]);
  for(const [id,v] of Object.entries(rows)){
    if(!ids.has(id)||!v||typeof v!=='object'||Array.isArray(v))bad(id,'전투 배치를 확인하세요.');
    const allowed={mission:missions,mind:minds,after:missions,trigger:triggers};
    for(const [k,value] of Object.entries(v)){
      const ok=Object.hasOwn(allowed,k)?Object.hasOwn(allowed[k],value):
        k==='radius'?Number.isFinite(value)&&value>=1&&value<=60:
        k==='anchor'?Object.hasOwn(manifest.anchors,value)||Object.hasOwn(manifest.actorSites,value):
        k==='target'?id!==value&&(Object.hasOwn(manifest.actorSites,value)||Object.hasOwn(manifest.placements,value)):
        ['flag','alarm'].includes(k)&&typeof value==='string'&&value.trim()&&value.length<=80;
      if(!ok)bad(id,'임무 설정 오류 · '+k);
    }
    if(v.after==='wait'||v.trigger==='flag'&&!v.flag||[v.mission,v.after].some(m=>['escort','objective'].includes(m))&&!v.target)
      bad(id,'전환할 임무와 사건 또는 대상을 지정하세요.');
  }
}

export function assignment(u,stage,map,scale){
  const wave=u.honroContributionId?.match(/^wave:(.+):\d+$/)?.[1];
  const id=wave??u.id,site=map.actorSites?.[id]??map.spawnSites?.[id];
  const defaults={mind:temperament(u),mission:'hunt',alarm:wave?.split('/')[0]??u.honroCluster??u.group};
  if(u.honroAlly){
    const objective=['porter','channeler'].includes(u.allyRole)||u.id==='ally-ropeguard'&&stage===6;
    defaults.mission=objective?'objective':u.fixed?'hold':'escort';
    defaults.target='objective';
  }else if(u.id==='boss'||u.honroMidboss){
    defaults.mission=stage===8?'objective':u.fixed?'hold':'hunt';
  }else if(!wave&&site){
    if(stage===7){
      for(const anchor of ['resident-1','resident-2','resident-3']){
        const p=map.actorSites[anchor];
        if(p&&Math.hypot(p.x-site.x,p.y-site.y)*map.cell/scale<=9){
          Object.assign(defaults,{mission:'defend',anchor,alarm:anchor,radius:8});break;
        }
      }
    }
    if(stage===3&&id==='eco-warehouse-guard'||stage===5&&id==='eco-waterfall-skirt'||
      stage===9&&id.includes('ritual'))Object.assign(defaults,{mission:'defend',radius:13});
    if(stage===4||stage===6&&id.includes('approach'))Object.assign(defaults,{mission:'objective',target:'objective'});
    if(stage===5&&id==='s5-cave-shade')Object.assign(defaults,{mission:'wait',trigger:'approach',radius:12,after:'defend'});
    if(stage===8&&(u.honroType==='mourner'||u.honroMonsterPattern==='bierRepair')||stage===10&&u.honroType==='ghost')
      Object.assign(defaults,{mission:'escort',target:'boss'});
    if(id==='eco-east-wall-watch'||id==='eco-upper-ledge-watch')defaults.mission='hold';
  }else if(wave&&stage===4)Object.assign(defaults,{mission:'objective',target:'objective'});
  else if(wave&&stage===10){
    // PACE 1 finale roles. The west hounds and the lower hounds go for
    // Sodan's ritual; boars and every flyer hunt the defenders; the tail
    // holds the lower road the party must later withdraw along.
    const group=wave.split('/')[0],kind=u.honroVariant||u.honroType;
    // Boars of the lower pack break the defensive line instead (hunt).
    if(group==='finale-west'||group==='finale-lower'&&kind!=='boar')Object.assign(defaults,{mission:'objective',target:'boss'});
    // PACE 2: the tail blocks the head of the lower road (withdrawal-block).
    if(group==='finale-tail')Object.assign(defaults,{mission:'defend',radius:9});
  }
  return {...defaults,...map.behaviors?.[id]};
}

export function assignDuty(e,u,map){
  // Promotions and event IDs are final only after placement. Keep
  // authored patterns and give unassigned elites two contextual attacks.
  if(u.elite&&!u.honroMonsterPattern)u.honroMonsterPattern=['stag','boar'].includes(u.honroVariant)?u.honroVariant:'volley';
  if(u.id==='boss'&&u.honroType==='bier')u.honroMonsterPattern='bier';
  if(u.tvDuty&&u.tvBehavior)return;
  const scale=e.combat3d.scale,v=u.tvBehavior??=assignment(u,e.b.honroStage,map,scale);
  const anchor=map.actorSites?.[v.anchor]??map.anchors?.[v.anchor];
  const home={...e.actorWorld(u)};
  const center=anchor?e.combat3d.toWorld(anchor.x*map.cell,anchor.y*map.cell,0,anchor.surfaceId,anchor.z+.01):home;
  u.tvDuty={mission:v.mission,home,center};
  // The side-view chapters had their wardens roused for good; one that waits is not.
  if(v.mission==='wait'&&u.aggroUntil>=999){u.awake=false;delete u.aggroUntil;}
}

// Quest-state duty changes (PACE 1). Evaluated in the same pass that already
// visits every foe; the work happens once, when the state first changes.
const LEDGER_ALARM_METERS=24;
function ledgerAlarm(e,map,foes){
  const b=e.b,hs=b.honroState;
  if(b.honroStage!==3||!hs?.ledger||hs.ledgerAlarm!==undefined)return;
  hs.ledgerAlarm=b.round;
  const site=map.anchors?.ledger;
  if(!site)return;
  const at=e.combat3d.toWorld(site.x*map.cell,site.y*map.cell,0,site.surfaceId,site.z+.01);
  for(const u of foes){
    if(u.honroObjectiveTarget||u.summoned||u.honroMidboss||!u.tvDuty||dist(e.actorWorld(u),at)>LEDGER_ALARM_METERS)continue;
    // The keepers of the hut now hunt the ledger, wherever it is carried.
    u.tvDuty.mission='hunt';u.awake=true;u.aggroUntil=Math.max(u.aggroUntil??-1,b.round+2);
  }
}

// PACE 2 (1-10): duties follow the quest phase. Evaluated once per phase.
//  - Sodan's cooperation (defence starts): the west-hall group joins the
//    assault on the ritual; the lookout group hunts the defenders; the outer
//    east group walks to the head of the lower road and holds it.
//  - The six turns end (withdrawal): every assault and hunting monster keeps
//    pressing Sodan and the party wherever they go. Blockers keep holding.
//  The lower-road hounds (E4) keep their own sight and wake on approach.
const FINALE_GROUPS={E1:'assault',E2:'hunt',E3:'block'};
function finaleDuties(e,map,foes){
  const b=e.b,hs=b.honroState;
  if(b.honroStage!==10||!hs?.sodanCoop)return;
  const phase=globalThis.HonroSodanWithdrawal?.ready(b)?'withdrawal':'defence';
  if(hs.finaleDutyPhase===phase)return;
  hs.finaleDutyPhase=phase;
  const block=map.anchors?.['withdrawal-block'];
  const at=block&&e.combat3d.toWorld(block.x*map.cell,block.y*map.cell,0,block.surfaceId,block.z+.01);
  for(const u of foes){
    if(u.honroObjectiveTarget||u.summoned||!u.tvDuty||!u.tvBehavior)continue;
    const role=FINALE_GROUPS[map.actorSites?.[u.id]?.role],v=u.tvBehavior,s=u.tvDuty;
    if(phase==='defence'){
      if(role==='assault'){Object.assign(v,{mission:'objective',target:'boss'});s.mission='objective';}
      else if(role==='hunt'){v.mission=s.mission='hunt';}
      else if(role==='block'&&at){
        Object.assign(v,{mission:'defend',radius:9});s.mission='defend';
        // One post; bodies that cannot reach it stop where they stand and keep
        // watching the same ring (returnHome's ordinary blocked rule).
        s.home={...at};s.center=at;
        s.returning=true;
      }else continue;
      u.awake=true;
      if(role!=='block')u.aggroUntil=Math.max(u.aggroUntil??-1,b.round+6);
    }else if(['objective','hunt','escort'].includes(s.mission)&&u.awake){
      u.aggroUntil=Math.max(u.aggroUntil??-1,b.round+6);
    }
  }
}

// PACE 2 (1-4): the siege closes in on a schedule instead of waiting for the
// party to walk into each camp. The nearest camps (west foreguard, west
// flank) move on the gate at once; the south pack and the east lookouts
// follow, the crows last. Waves (rounds 3/5/7) keep their own entrances.
const SIEGE_WAKE={E1:1,E3:1,E2:3,E4:3,E5:5};
function siegeWake(e,map,foes){
  const b=e.b,hs=b.honroState??={};
  if(b.honroStage!==4||(hs.siegeWakeRound??-1)>=b.round)return;
  hs.siegeWakeRound=b.round;
  for(const u of foes){
    if(u.honroObjectiveTarget||u.summoned||u.awake||u.tvDuty?.mission!=='objective')continue;
    const at=SIEGE_WAKE[map.actorSites?.[u.id]?.role];
    if(at!==undefined&&b.round>=at){u.awake=true;u.aggroUntil=Math.max(u.aggroUntil??-1,b.round+2);}
  }
}

// Once nobody is behind the gate any more it is only a gate. What besieged it
// goes after the people on the road and those who walk with them.
function gateLeft(b,foes){
  if(!b.honroState?.flags?.['event:refuge-out'])return;
  for(const u of foes)if(u.tvDuty?.mission==='objective'){u.tvDuty.mission='hunt';u.awake=true;u.aggroUntil=Math.max(u.aggroUntil??-1,b.round+3);}
}

export function activateDuties(e,map,allies){
  const b=e.b,foes=e.actors(1),points=allies.map(v=>e.awarenessPoint(v)),awakened=[];
  const sight=b.honroStage===1?41:22;
  for(const u of foes)if(!u.honroObjectiveTarget&&!u.summoned)assignDuty(e,u,map);
  ledgerAlarm(e,map,foes);
  finaleDuties(e,map,foes);
  siegeWake(e,map,foes);
  gateLeft(b,foes);
  rouseCompany(e,map,points);
  // Those who are held by something, not by a place, stand as one: strike any
  // of them and it lets go of all.
  const freed=new Set(b.units.filter(u=>u.side===1&&u.tvBehavior?.trigger==='flag'&&u.tvBehavior.alarm&&(u.dead||u.aggroUntil>=b.round)).map(u=>u.tvBehavior.alarm));
  for(const u of foes){
    if(u.honroObjectiveTarget||u.summoned)continue;
    assignDuty(e,u,map);
    const v=u.tvBehavior,s=u.tvDuty;
    if(u.awake&&s.mission!=='wait'&&s.mission!=='defend')continue;
    const eye=e.awarenessPoint(u);
    const hit=u.aggroUntil>=b.round;
    if(s.mission==='wait'){
      const trigger=v.trigger??'approach';
      const active=hit||trigger==='flag'&&(b.honroState?.flags?.[v.flag]||freed.has(v.alarm))||
        trigger==='approach'&&points.some(p=>dist(s.center,p)<=(v.radius??8)&&!e.sweepTerrain(eye,p,.035));
      if(!active&&!pending(u,b.round)){u.awake=false;continue;}
      s.mission=v.after??'hunt';
      s.until=b.round+1;
      // The first of a group to stir can be spoken of (`voices` in campaign.json).
      if(v.alarm&&b.honroState)(b.honroState.flags??={})['event:woke-'+v.alarm]??=true;
    }
    if(s.mission==='defend'){
      const r=(v.radius??8)+(s.alert?4:0);
      const visible=points.some(p=>dist(s.center,p)<=r&&Math.abs(p.z-s.center.z)<4&&
        !e.sweepTerrain(eye,p,.035,face=>face.kind!=='water'));
      if(visible||hit)s.until=b.round+(v.mind==='command'?2:1);
      s.alert=visible||hit||s.until>=b.round||!!pending(u,b.round);
      const at=e.actorWorld(u),away=dist(at,s.home)>1;
      const blocked=s.blocked===(b.sceneVersion??0)&&s.blockedAt&&dist(at,s.blockedAt)<.1;
      if(s.alert||!blocked&&s.blocked!==undefined){delete s.blocked;delete s.blockedAt;}
      s.returning=!s.alert&&away&&!blocked;
      u.awake=s.alert||s.returning;
      continue;
    }
    if(u.awake)continue;
    u.awake=hit||!!pending(u,b.round)||s.until>=b.round||points.some(p=>dist(eye,p)<sight&&
      !e.sweepTerrain(eye,p,.035,face=>face.kind!=='water'));
    if(u.awake&&v.alarm)awakened.push(u);
  }
  for(const first of awakened){
    const at=e.actorWorld(first);
    for(const other of foes){
      if(other.awake||!other.tvDuty||['wait','defend'].includes(other.tvDuty.mission)||
        first.tvBehavior.alarm!==other.tvBehavior.alarm||e.smallRoostHolding(other))continue;
      if(dist(at,e.actorWorld(other))<=9)other.awake=true;
    }
  }
}

export function dutyTarget(e,u,fallback){
  const v=u.tvBehavior,s=u.tvDuty;
  if(!s||u.honroTargetId&&u.honroTargetUntil>=e.b.round||u.enthrall)return fallback;
  const anchor=v.target&&e.unit(v.target);
  if(s.mission==='objective'&&anchor&&!anchor.dead&&anchor.hp>0&&e.guidanceTarget(u,anchor)){
    // A defender who steps in front of the attacker is fought (body-blocking
    // is a real defence); the objective stays the goal otherwise.
    if(fallback&&fallback!==anchor&&!fallback.dead&&fallback.side!==u.side){
      const here=e.actorWorld(u),near=dist(here,e.actorWorld(fallback));
      if(near<4&&near+2<dist(here,e.actorWorld(anchor)))return fallback;
    }
    return anchor;
  }
  const escort=s.mission==='escort'&&anchor&&!anchor.dead;
  if(!escort&&s.mission!=='defend'&&v.mind!=='instinct'&&v.mind!=='command')return fallback;
  const here=e.actorWorld(u),guard=escort?e.actorWorld(anchor):s.mission==='defend'?s.center:here;
  let best=fallback,score=Infinity;
  for(const other of e.b.units){
    if(other.side===u.side&&!other.enthrall||other.honroCivilian&&s.mission==='defend'||other.honroSheltered||!e.guidanceTarget(u,other))continue;
    const p=e.actorWorld(other),d=dist(here,p);
    const value=d+Math.abs(p.z-here.z)*(v.mind==='instinct'?1.6:.3)+
      (guard===here?0:dist(p,guard)*1.5)-(other===fallback?1.5:0);
    if(value<score){score=value;best=other;}
  }
  return best;
}

// One inexpensive shortlist per decision. The ballistics generator alone
// decides whether the preferred or fallback shot is actually legal.
export function rankedSkills(e,u,t,skills){
  if(skills.length<2)return skills;
  const aim=e.aimWorld(t),from=e.aimWorld(u);
  const reach=dist(aim,from);
  let cluster=false;
  for(const ally of e.b.units){
    if(ally===t||ally.side!==t.side||ally.dead||ally.eaterCapturedBy)continue;
    if(dist(e.aimWorld(ally),aim)<1.12){cluster=true;break;}
  }
  let preferred;
  if(u.honroType==='crow')preferred=cluster?'HCW02':'HCW01';
  if(u.honroType==='bat'){
    // Rock near the source reinforces a cry. A narrow opening along
    // the aim line favours the needle. Neither check predicts a flight.
    const wall=e.sweepTerrain(from,{...from,z:from.z+1.6},.08);
    const slit=!cluster&&e.sweepTerrain(from,aim,.32)&&!e.sweepTerrain(from,aim,.04);
    preferred=slit?'HBT02':cluster||wall||reach<4?'HBT01':'HBT02';
  }
  if(u.honroType==='mourner')preferred=cluster||reach<3?'HMO01':'HMO02';
  const score=s=>(s.id===preferred?5:0)+(cluster?Math.min(2,s.radius/55):s.damage/45)-
    ((s.id===u.tvLastAttack?.skill&&e.b.round===u.tvLastAttack.round+1) ? .75 : 0);
  let best,other,first=-Infinity,second=-Infinity;
  for(const s of skills){
    const value=score(s);
    if(value>first){other=best;second=first;best=s;first=value;}
    else if(value>second){second=value;other=s;}
  }
  return [best,other];
}
