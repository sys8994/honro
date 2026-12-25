import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {terrainSpace} from '../src/terrain.mjs';

// 2026-12-15 user report (act1-04): after killing a crow pressed into the
// big rock beside the gate, the player turn stayed on "착지 대기 중".
// The corpse jittered on non-landable rock without ever sleeping.
// The same battle, with the two heroes and that crow, on today's gate rocks.
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
const native={HONRO_CORE:C,HONRO_PROGRESSION:JSON.parse(await readFile('game/config/progression.json','utf8'))};
vm.runInNewContext(await readFile('shared/runtime/world.js','utf8'),native);
for(const name of ['contribution-xp','progression'])vm.runInNewContext(await readFile('shared/runtime/'+name+'.js','utf8'),native);
globalThis.HonroProgression=native.HonroProgression;globalThis.HonroWorld=native.HonroWorld;
const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-04-world3d.json.gz',import.meta.url))));
const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet);
const Engine=spatialEngine(C,terrainSpace(map,world),{},world);
const base=JSON.parse(gunzipSync(await readFile(new URL('./fixtures/act1-04-rock-crow.json.gz',import.meta.url))));

function kill(at,{fallback=true}={}){
  const b=structuredClone(base),crow=b.units.find(u=>u.id==='foe-6');
  b.units=b.units.filter(u=>u.side===0||u===crow);
  const e=new Engine(b,()=>{}),W=e.worldBodies;
  for(const u of b.units.filter(u=>u.side===0)){const at=map.anchors[u.id]??map.anchors.start,q=W.get(u);q.position={x:at.x,y:at.y,z:at.z};q.target={...q.position};}
  if(!fallback)e.settlePending=()=>e.actionMotionPending();
  const body=W.get(crow);
  body.position={...at};body.target={...at};body.velocity={x:0,y:0,z:0};body.quiet=.25;
  W.impulse(crow,{x:0,y:0,z:2},{owner:'p-mage',skill:'M01',shot:1});
  e.hurt(crow,99999,'p-mage',true);
  Object.assign(b,{phase:'flight',side:0,active:'p-mage',projectiles:[],resolveAge:0});
  let t=0;
  for(;t<30&&['flight','review'].includes(b.phase);t+=1/60)e.tick(1/60);
  return {t,b,body:crow.hpx,W,crow};
}

test('a corpse wedged on the act1-04 rock face rests and releases the player turn',()=>{
  for(const at of [{x:39.5,y:30.6,z:17},{x:42,y:32,z:18},{x:58.5,y:29.5,z:14}]){
    const {t,b,body,W,crow}=kill(at,{fallback:false});
    assert.ok(t<30,`HPX alone settles the wedged corpse at ${JSON.stringify(at)}`);
    assert.ok(!['flight','review'].includes(b.phase));
    assert.equal(W.bodyBusy(crow),false);
    assert.ok(body.position.z>13,'the corpse stays on the rock, not pushed through it');
  }
});

test('player flight and review stop waiting for an unsettled body after the settle deadline',()=>{
  const b=structuredClone(base),e=new Engine(b,()=>{});
  e.settleBusy=()=>true;
  Object.assign(b,{phase:'flight',side:0,active:'p-mage',projectiles:[],resolveAge:0});
  let t=0;
  for(;t<20&&['flight','review'].includes(b.phase);t+=1/60)e.tick(1/60);
  assert.ok(t>7.9&&t<11,`released after ${t.toFixed(2)}s`);
});
