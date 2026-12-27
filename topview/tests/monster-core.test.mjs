// MONSTER-CORE M1: one stat path (kind base × level growth) and one A/B/C hit zone per damage event.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {buildCore} from '../../game/engine/build.mjs';

const g=vm.createContext({console,performance,structuredClone});
vm.runInContext(await buildCore({topview:true}),g);
const C=g.HONRO_CORE;

test('stats come only from the kind base and the shared growth curve', () => {
  for(const [id,kind] of Object.entries(C.MONSTER_KINDS))for(const level of [1,4,11]){
    const s=C.monsterStats(id,level);
    assert.equal(s.hp,Math.round(kind.hp*(1+C.MONSTER_GROWTH.hp*(level-1))),id);
    assert.ok(Math.abs(s.attack-kind.attack*(1+C.MONSTER_GROWTH.attack*(level-1)))<1e-9,id);
  }
  assert.throws(()=>C.monsterStats('hound',0),/integer level/);
  assert.throws(()=>C.monsterStats('hound',2.5),/integer level/);
  assert.throws(()=>C.monsterStats('no-such-kind',1));
  const u=C.makeUnit('knight',1,0,0,{id:'h'});
  u.elite=true;C.applyMonsterStats(u,'hound',4);
  assert.equal(u.armor,0,'monsters have no base armor');
  assert.equal(u.maxHp,C.monsterStats('hound',4).hp,'elite does not change stats, only its authored level');
  assert.equal(u.honroXpWeight,C.MONSTER_KINDS.hound.xp*1.25);
});

test('A/B/C zone rules: B only on direct, C on direct and wave, area and exposed bodies', () => {
  const warden=C.makeUnit('knight',1,0,0,{id:'w'});C.applyMonsterStats(warden,'naruWarden',3);
  const face={delivery:'direct',front:1,height:.7,exposed:false};
  assert.equal(C.hitZoneFor(warden,face).zone,'B');
  assert.equal(C.hitZoneFor(warden,face).scale,C.ZONE_SCALE.B);
  assert.equal(C.hitZoneFor(warden,{...face,height:.3}).zone,'C','frontal timber below the face');
  assert.equal(C.hitZoneFor(warden,{...face,delivery:'wave'}).zone,'C','a wave never reaches B');
  assert.equal(C.hitZoneFor(warden,{...face,delivery:'area'}).zone,'A','area is always A');
  assert.equal(C.hitZoneFor(warden,{...face,front:-.8}).zone,'A','back is A');
  assert.equal(C.hitZoneFor(warden,{...face,height:.3,exposed:true}).zone,'A','an exposed body loses C');
  assert.equal(C.hitZoneFor(warden,{...face,exposed:true}).zone,'B','an exposed face is still B');
  const bridge=C.makeUnit('knight',1,0,0,{id:'b'});C.applyMonsterStats(bridge,'bridgeWarden',6);
  assert.equal(C.hitZoneFor(bridge,{...face,height:.3}).scale,.8,'per-kind override');
  const hound=C.makeUnit('knight',1,0,0,{id:'d'});C.applyMonsterStats(hound,'hound',1);
  assert.equal(C.hitZoneFor(hound,face).zone,'A','kinds without zones are all A');
  assert.deepEqual([...C.hitZoneLines(warden)].length,2,'info card lines come from the same rules');
});

test('the real hit path applies one zone and signed curse defense', async () => {
  const {spatialEngine}=await import('../src/engine.mjs');
  const {terrainSpace}=await import('../src/terrain.mjs');
  const {createWorldCombat}=await import('../src/world3d-combat.mjs');
  const {createMap}=await import('../editor/terrain-edit.mjs');
  const {buildCtePacket,cteRuntimeMap}=await import('../src/cte/map.mjs');
  const profile=C.defaults(),b=C.createBattle(1,profile,'practice',{party:['archer'],wind:0});
  const packet=buildCtePacket(createMap({width:30,height:25,cellMeters:1})),map=cteRuntimeMap(packet),world=createWorldCombat(map,packet);
  globalThis.HonroWorld??={archetypes:{}};
  const Engine=spatialEngine(C,terrainSpace(map,world),null,world);
  const owner=b.units.find(u=>u.side===0);
  const foe=C.makeUnit('knight',1,1000,900,{id:'foe',loadout:[]});C.applyMonsterStats(foe,'hound',5);
  Object.assign(owner,{x:400,y:900});b.units=[owner,foe];b.waters=[];b.fields=[];
  const e=new Engine(b,()=>{});e.random=()=>.99;
  const loss=setup=>{foe.hp=foe.maxHp;setup();const before=foe.hp;e.hurt(foe,40,owner.id,false,undefined,{x:foe.x,y:foe.y},'environment');return before-foe.hp;};
  const plain=loss(()=>{foe.curseArmor=0;});
  assert.ok(plain>0);
  assert.equal(loss(()=>{foe.curseArmor=.2;}),plain,'environment ignores defense');
  const hit=curse=>{foe.hp=foe.maxHp;foe.curseArmor=curse;const before=foe.hp;e.hurt(foe,40,owner.id,false,undefined,{x:foe.x,y:foe.y-20});return before-foe.hp;};
  const a=hit(0),cursed=hit(.2);
  assert.ok(Math.abs(cursed/a-1.2)<.02,`curse beyond zero armor is a 20% vulnerability (${a} -> ${cursed})`);
});

