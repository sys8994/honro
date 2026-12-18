// MONSTER-CORE M1: one stat path (kind base × level growth) and one A/B/C hit zone per damage event.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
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
