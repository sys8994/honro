(function(G){'use strict';
// Monster body scale (2026-11-18 plan, game/docs/planning/monster-scale-20261118).
// New campaign battles only: a saved battle keeps the body stored in it.
// Drawn size follows u.h (renderer scale = h / art baseHeight) and the hit
// rectangle is 2r × h, so one change moves art and hit area together.
// MONSTER-CORE: size never changes stats; HP/attack are the kind canon.
// Every enlargement is fitted to the spot: if the head or body would meet
// solid terrain the unit steps down toward its old size instead.
const C=G.HONRO_CORE,LEGACY_REVISION=1,REVISION=2,EXPANSION_REVISION=3,PX_PER_M=60.6; // hero h92 draws 103px = 1.7 m
// Drawn height / body h for each art (measured with the game renderer).
const RATIO={hound:.97,boar:.97,stag:1.05,human:1.05,possessedArcher:1.15,possessedGuard:1.15,archiveFiend:1.15,gateMaster:1.33,kilnFiend:1.23,archerMaster:1.29,
 mourner:.92,shade:1.02,warden:1.12,dueoksini:1.01,eoduksini:.64,eoduksini2:.76,eoduksini3:1,geuseundae:.99,geuseunsae:1.01,mulgwishin:1.12,
 marksman:1.21,vanguard:1,device:1.05,pursuer:1.13};
// [drawn metres, walk-speed multiplier]. Flying, swarm and human-size kinds are absent on purpose.
const SPECIES={
 boar:[1.7,1],stag:[2.4,1],possessedArcher:[2.0,1],possessedGuard:[2.1,1],archiveFiend:[2.0,1],
 shade:[2.3,1],mourner:[2.3,.9],mulgwishin:[2.4,1],marksman:[2.2,1],geuseunsae:[2.4,1],geuseundae:[1.8,1],
 eoduksini:[1.6,1],warden:[3.8,.85],dueoksini:[3.6,.8],vanguard:[2.8,.85],device:[2.8,.85],pursuer:[3.0,.9],
};
const GROWTH={eoduksini:[1.6,3.0,4.8]},EXPANDED={geuseundae:4.0};
// Named mid-bosses/bosses: drawn metres. Roles decide size.
const NAMED={'midboss-stage6':6.5,'midboss-stage3':6.5,'final40-tide-keeper-1':7.5};
// Story figures keep the body their scenes were staged with.
const KEEP=new Set(['stage29-hantaerok']);
// Explicit chapter-and-actor variants cannot bleed into other
// chapters, difficulty profiles, Workshop maps or an existing v1 battle.
const PLACE_VARIANTS=Object.freeze({3:Object.freeze({'midboss-stage3':Object.freeze({
 revision:3,species:'warden',metres:7.5,tone:'wetTimber',reason:'나루 물속에 오래 잠긴 장승의 몸에 물이 들었다.'
})}),6:Object.freeze({'midboss-stage6':Object.freeze({
 // Stats and face/timber zones: MONSTER-CORE kind bridgeWarden.
 species:'warden',metres:8.5,tone:'wetTimber',reason:'무너진 교각 아래, 물을 먹은 장승의 목재가 불었다.'
})}),16:Object.freeze({'tm-lower-point':Object.freeze({
 species:'eoduksini',growth:Object.freeze([1.6,3.51,8.08]),
 reason:'잠운사 침수 하층에 고인 혼기가 반응할 때만 몸을 일으킨다.'
})}),30:Object.freeze({'sf-dw6':Object.freeze({
 species:'dueoksini',toneOnly:'quayStoneDust',reason:'나루 서편 석단에 머문 두억시니에 젖은 석분이 묻었다.'
})}),34:Object.freeze({'a4-34-r-6':Object.freeze({
 species:'warden',shapeOnly:Object.freeze({h:430,r:60}),
 extended:Object.freeze({tone:'saltTimber',reason:'파도 아래 잠겼다 드러나는 절벽의 장승. 젖은 몸통보다 침식된 눈가가 약하다.'})
})}),40:Object.freeze({'final40-tide-keeper-1':Object.freeze({
 species:'warden',toneOnly:'saltTimber',reason:'포구를 지키는 장승의 나무가 오랜 조수에 젖어 푸르게 바랬다.'
})}),44:Object.freeze({'a5-foe-5':Object.freeze({
 species:'warden',metres:8.5,tone:'groveTimber',reason:'귀림 윗뿌리에 맺힌 혼기로 오래된 수목귀의 껍질과 결이 불었다.'
})})});
const activeVersion=b=>b?.honroMonsterScaleRevision===LEGACY_REVISION||b?.honroMonsterScaleRevision===REVISION||b?.honroMonsterScaleRevision===EXPANSION_REVISION;
const expansionStage=n=>n===3||n===34;
function placeVariant(b,u){
 const revision=b.honroMonsterScaleRevision;
 if(revision!==REVISION&&revision!==EXPANSION_REVISION)return;
 const v=PLACE_VARIANTS[b.honroStage]?.[u.id];
 if(v?.revision===EXPANSION_REVISION&&revision!==EXPANSION_REVISION)return;
 return v;
}
const ROLE_MID={warden:5.5,vanguard:5.5,marksman:4.5,pursuer:4.2,shade:4.0};
const NOT=new Set(['bat','crow','lantern','ghost','dokkaebibul','hound','human','muyeo','sonmalmyeong','gaekgwi','yagwanggwi','picks','minecart','waterwheel','stoneLantern','resonance','keeper','sealGuard','sealArcher','ledgerGhost','drowned','taerok','mudCrab','seaLamp','netGhost','lampKeeper']);
const disabled=()=>G.HONRO_MONSTER_SCALE_DISABLED===true;
const OFF_STAGES=new Set(); // per-stage switch (stage ids) for measurement or rollback
const alive=u=>u&&!u.dead&&u.hp>0;
function look(u){
 const s=u.honroMonsterSpecies;if(s)return s;
 const v=u.honroVariant;if(RATIO[v]||SPECIES[v]||NOT.has(v))return v;
 return u.honroType==='beast'?(v||'stag'):u.honroType;
}
function eligible(b,u){
 return activeVersion(b)&&u?.side===1&&alive(u)&&!u.summoned&&!u.enthrall&&!u.honroObjectiveTarget&&
  !(u.fixed&&C.flyingEnemy?.(u))&&!u.honroAct4WreckBoss&&u.id!=='boss'&&!KEEP.has(u.id)&&!u.honroFinalBoss&&!u.honroMonsterState?.attachedTo&&!u.honroMonsterState?.mergedInto;
}
function art(u){const k=look(u);if(k==='eoduksini')return u.honroMonsterGrowth>=3?'eoduksini3':u.honroMonsterGrowth>=2?'eoduksini2':k;return RATIO[k]?k:RATIO[u.honroVariant]?u.honroVariant:u.honroType;}
const hOf=(m,u)=>Math.round(m*PX_PER_M/(RATIO[art(u)]||1));
// Clear height above a standing pose, ignoring one-way strips (locomotion lets heads pass them).
function headroom(b,u,r=u.r){
 let clear=Infinity;
 for(const dx of [-.6,0,.6]){const x=u.x+r*dx;
  for(const t of b.terrain){if(t.broken||t.oneWay)continue;if(x<t.x-1||x>t.x+t.w+1)continue;
   const v=C.poly(t);for(let i=0;i<v.length;i++){const a=v[i],c=v[(i+1)%v.length];if((a.x-x)*(c.x-x)>0||a.x===c.x)continue;
    const y=a.y+(c.y-a.y)*(x-a.x)/(c.x-a.x);if(y<u.y-14)clear=Math.min(clear,u.y-y);}}}
 return clear;
}
function fits(b,u,h,r){
 if(u.fixed)return headroom(b,u,r)>=h+6; // standing fliers/hoverers: room only
 if(headroom(b,u,r)<h+6)return false;
 return C.validTerrainContactPose?C.validTerrainContactPose(b.terrain,{...u,h,r}):true;
}
// Try the target, then evenly smaller steps, never below the current body.
function fitted(b,u,h,r){
 if(h<=u.h)return null;
 for(const k of [1,.85,.7,.55,.4]){const hh=Math.round(u.h+(h-u.h)*k),rr=Math.round(u.r+(r-u.r)*k);if(fits(b,u,hh,rr))return{h:hh,r:rr,step:k};}
 return null;
}
function rFor(u,scale,cap){return Math.min(cap,Math.max(u.r,Math.round(u.r*Math.pow(scale,.6))));}
function record(b,u,info){(b.honroMonsterScaleLog??=[]).push({id:u.id,look:look(u),...info});if(b.honroMonsterScaleLog.length>200)b.honroMonsterScaleLog.shift();}
function grow(b,u,metres,speedMul,cap,why){
 const target=hOf(metres,u),scale=target/u.h;if(scale<=1.02){u.honroMonsterScale={v:b.honroMonsterScaleRevision,why,kept:true,base:{h:u.h,r:u.r},rest:u.h};return;}
 const fit=fitted(b,u,target,rFor(u,scale,cap));
 if(!fit){u.honroMonsterScale={v:b.honroMonsterScaleRevision,why,kept:true,base:{h:u.h,r:u.r},rest:u.h};record(b,u,{why,result:'no-room',target});return;}
 const base={h:u.h,r:u.r};
 Object.assign(u,{h:fit.h,r:fit.r});
 if(speedMul<1){if(Number.isFinite(u.walkSpeed))u.walkSpeed*=speedMul;if(Number.isFinite(u.maxMove)){u.maxMove=Math.round(u.maxMove*speedMul);u.moveLeft=Math.min(u.moveLeft??u.maxMove,u.maxMove);}}
 u.honroMonsterScale={v:b.honroMonsterScaleRevision,why,base,rest:fit.h,restR:fit.r,step:fit.step};
 if(fit.step<1)record(b,u,{why,result:'reduced',step:fit.step,target,h:fit.h});
}
const covers=(b,u)=>b.units.some(t=>t.honroObjectiveTarget&&alive(t)&&Math.abs(t.x-u.x)<t.r+u.r+200&&Math.abs(t.y-u.y)<220);
// Grown ordinary bodies that walk up to an objective return to their authored
// size there (and regain the new size once they leave), so they never wall it off.
function guard(b,u){
 const sc=u.honroMonsterScale;if(!sc||sc.kept||!sc.base||NAMED[u.id]||sc.why==='named-place'||sc.why==='midboss')return false;
 const near=covers(b,u);
 if(near&&!sc.covering){sc.covering=true;u.h=sc.base.h;u.r=sc.base.r;return true;}
 if(!near&&sc.covering){const fit=fitted(b,u,sc.rest,sc.restR??sc.base.r);if(fit&&fit.step===1){delete sc.covering;u.h=fit.h;u.r=fit.r;}return true;}
 return !!sc.covering;
}
function apply(b,u){
 if(!eligible(b,u)||u.honroMonsterScale||OFF_STAGES.has(b.honroStage))return;
 const named=NAMED[u.id],key=look(u),v=placeVariant(b,u);
 // These two bodies already occupy sensitive ferry/boarding shot and foot
 // corridors. Only the colours of stable, existing parts may differ.
 if(v?.toneOnly&&key===v.species)u.honroMonsterScaleVariant={v:REVISION,tone:v.toneOnly,reason:v.reason};
 // A body standing at an objective (a seal, a mooring) keeps its authored
 // size so the line of fire to that objective stays as the stage was tuned.
 if(!named&&covers(b,u)){u.honroMonsterScale={v:b.honroMonsterScaleRevision,why:'objective-cover',kept:true,base:{h:u.h,r:u.r},rest:u.h};return;}
 const mid=(u.honroMidboss||u.boss)&&(ROLE_MID[key]||ROLE_MID[u.honroType]);
 // Exact authored giant only. A partially fitting giant has no matching
 // exposed hit region: keep the previous encounter instead.
 if(v?.metres&&key===v.species&&(named||mid)&&!covers(b,u)){
  const target=hOf(v.metres,u),cap=named?64:67;
  const radius=rFor(u,target/u.h,cap);
  if(fits(b,u,target,radius)){
   grow(b,u,v.metres,.8,cap,'named-place');
   if(u.h===target){
    u.honroMonsterScaleVariant={v:REVISION,tone:v.tone,reason:v.reason};
    return;
   }
  }
  record(b,u,{why:'named-place',result:'variant-rejected',target});
 }
 if(named){grow(b,u,named,.8,64,'named');return;}
 if(mid){
  grow(b,u,mid,.8,60,'midboss');
  // Change the one authored silhouette after the existing stat rules.
  const shape=v?.shapeOnly,sc=u.honroMonsterScale;
  if(shape&&key===v.species&&sc&&!sc.kept&&shape.h>u.h&&!covers(b,u)&&fits(b,u,shape.h,shape.r)){
   Object.assign(u,shape);
   sc.rest=shape.h;sc.restR=shape.r;sc.step=1;
   record(b,u,{why:'shape-only',result:'applied',h:shape.h,r:shape.r});
  }
  const ex=v?.extended;
  if(ex&&b.honroMonsterScaleRevision===EXPANSION_REVISION&&shape&&u.h===shape.h&&u.r===shape.r){
   u.honroMonsterScaleVariant={v:REVISION,tone:ex.tone,reason:ex.reason};
  }
  return;
 }
 const row=SPECIES[key];if(!row){u.honroMonsterScale={v:b.honroMonsterScaleRevision,why:'species',kept:true};return;}
 let [m,speed]=row;const giant=u.honroMonsterVariant==='giant';
 if(GROWTH[key])m=GROWTH[key][Math.max(0,Math.min(2,(u.honroMonsterGrowth||1)-1))];
 if(giant)m*=1.35;
 grow(b,u,m,speed,giant?52:46,giant?'giant':'species');
 if(v?.growth&&key===v.species&&u.honroMonsterScale?.base){
  u.honroMonsterScaleVariant={v:REVISION,growth:[...v.growth],reason:v.reason};
 }
}
function prepare(b){
 if(disabled()||!b||b.honroMonsterScaleRevision||b.honroMapOrigin!=='campaign'||b.honroCustom||!b.honroCanonical)return;
 b.honroMonsterScaleRevision=expansionStage(b.honroStage)?EXPANSION_REVISION:PLACE_VARIANTS[b.honroStage]?REVISION:LEGACY_REVISION;
 if(b.honroStage===6){
  // The late upper bat already sits behind the east rock. Sign only new
  // canonical battles; Continue and noncampaign maps never acquire a latch.
  const u=b.units.find(u=>u.id==='foe-7'&&u.side===1&&u.fixed&&look(u)==='bat');
  if(u)u.honroSmallRoost={v:1,kind:'east-rock-watch',revealed:false};
 }
 for(const u of b.units)apply(b,u);
}
// Growth/expansion move the body with the art. Runs at the mission tick; a
// size that does not fit the spot stays at the largest one that does.
function sync(b){
 if(!activeVersion(b))return;
 for(const u of b.units){
  if(!u.honroMonsterScale){apply(b,u);continue;} // late arrivals from any spawn path
  const sc=u.honroMonsterScale;if(!eligible(b,u)||!sc?.base)continue;
  if(guard(b,u))continue;
  const key=u.honroMonsterSpecies;let m=null;
  if(GROWTH[key]){
   const v=placeVariant(b,u),variant=u.honroMonsterScaleVariant;
   const growth=v?.growth&&variant?.v===REVISION&&variant.growth?.length===3?v.growth:GROWTH[key];
   m=growth[Math.max(0,Math.min(2,(u.honroMonsterGrowth||1)-1))];
  }
  else if(EXPANDED[key])m=u.honroMonsterWindup?EXPANDED[key]:0;
  if(m===null)continue;
  const want=Math.max(m?hOf(m,u):0,key in EXPANDED?sc.rest:sc.base.h);if(Math.abs(want-u.h)<2)continue;
  if(want<u.h){u.h=want;continue;}
  const fit=fitted(b,u,want,u.r);if(fit)u.h=fit.h;
 }
}
// First sight of a very large body: one short camera hold on it.
function reveal(app){
 const b=app?.engine?.b;if(!activeVersion(b)||app.dialogue||!app.scene?.focusUnit)return;
 for(const u of b.units){const sc=u.honroMonsterScale;if(!sc||sc.kept||sc.revealed||u.h<250||!alive(u)||!u.awake)continue;
  sc.revealed=true;app.scene.focusUnit(u.id,1500);return;}
}
G.HonroMonsterScale={REVISION,LEGACY_REVISION,EXPANSION_REVISION,PLACE_VARIANTS,KEEP,prepare,apply,sync,headroom,look,SPECIES,NAMED,ROLE_MID,OFF_STAGES};
// Later finite waves and act-5 reserves use the same path.
const diversity=G.HonroMonsterDiversity;
if(diversity){const spawn=diversity.spawn;diversity.spawn=function(b,u,...rest){const out=spawn.call(this,b,u,...rest);apply(b,u);return out;};}
const roster=G.HonroMonsterRoster;
const mission=G.HonroMission;
if(mission?.tick){const tick=mission.tick;mission.tick=function(app,dt){const out=tick.call(this,app,dt);try{G.HonroMonsterScaleArt?.install();sync(app?.engine?.b);reveal(app);}catch{}return out;};}
if(roster){const prep=roster.prepareSpawn;roster.prepareSpawn=function(b,u){const out=prep.call(this,b,u);apply(b,u);return out;};}
})(globalThis);