// MONSTER-CORE M1.1 (§11.5 gate 2): the zone, existence and display paths the real battle uses.
async function arena(){
  const {spatialEngine}=await import('../src/engine.mjs');
  const {terrainSpace}=await import('../src/terrain.mjs');
  const {createWorldCombat}=await import('../src/world3d-combat.mjs');
  const {createMap}=await import('../editor/terrain-edit.mjs');
  const {buildCtePacket,cteRuntimeMap}=await import('../src/cte/map.mjs');
  const profile=C.defaults(),b=C.createBattle(1,profile,'practice',{party:['archer','knight'],wind:0});
  const packet=buildCtePacket(createMap({width:30,height:25,cellMeters:1})),map=cteRuntimeMap(packet),world=createWorldCombat(map,packet);
  globalThis.HonroWorld??={archetypes:{}};
  const Engine=spatialEngine(C,terrainSpace(map,world),null,world);
  const owner=b.units.find(u=>u.cls==='archer');
  const warden=C.makeUnit('knight',1,1000,900,{id:'warden',loadout:[]});C.applyMonsterStats(warden,'naruWarden',3);
  const hound=C.makeUnit('knight',1,1300,900,{id:'hound',loadout:[]});C.applyMonsterStats(hound,'hound',3);
  Object.assign(owner,{x:400,y:900});b.units=[owner,warden,hound];b.waters=[];b.fields=[];
  warden.tvHeading={x:-1,y:0};hound.tvHeading={x:-1,y:0};
  const e=new Engine(b,()=>{});e.random=()=>.99;
  // A contact at a fraction of the body's height, travelling east (+1, into the warden's face) or west (-1, into its back).
  const at=(u,height)=>{const s=e.actorShape(u),top=s.high+s.radius;return {x:s.x,y:s.y,z:s.footZ+height*(top-s.footZ)};};
  const shot=(skill,travel)=>({skill,owner:owner.id,shot:1,xyz:{x:0,y:0,z:0,vx:travel,vy:0,vz:0}});
  const zone=(skill,direct,height,travel=1,u=warden)=>e.hitZone(u,shot(skill,travel),{hpxContact:at(u,height)},direct,'normal',owner,skill).zone;
  return {e,b,owner,warden,hound,at,shot,zone};
}

test('M1.1 delivery follows the skill: arrows contact, waves are fronts, gourds diffuse, curses neutral', async () => {
  const {zone}=await arena();
  assert.equal(zone('A01',true,.72),'B','an arrow into the face from the front');
  assert.equal(zone('A01',true,.3),'C','the same arrow into the frontal timber');
  assert.equal(zone('A01',true,.72,-1),'A','the same face height from behind is the back');
  assert.equal(zone('A01',false,.72),'A','no contact reported: a miss splash is diffuse');
  assert.equal(zone('M03',false,.72),'C','a directional wave reaches at most C, never the face');
  assert.equal(zone('M03',true,.72),'C','even a caller-reported wave contact is not B');
  assert.equal(zone('M03',false,.72,-1),'A','a wave on the back is A');
  assert.equal(zone('M06',true,.72),'A','a gourd is diffuse even on a body hit');
  assert.equal(zone('O06',true,.72),'A','a curse is non-physical');
  assert.equal(C.skillDelivery(undefined,false),'none','a condition tick has no geometry');
  assert.equal(C.skillDelivery(undefined,true),'direct','a skill-less body contact is direct');
});

test('M1.1 one zone multiplier on the real hurt path; critical hits stay independent', async () => {
  const {e,owner,warden,at,shot}=await arena();
  const loss=(travel,height,crit)=>{
    e.random=()=>crit?0:.99;warden.hp=warden.maxHp;const before=warden.hp;
    e.hurt(warden,300,owner.id,true,shot('A01',travel),{hpxContact:at(warden,height)});return before-warden.hp;
  };
  const back=loss(-1,.72,false),face=loss(1,.72,false),timber=loss(1,.3,false);
  assert.ok(Math.abs(face/back-C.ZONE_SCALE.B)<.03,`face ${face} vs back ${back}`);
  assert.ok(Math.abs(timber/back-C.ZONE_SCALE.C)<.03,`timber ${timber} vs back ${back}`);
  const critBack=loss(-1,.72,true),critFace=loss(1,.72,true);
  assert.ok(critBack>back,'the forced critical applies');
  assert.ok(Math.abs(critFace/critBack-C.ZONE_SCALE.B)<.03,'a critical does not change the zone multiplier');
});

