import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import vm from 'node:vm';
import {C} from './descendant-contact-fixture.mjs';
import {compileFile,practicePacket,practiceSource} from '../tools/cte-map-cli.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {cteRuntimeMap} from '../src/cte/map.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {placePractice} from '../src/world3d-practice.mjs';

const packet=await compileFile(practiceSource);
const units=packet.placements.filter(p=>p.kind==='unit');

test('the shipped 허공터 packet is the compiled practice ridge',async()=>{
  const shipped=JSON.parse(gunzipSync(await readFile(practicePacket)));
  assert.equal(shipped.elevationRevision,packet.elevationRevision);
  assert.equal(packet.cte.mapId,'practice-act1');
});

// 게임과 같은 무리를 같은 자리에 세운다.
globalThis.HonroProgression??={enemyXP(){}};
vm.runInThisContext(await readFile(new URL('../../shared/runtime/training-field.js',import.meta.url),'utf8'));
const F=globalThis.HonroTrainingField,collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
const map=cteRuntimeMap(packet),spatial=createWorldCombat(map,packet,collision),space=terrainSpace(map,spatial);
const options=(herdSeed,more={})=>({herdSeed,skySeed:1,time:'any',weather:'any',wind:null,foeLevel:null,...more});
function place(seed){
  const hero=C.makeUnit('archer',0,0,0,{id:'p-archer'});hero.level=12;
  const b={units:[hero]},o=options(seed);let index=0;
  for(const [group,z] of F.herd(seed).entries()){b.units.push(...F.stand(b,o,z,group,index));index+=z.kinds.length;}
  return {b,whole:placePractice(b,space,spatial)};
}

test('every herd finds ground it can stand on, apart from the others and reachable on foot',()=>{
  const from=movement.surfaceAt(...['x','y'].map(k=>units.find(u=>u.id==='p-archer')[k])),kinds=new Set(),counts={};
  for(let seed=1;seed<=60;seed++){
    const {b,whole}=place(seed);assert.ok(whole,'seed '+seed);
    const at=b.units.map(u=>({u,...spatial.toWorld(u.x,u.y-u.h/2),air:u.tvCteAirZ}));
    for(const [i,p] of at.entries()){
      kinds.add(p.u.honroTrainingKind);
      if(p.u.honroTrainingZone){const row=(counts[p.u.honroTrainingZone]??=[99,0]),n=at.filter(q=>q.u.honroTrainingZone===p.u.honroTrainingZone).length;row[0]=Math.min(row[0],n);row[1]=Math.max(row[1],n);}
      for(const q of at.slice(i+1))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>1.3,`seed ${seed} ${p.u.id} ${q.u.id}`);
      if(Number.isFinite(p.air)){assert.ok(p.air-movement.surfaceAt(p.x,p.y).z>1.8);continue;}
      const floor=movement.surfaceAt(p.x,p.y,p.u.tvCteSupport.z===undefined?Infinity:p.u.tvCteSupport.z+.1);
      assert.ok(floor?.landable&&!(movement.waterDepth(floor)>.05),p.u.id);
      if(seed<=3&&p.u.side===1){const route=movement.route(from,floor,.2);assert.ok(route.points.length&&!route.limited&&!route.partial,`seed ${seed} ${p.u.id} ${p.u.honroTrainingZone}`);}
    }
  }
  assert.ok(kinds.size>24,String(kinds.size));
  const within=(id,low,high)=>assert.ok(counts[id][0]>=low&&counts[id][1]<=high,id+' '+counts[id]);
  within('weak',1,2);within('squad',2,3);within('elite',1,1);within('air',3,6);within('dense',8,15);within('file',4,7);within('lord',3,4);
});

test('one seed is one herd and one sky, and each can change without the other',()=>{
  assert.deepEqual(F.herd(7),F.herd(7));assert.notDeepEqual(F.herd(7),F.herd(8));
  assert.deepEqual(F.sky(options(1)),F.sky(options(2)));
  assert.equal(F.sky(options(1,{time:'night',weather:'storm',wind:-20})).entry.start,'22:10');
  const seen=new Set();
  for(let skySeed=1;skySeed<400;skySeed++){
    const s=F.sky({...options(1),skySeed}),[,,,low,high]=F.weathers[s.weather];seen.add(s.time+s.weather);
    assert.ok(Math.abs(s.wind)>=low&&Math.abs(s.wind)<=high);
    if(s.time==='dawn')assert.notEqual(s.weather,'gale');
  }
  assert.ok(seen.size>=20,String(seen.size));
});

test('foes follow the hero\'s level or the one that was set',()=>{
  const level=(more,hero={side:0,level:23})=>{const z=F.herd(3)[1];return F.stand({units:[hero]},options(3,more),z,1,0)[0].level;};
  // 동행은 80까지, 적은 30까지 자란다. 두 레벨에 하나씩 따라온다.
  assert.equal(level({}),12);assert.equal(level({foeLevel:27}),27);assert.equal(level({},{side:0,level:80}),30);
});

test('the hanging tarn feeds the stream and the stream pours off the rim',()=>{
  const outlets=packet.hydrology.outlets.map(o=>[o.from,o.to]);
  assert.deepEqual(outlets.sort(),[['hanging-tarn','ridge-stream'],['ridge-stream',null]]);
  assert.equal(packet.falls.length,2);
});
