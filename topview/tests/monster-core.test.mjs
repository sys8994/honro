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

test('M1.1 existence: four companion profiles, canon kinds keep their vector in any allegiance', () => {
  const hero=cls=>C.defenseForUnit(C.makeUnit(cls,0,0,0,{id:'p-'+cls}));
  assert.deepEqual({...hero('archer')},{form:1,qi:.88,soul:.82});
  assert.deepEqual({...hero('mage')},{form:1,qi:.96,soul:.82});
  assert.deepEqual({...hero('knight')},{form:1,qi:.84,soul:.78});
  assert.deepEqual({...hero('occultist')},{form:1,qi:.88,soul:.96});
  const sodan=C.makeUnit('occultist',2,0,0,{id:'npc'});C.applyMonsterStats(sodan,'npc-sodan',11);
  assert.equal(C.defenseForUnit(sodan),C.MONSTER_KINDS['npc-sodan'].existence,'an allied NPC uses its kind');
  const hound=C.makeUnit('knight',1,0,0,{id:'h'});C.applyMonsterStats(hound,'hound',2);
  const hostile=C.defenseForUnit(hound);hound.side=0;hound.enthrall={owner:'p'};
  assert.equal(C.defenseForUnit(hound),hostile,'an enthralled monster keeps its kind vector');
  assert.deepEqual({...C.defenseForUnit({side:0,cls:'knight'})},{form:1,qi:.84,soul:.78},'the camp view reads the same profile');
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

test('M1.1 a pattern uses its own heaviest skill; pattern and knot damage ignore the target maxHp', async () => {
  // Monster skills are registered by the shared world runtime, as in the game.
  const w=vm.createContext({console,performance,structuredClone});vm.runInContext(await buildCore({topview:true}),w);
  w.HONRO_PROGRESSION={stages:[]};
  vm.runInContext(readFileSync(new URL('../../shared/runtime/world.js',import.meta.url),'utf8').split('// MONSTER-CORE: presentation')[0]+'})(globalThis);',w);
  const W=w.HONRO_CORE;
  const {spatialEngine}=await import('../src/engine.mjs');
  const {terrainSpace}=await import('../src/terrain.mjs');
  const {createWorldCombat}=await import('../src/world3d-combat.mjs');
  const {createMap}=await import('../editor/terrain-edit.mjs');
  const {buildCtePacket,cteRuntimeMap}=await import('../src/cte/map.mjs');
  const run=heroHp=>{
    const b=W.createBattle(1,W.defaults(),'practice',{party:['archer','knight'],wind:0});
    const packet=buildCtePacket(createMap({width:30,height:25,cellMeters:1})),map=cteRuntimeMap(packet),world=createWorldCombat(map,packet);
    globalThis.HonroWorld??={archetypes:{}};
    const Engine=spatialEngine(W,terrainSpace(map,world),null,world);
    const [a,k]=b.units;Object.assign(a,{x:400,y:900,maxHp:heroHp,hp:heroHp});Object.assign(k,{x:420,y:900,maxHp:heroHp,hp:heroHp});
    const m=W.makeUnit('knight',1,700,900,{id:'m',loadout:['HSH01','HSH02']});W.applyMonsterStats(m,'shade',4);
    m.honroMonsterPattern='sonmalmyeong';m.awake=true;
    b.units=[a,k,m];b.waters=[];b.fields=[];b.honroMonsterReworkRevision=1;
    const e=new Engine(b,()=>{});e.random=()=>.99;
    assert.ok(e.tryEnemySpecialAction(m,a),'the pattern is prepared');
    const windup=m.honroMonsterWindup;
    a.honroMonsterCondition={kind:'knot',source:'m',serial:1,expiry:99};
    b.side=1;const before=a.hp+k.hp;e.completeTeamTransition();
    return {attack:windup.attack,damage:windup.damage,knot:before-(a.hp+k.hp)};
  };
  const small=run(400),large=run(4000);
  const heaviest=['HSH01','HSH02'].sort((x,y)=>W.SKILLS[y].damage-W.SKILLS[x].damage)[0];
  assert.equal(small.attack,heaviest,'windup names the real skill it will deliver');
  assert.equal(large.damage,small.damage,'pattern damage is the skill, not the target');
  assert.ok(small.knot>0);
  assert.equal(large.knot,small.knot,'the knot tick is a share of the binder skill, not of the target maxHp');
});

test('M1.1 one arrow hit applies exactly one HPX impulse', async () => {
  const {e,owner,warden,at,shot}=await arena();
  let calls=0;const impulse=e.worldBodies.impulse.bind(e.worldBodies);e.worldBodies.impulse=(...args)=>{calls++;return impulse(...args);};
  e.hurt(warden,30,owner.id,true,shot('A01',1),{hpxContact:at(warden,.72),xyz:at(warden,.72)});
  assert.equal(calls,1);
});