test('M1.1 the blade panel reports each target its own contact', async () => {
  const {e,owner,warden,hound}=await arena();
  hound.x=1000;hound.y=900+60;e.b.units=[owner,warden,hound];
  const seen=[];const hurt=e.hurt.bind(e);e.hurt=(u,amount,o,direct,p,source,...rest)=>{seen.push({id:u.id,contact:source?.hpxContact,unit:source?.unit?.id});return hurt(u,amount,o,direct,p,source,...rest);};
  const a=e.actorShape(warden),c=e.actorShape(hound),mid={x:(a.x+c.x)/2-.1,y:(a.y+c.y)/2,z:a.footZ+1.1};
  const p={id:'panel',skill:'S11',owner:owner.id,shot:2,damage:20,skillRank:8,xyz:{...mid,vx:1,vy:0,vz:0}};
  e.b.projectiles=[p];
  e.spatialBladePanel(p,{xyz:{...mid},unit:warden});
  const ids=seen.map(s=>s.id).sort();
  assert.deepEqual(ids,['hound','warden'],'both bodies inside the panel are hit once');
  for(const s of seen){
    assert.equal(s.unit,s.id,'the receipt names its own target');
    const body=e.actorShape(e.unit(s.id));
    assert.ok(Math.hypot(s.contact.x-body.x,s.contact.y-body.y)<body.radius+.6,`${s.id} contact lies on its own body`);
  }
});

test('M2 existence: four companion profiles share one 2.70 budget; canon kinds keep their vector in any allegiance', () => {
  const hero=cls=>C.defenseForUnit(C.makeUnit(cls,0,0,0,{id:'p-'+cls}));
  const want={archer:[.95,.90,.85],mage:[.85,1,.85],knight:[1,.90,.80],occultist:[.80,.90,1]};
  for(const [cls,[form,qi,soul]] of Object.entries(want)){
    const v=hero(cls);
    assert.deepEqual({...v},{form,qi,soul},cls);
    assert.ok(Math.abs(v.form+v.qi+v.soul-2.70)<1e-9,`${cls} sums to 2.70`);
    // The battle info card, rest site and modal all render C.existenceDefenseView of the same vector.
    const view=C.existenceDefenseView({side:0,cls});
    for(const [label,x] of [['형',form],['기',qi],['혼',soul]])assert.ok(view.includes(`${label} ${Math.round(x*100)}%`),`${cls} ${label}`);
  }
  const sodan=C.makeUnit('occultist',2,0,0,{id:'npc'});C.applyMonsterStats(sodan,'npc-sodan',11);
  assert.equal(C.defenseForUnit(sodan),C.MONSTER_KINDS['npc-sodan'].existence,'an allied NPC uses its kind, not the hero profile');
  const boss=C.makeUnit('occultist',1,0,0,{id:'boss'});C.applyMonsterStats(boss,'sodan',11);
  assert.notDeepEqual({...C.defenseForUnit(boss)},{form:.80,qi:.90,soul:1},'boss Sodan is its own kind');
  const hound=C.makeUnit('knight',1,0,0,{id:'h'});C.applyMonsterStats(hound,'hound',2);
  const hostile=C.defenseForUnit(hound);hound.side=0;hound.enthrall={owner:'p'};
  assert.equal(C.defenseForUnit(hound),hostile,'an enthralled monster keeps its kind vector');
});

test('M1.1 same kind and level give the same stats on every creation path', () => {
  const direct=C.makeUnit('knight',1,0,0,{id:'a'});C.applyMonsterStats(direct,'npc-sodan',11);
  const reused=C.makeUnit('occultist',1,0,0,{id:'b',loadout:['O01','O09','O10']});reused.hp=1;reused.attack=99;reused.armor=.4;
  C.applyMonsterStats(reused,'npc-sodan',11);
  for(const key of ['maxHp','attack','armor','level'])assert.equal(reused[key],direct[key],key);
});

test('M1.1 a merged damage number keeps a zone cue only when every hit had it', () => {
  const ctx=vm.createContext({});ctx.globalThis=ctx;ctx.HonroScene=class{event(){}};
  vm.runInContext(readFileSync(new URL('../../shared/runtime/combat-feedback.js',import.meta.url),'utf8'),ctx);
  const scene=new ctx.HonroScene();
  const hit=(attackId,zone)=>scene.event({type:'fx',damage:10,targetId:'w',attackId,...(zone?{zone}:null)});
  hit('s1','B');hit('s1','B');assert.equal(scene.damageNumbers.get('s1:w').zone,'B');
  hit('s2','B');hit('s2');assert.equal(scene.damageNumbers.get('s2:w').zone,undefined,'B then A is neutral');
  hit('s3');hit('s3','C');assert.equal(scene.damageNumbers.get('s3:w').zone,undefined,'A then C is neutral');
  assert.equal(scene.damageNumbers.get('s2:w').total,20);
});

// MONSTER-CORE M2: monster skills are registered by the shared world runtime, as in the game.
const W=await (async()=>{
  const w=vm.createContext({console,performance,structuredClone});vm.runInContext(await buildCore({topview:true}),w);
  w.HONRO_PROGRESSION={stages:[]};
  vm.runInContext(readFileSync(new URL('../../shared/runtime/world.js',import.meta.url),'utf8').split('// MONSTER-CORE: presentation')[0]+'})(globalThis);',w);
  return w.HONRO_CORE;
})();
async function field(foes,{cte=true,party=['archer','knight'],runtime=null}={}){
  const {spatialEngine}=await import('../src/engine.mjs');
  const {terrainSpace}=await import('../src/terrain.mjs');
  const {createWorldCombat}=await import('../src/world3d-combat.mjs');
  const {createMap}=await import('../editor/terrain-edit.mjs');
  const {buildCtePacket,cteRuntimeMap}=await import('../src/cte/map.mjs');
  const b=W.createBattle(1,W.defaults(),'practice',{party,wind:0});
  const packet=buildCtePacket(createMap({width:30,height:25,cellMeters:1})),map=cteRuntimeMap(packet),world=createWorldCombat(map,packet);
  globalThis.HonroWorld??={archetypes:{}};
  const Engine=spatialEngine(W,terrainSpace(map,world),null,world);
  const heroes=party.map(cls=>b.units.find(u=>u.side===0&&u.cls===cls)??W.makeUnit(cls,0,0,0,{id:'p-'+cls,loadout:[]}));heroes.forEach((u,i)=>Object.assign(u,{x:400+i*20,y:900,maxHp:5000,hp:5000}));
  // runtime: build the foes through the game's own unit factory in an unprepared (editor/custom) battle.
  const units=foes.map(([id,kind,level,x,extra])=>{
    if(runtime)return Object.assign(runtime.HonroUnits.create({kind,id,x,y:900,level,team:'enemy'},b),{awake:true},extra);
    const u=W.makeUnit('knight',1,x,900,{id,loadout:[...(W.MONSTER_KINDS[kind].skills??{naruWarden:['HWD01','HWD02'],bier:['HMO01','HMO02']}[kind])]});
    W.applyMonsterStats(u,kind,level);return Object.assign(u,{awake:true},extra);
  });
  b.units=[...heroes,...units];b.waters=[];b.fields=[];
  if(runtime){b.honroCustom=true;runtime.HonroMonsterRoster.adoptSpecies(b);}else b.honroMonsterReworkRevision=1;
  if(cte)b.tvCteCampaign='cte-act1';
  const e=new Engine(b,()=>{});e.random=()=>.99;
  const hits=[];const hurt=e.hurt.bind(e);
  e.hurt=(u,amount,owner,direct,p,source,kind,skill,provenance)=>{const hp=u.hp;const r=hurt(u,amount,owner,direct,p,source,kind,skill,provenance);hits.push({id:u.id,owner,skill:provenance?.skill??skill,pattern:provenance?.monsterPattern,loss:hp-u.hp});return r;};
  return {e,b,heroes,units,hits};
}
// Answer the warning and let the enemy team act on it (the real release path).
function release(e,u){
  const w=u.honroMonsterWindup;w.seen=true;w.answered.push(w.target);e.b.teamEnds[0]=w.teamEnd+1;
  e.b.side=1;e.b.phase='aim';e.b.turnAge=1;u.acted=false;e.enemyAction(u);
}

test('M2 monster skill rank follows the common rule; basic skills stay rank 1', async () => {
  const {e,units:[m],heroes:[a]}=await field([['m','hound',11,700]]);
  const at=rank=>{m.ranks.HBM01=rank;return e.effective(W.SKILLS.HBM01,m).damage;};
  for(const rank of [2,4])assert.ok(Math.abs(at(rank)/at(1)-W.skillDamageFactor(rank))<1e-9,'rank '+rank);
  assert.equal(W.monsterStats('hound',11).rank,4,'Lv11 hostile kind reaches rank 4');
  const basic=rank=>{a.ranks.A01=rank;return e.effective(W.SKILLS.A01,a).damage;};
  assert.equal(basic(5),basic(1),'a basic skill never scales with rank');
});

test('M2 a pattern releases the canon move skill; support moves carry none', async () => {
  // Native naru warden: near target -> 진흙 밀기 (HWD02 터줏바람), far target -> 횡쓸기 (HWD01 장승못).
  const scale=112.5;
  const pick=async gap=>{
    const {e,units:[w],heroes:[a]}=await field([['w','naruWarden',3,400+gap,{honroMonsterPattern:'naruWarden'}]]);
    assert.ok(e.tryEnemySpecialAction(w,a),'prepared at '+gap);return w.honroMonsterWindup;
  };
  const near=await pick(1.5*scale),far=await pick(3*scale);
  assert.deepEqual([near.move,near.attack],['push','HWD02']);
  assert.deepEqual([far.move,far.attack],['sweep','HWD01']);
  assert.ok(near.damage>0&&far.damage>0);
  // Two linked fire spirits merge: a support move, no skill and no damage.
  const {e,units:[f],heroes:[a]}=await field([['f1','dokkaebibul',4,560,{honroMonsterPattern:'dokkaebibul',honroMonsterGroup:1}],['f2','dokkaebibul',4,600,{honroMonsterPattern:'dokkaebibul',honroMonsterGroup:1}]]);
  assert.ok(e.tryEnemySpecialAction(f,a));
  assert.equal(f.honroMonsterWindup.shape,'merge');
  assert.equal(f.honroMonsterWindup.attack,undefined);
  assert.equal(f.honroMonsterWindup.damage,0);
});

test('M2 boss telegraph: dodging the marked zone avoids it, staying takes the named skill once', async () => {
  const run=async dodge=>{
    const {e,units:[w],heroes:[a],hits}=await field([['w','naruWarden',3,400+3*112.5,{honroMonsterPattern:'naruWarden'}]]);
    assert.ok(e.tryEnemySpecialAction(w,a));const windup={...w.honroMonsterWindup};
    if(dodge){const p=e.actorWorld(a);assert.ok(e.placeWorldActor(a,{xyz:{...p,y:p.y+6}},true),'the target steps 6 m aside');}
    release(e,w);
    return {windup,hits:hits.filter(h=>h.owner==='w')};
  };
  const hit=await run(false),miss=await run(true);
  assert.equal(miss.hits.length,0,'outside the warned lane nothing lands');
  assert.equal(hit.hits.length,1,'one blow on the answered target');
  assert.deepEqual([hit.hits[0].skill,hit.hits[0].pattern],[hit.windup.attack,'naruWarden'],'provenance is the telegraphed skill');
  assert.ok(hit.hits[0].loss>0);
});

test('M2 the knot keeps its binding skill and a fixed tick; pattern and knot damage ignore the target maxHp', async () => {
  const run=async heroHp=>{
    const {e,b,units:[m],heroes:[a,k],hits}=await field([['m','shade',4,700,{honroMonsterPattern:'sonmalmyeong'}]],{cte:false});
    a.maxHp=a.hp=k.maxHp=k.hp=heroHp;
    assert.ok(e.tryEnemySpecialAction(m,a),'the pattern is prepared');
    const w=m.honroMonsterWindup;
    release(e,m);
    const knot=a.honroMonsterCondition;
    // A later change to the binder's loadout or another skill must not alter the running condition.
    m.loadout=['HSH01'];
    b.side=1;const before=a.hp+k.hp;e.completeTeamTransition();
    return {w,knot,tick:before-(a.hp+k.hp),hits};
  };
  const small=await run(400),large=await run(4000);
  assert.equal(small.w.attack,'HSH02','the knot pattern names 매듭실');
  assert.equal(small.knot?.kind,'knot');
  assert.equal(small.knot.attack,'HSH02');
  assert.ok(Math.abs(small.knot.tick-small.w.damage*.35)<1e-9);
  assert.equal(large.w.damage,small.w.damage,'pattern damage is the skill, not the target');
  assert.ok(small.tick>0);
  assert.equal(large.tick,small.tick,'the knot tick does not read the target maxHp');
  const tick=small.hits.filter(h=>h.owner==='m').at(-1);
  assert.deepEqual([tick.skill,tick.pattern],['HSH02','sonmalmyeong'],'the tick carries its source skill without a second impulse');
});

test('M2 support heals by the supporter power, never by the ally maxHp', async () => {
  const run=async allyHp=>{
    const {e,units:[m,v],heroes:[a]}=await field([['m','mourner',6,700,{honroMonsterPattern:'mourner'}],['v','hound',6,760]]);
    v.maxHp=allyHp;v.hp=Math.round(allyHp*.5);
    const before=v.hp;assert.ok(e.tryEnemySpecialAction(m,a),'a wounded ally is supported');
    return {heal:v.hp-before,shield:v.shield,power:e.effective(W.SKILLS.HMO01,m).damage};
  };
  const small=await run(300),large=await run(3000);
  assert.equal(small.heal,Math.round(small.power));
  assert.equal(large.heal,small.heal);
  assert.equal(large.shield,small.shield);
  const {e,units:[m],heroes:[a]}=await field([['m','mourner',6,700,{honroMonsterPattern:'mourner'}],['v','hound',6,760]]);
  assert.ok(!e.tryEnemySpecialAction(m,a)||!!m.honroMonsterWindup,'no wounded ally: no support action');
});

test('M3-A1 merged dokkaebibul: merge, then a real telegraphed attack with its canon skill, then split keeping HP and XP', async () => {
  const run=async dodge=>{
    const {e,units:[f1,f2],heroes:[a],hits}=await field([['f1','dokkaebibul',4,560,{honroMonsterPattern:'dokkaebibul',honroMonsterGroup:1,xpBudget:7}],
      ['f2','dokkaebibul',4,600,{honroMonsterPattern:'dokkaebibul',honroMonsterGroup:1,xpBudget:5}]]);
    f2.hp=Math.round(f2.maxHp*.8);
    const parts=[f1,f2].map(u=>({hp:u.hp,maxHp:u.maxHp,xp:u.xpBudget}));
    assert.ok(e.tryEnemySpecialAction(f1,a));assert.equal(f1.honroMonsterWindup.shape,'merge');
    release(e,f1);
    assert.equal(f1.honroMonsterState.merge.length,2,'the flames merged');
    assert.equal(f1.maxHp,parts[0].maxHp+parts[1].maxHp);assert.equal(f1.hp,parts[0].hp+parts[1].hp);
    assert.equal(hits.filter(h=>h.owner==='f1').length,0,'the merge itself is not an attack');
    // The next round's completed action spends the one-round cooldown (monsterActionCompleted).
    f1.honroMonsterState.cooldown=0;
    assert.ok(e.tryEnemySpecialAction(f1,a),'the merged flame telegraphs an attack');
    const w={...f1.honroMonsterWindup};
    assert.deepEqual([w.shape,w.attack],['area','HLN02'],'a normal area attack with the canon merged skill');
    assert.ok(Math.abs(w.damage-e.effective(W.SKILLS.HLN02,f1).damage*.82)<1e-9,'common pattern damage from the canon skill');
    if(dodge){const p=e.actorWorld(a);assert.ok(e.placeWorldActor(a,{xyz:{...p,y:p.y+6}},true));}
    const merged=f1.hp;
    release(e,f1);
    const blows=hits.filter(h=>h.owner==='f1');
    assert.equal(f1.honroMonsterState.merge,undefined,'the flame splits after its attack');
    assert.equal(f2.honroMonsterState?.mergedInto,undefined);
    assert.deepEqual([f1.maxHp,f2.maxHp],[parts[0].maxHp,parts[1].maxHp],'each part gets its own maxHp back');
    assert.ok(Math.abs(f1.hp+f2.hp-merged)<1e-9,'split keeps the merged HP');
    assert.deepEqual([f1.xpBudget,f2.xpBudget],[parts[0].xp,parts[1].xp],'XP stays with each part');
    return {w,blows};
  };
  const hit=await run(false),miss=await run(true);
  assert.equal(hit.blows.length,1);
  assert.deepEqual([hit.blows[0].skill,hit.blows[0].pattern],['HLN02','dokkaebibul']);
  assert.ok(hit.blows[0].loss>0);
  assert.equal(miss.blows.length,0,'dodging the warned area avoids it, and the flame still splits');
});

test('M3-A2 allied NPC skills and ranks come only from the canon kind, also after a save round trip', async () => {
  const ctx=vm.createContext({console,performance,structuredClone});
  {
    vm.runInContext(await buildCore({topview:true}),ctx);ctx.HONRO_PROGRESSION={stages:[]};
    vm.runInContext(readFileSync(new URL('../../shared/runtime/world.js',import.meta.url),'utf8'),ctx);
    const K=ctx.HONRO_CORE,b={units:[],nextId:1};
    for(const [role,kind,level] of [['daoist','npc-damheo',2],['daoist','npc-damheo',7],['medium','npc-sodan',9],['medium','ally-medium',10],['guard','ally-guard',5],['healer','ally-healer',4]]){
      const u=ctx.HonroWorld.ally(b,'x',role,kind,level,0,0),rank=K.monsterStats(kind,level).rank;
      assert.deepEqual([...u.loadout],[...K.MONSTER_KINDS[kind].skills],kind+' loadout is canon');
      for(const id of u.loadout){assert.ok(K.SKILLS[id]?.enemyOnly,id+' is an NPC skill');assert.equal(u.ranks[id],rank,kind+' L'+level+' '+id+' rank');}
      const saved=JSON.parse(JSON.stringify(u));
      assert.deepEqual([saved.loadout,saved.ranks],[[...u.loadout],{...u.ranks}],'save keeps the canon loadout and ranks');
    }
    const allies=readFileSync(new URL('../../shared/runtime/allies.js',import.meta.url),'utf8');
    assert.doesNotMatch(allies,/u\.loadout\s*=|focus=u\.maxFocus=999|ranks\[skill\]=Math\.max\(1/,'the ally AI never rewrites loadout, ranks or focus');
  }
});

test('M3-A3 Act 1 special species are canon kinds with their own stats, existence and skills', () => {
  for(const key of ['geuseundae','dokkaebibul','muyeo']){
    const kind=W.MONSTER_KINDS[key];
    assert.equal(kind.side,'hostile',key);
    for(const id of [...kind.skills,...Object.values(kind.moves)])assert.ok(W.SKILLS[id]&&kind.skills.includes(id),key+' owns '+id);
    const u=W.makeUnit(kind.cls,1,0,0,{id:key,loadout:[...kind.skills]});W.applyMonsterStats(u,key,6);
    assert.deepEqual([u.maxHp,u.attack],[W.monsterStats(key,6).hp,W.monsterStats(key,6).attack]);
    assert.equal(W.defenseForUnit(u),kind.existence);
  }
});

test('M3-A4 NPC copies of hero skills carry authored damage; no normalization factor runs for them', () => {
  const copies=Object.values(W.SKILLS).filter(s=>s.enemyOnly&&s.legacyId);
  assert.ok(copies.length>=50);
  for(const s of copies){
    assert.equal(s.authoredDamage,true,s.id);
    assert.equal(W.skillBalanceFactor(s),1,s.id);
  }
  // Baked from the last effective values (authored x factor), e.g. LO09 29 x 1.849, LA01 43 x 1.559, LS01 54 x .865.
  assert.deepEqual(['LO09','LO10','LA01','LA02','LM01','LM06','LS01','LS09'].map(id=>W.SKILLS[id].damage),[53.6,48.7,67,71.5,63.8,46,46.7,50.8]);
  assert.notEqual(W.SKILLS.A01.damage,W.SKILLS.LA01.damage,'hero skills are untouched');
});

test('M1.1 one arrow hit applies exactly one HPX impulse', async () => {
  const {e,owner,warden,at,shot}=await arena();
  let calls=0;const impulse=e.worldBodies.impulse.bind(e.worldBodies);e.worldBodies.impulse=(...args)=>{calls++;return impulse(...args);};
  e.hurt(warden,30,owner.id,true,shot('A01',1),{hpxContact:at(warden,.72),xyz:at(warden,.72)});
  assert.equal(calls,1);
});

// MONSTER-CORE M3.1: the game's own unit factory, roster and editor palette, loaded as the game loads them.
const R=await (async()=>{
  const r=vm.createContext({console,performance,structuredClone});vm.runInContext(await buildCore({topview:true}),r);
  Object.assign(r,{HONRO_PROGRESSION:{stages:[]},HONRO_CONTENT:{hero:{}}});
  for(const file of ['shared/runtime/world.js','shared/runtime/monster-rework-roster.js','shared/map/units.js'])
    vm.runInContext(readFileSync(new URL('../../'+file,import.meta.url),'utf8'),r);
  Object.assign(r,{HonroProgression:{enemyXP(b,u){u.xpBudget=7;}},HonroMapEngine:{surfaceY:()=>null}});
  return r;
})();
const SPECIES=Object.entries(C.MONSTER_KINDS).filter(([,k])=>k.species).map(([id])=>id);

test('M3.1 the kind alone decides stats, skills and species pattern on every creation path', () => {
  assert.deepEqual(SPECIES,['geuseundae','dokkaebibul','muyeo','minecart','waterwheel','stoneLantern','resonance','keeper','sealGuard','sealArcher','ledgerGhost','drowned','taerok','mudCrab','seaLamp','lampKeeper','netGhost']);
  const b={units:[],honroCustom:true};
  for(const kind of [...SPECIES,'hound']){
    const k=C.MONSTER_KINDS[kind],s=C.monsterStats(kind,4);
    const made=[R.HonroWorld.createEnemy(b,{kind,level:4,x:0,y:0}),R.HonroUnits.create({kind,id:'e-'+kind,x:0,y:0,level:4,team:'enemy'},b)];
    for(const u of made){
      assert.deepEqual([u.monsterKind,u.level,u.maxHp,u.attack,u.armor],[kind,4,s.hp,s.attack,0],kind+' stats');
      assert.deepEqual([...u.loadout],[...k.skills],kind+' skills');
      for(const id of u.loadout)assert.equal(u.ranks[id],s.rank,kind+' '+id+' rank');
      assert.deepEqual([u.honroMonsterSpecies,u.honroMonsterPattern],k.species?[kind,kind]:[undefined,undefined],kind+' species pattern');
      assert.deepEqual([u.name,u.intent,u.honroType,u.xpBudget],[k.name,k.intent,k.look,7],kind+' identity and XP');
    }
  }
  assert.throws(()=>R.HonroUnits.create({kind:'muyeo',id:'m',x:0,y:0,team:'enemy'},b),/integer level/,'a monster needs an explicit level');
  // An authored identity change: the slot keeps level and footprint, everything else follows the kind.
  const slot=R.HonroWorld.createEnemy(b,{kind:'hound',level:5,x:0,y:0});
  R.HonroWorld.becomeKind(b,slot,'muyeo');
  assert.deepEqual([slot.monsterKind,slot.level,slot.maxHp,slot.h,slot.honroMonsterPattern],['muyeo',5,C.monsterStats('muyeo',5).hp,C.MONSTER_KINDS.hound.h,'muyeo']);
  R.HonroWorld.becomeKind(b,slot,'hound');
  assert.deepEqual([slot.honroMonsterSpecies,slot.honroMonsterPattern,[...slot.loadout]],[undefined,undefined,['HBM01']]);
});

test('M3.1 an editor or custom battle holding a species runs its pattern rules', () => {
  const plain={units:[R.HonroWorld.createEnemy({units:[]},{kind:'hound',level:2,x:0,y:0})],honroCustom:true};
  R.HonroMonsterRoster.adoptSpecies(plain);
  assert.equal(plain.honroMonsterReworkRevision,undefined,'no species, no pattern system');
  const custom={units:[],honroCustom:true};
  custom.units.push(R.HonroWorld.createEnemy(custom,{kind:'hound',level:2,x:0,y:0}),R.HonroWorld.createEnemy(custom,{kind:'dokkaebibul',level:2,x:0,y:0}));
  assert.equal(custom.honroMonsterReworkRevision,undefined,'adoption waits for the whole compiled population');
  R.HonroMonsterRoster.adoptSpecies(custom);
  assert.equal(custom.honroMonsterReworkRevision,1);
  const live={units:[],honroCustom:true,honroCounters:{}};
  R.HonroWorld.createEnemy(live,{kind:'geuseundae',level:3,x:0,y:0});
  assert.equal(live.honroMonsterReworkRevision,1,'a species spawned into a running battle enables its rules');
});

test('M3.1 directly created dokkaebibul merge in an unprepared custom battle', async () => {
  const {e,units:[f1,f2],heroes:[a]}=await field([['f1','dokkaebibul',4,560],['f2','dokkaebibul',4,600]],{runtime:R});
  assert.equal(e.b.honroMonsterReworkRevision,1);
  assert.deepEqual([f1.honroMonsterPattern,f2.honroMonsterPattern],['dokkaebibul','dokkaebibul']);
  assert.ok(e.tryEnemySpecialAction(f1,a));assert.equal(f1.honroMonsterWindup.shape,'merge');
  release(e,f1);
  assert.equal(f1.honroMonsterState.merge.length,2,'the directly placed flames merged');
});

test('M3.1 stageOverrides cannot change a fighter loadout or quantitative spec', () => {
  const b={units:[]};
  for(const key of ['loadout','hp','attack','armor','focus','maxFocus','regen','xpBudget','existenceShift','honroMonsterSpecies'])
    assert.throws(()=>R.HonroUnits.create({kind:'hound',id:'o-'+key,x:0,y:0,level:2,team:'enemy',stageOverrides:{[key]:key==='loadout'?['HLN02']:1}},b),/MONSTER-CORE/,key);
  const u=R.HonroUnits.create({kind:'hound',id:'meta',x:0,y:0,level:2,team:'enemy',stageOverrides:{elite:true,fixed:true,honroCluster:'west',awake:true}},b);
  assert.deepEqual([u.elite,u.fixed,u.honroCluster,u.maxHp],[true,true,'west',C.monsterStats('hound',2).hp],'placement and AI metadata stay authorable');
});

test('M3.1 the editor palette offers every spawnable kind and places it with a level', async () => {
  const {CTE_ACTORS}=await import('../src/cte/editor-actors.mjs');
  const {actorIdentity}=await import('../src/actor-geometry.mjs');
  const palette=new Map(Object.values(CTE_ACTORS).filter(a=>a.paletteGroup==='monster').map(a=>[a.archetype,a]));
  for(const [kind,k] of Object.entries(C.MONSTER_KINDS).filter(([,k])=>k.side==='hostile')){
    const actor=palette.get(kind);assert.ok(actor,kind+' is in the editor palette');
    assert.equal(!!actor.airborne,!!k.flying,kind+' airborne matches the canon');
    if(k.species)assert.equal(actorIdentity({id:'x',tvCteActorModel:kind}).model,actor.model,kind+' plays with its species profile on the palette model');
  }
  const playtest=readFileSync(new URL('../src/cte/editor-playtest.mjs',import.meta.url),'utf8');
  assert.match(playtest,/level:anchor\.level\?\?1/,'editor monsters are created with an explicit level');
  assert.match(playtest,/adoptSpecies\(battle\)/,'the editor battle enables species patterns');
});
