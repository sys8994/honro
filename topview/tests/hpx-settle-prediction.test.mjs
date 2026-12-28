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

// 2026-12-16 user report (act1-06): a struck 교각귀 kept sliding slowly and
// held each turn boundary until the settle deadline, ~1 min per round.
// On a gentle slope the body entered a stick-slip micro creep that never met
// the quiet test nor the 6s wedged stall. Settle prediction rests it.
// The spots below lie on today's gorge: the wooded west slope, and the rim above the way down.
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
const native={HONRO_CORE:C,HONRO_PROGRESSION:JSON.parse(await readFile('game/config/progression.json','utf8'))};
vm.runInNewContext(await readFile('shared/runtime/world.js','utf8'),native);
for(const name of ['contribution-xp','progression'])vm.runInNewContext(await readFile('shared/runtime/'+name+'.js','utf8'),native);
globalThis.HonroProgression=native.HonroProgression;globalThis.HonroWorld=native.HonroWorld;
const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-06-world3d.json.gz',import.meta.url))));
const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet);
const Engine=spatialEngine(C,terrainSpace(map,world),{},world);
const base=JSON.parse(gunzipSync(await readFile(new URL('./fixtures/act1-06-bridge-warden.json.gz',import.meta.url))));
const dt=1/30;

function strike(x,y,mag){
  const b=structuredClone(base),events=[],e=new Engine(b,event=>events.push(event)),W=e.worldBodies;
  const u=b.units.find(u=>u.id==='midboss-stage6'),body=W.get(u),floor=world.movement.surfaceAt(x,y,200);
  Object.assign(body,{position:{x,y,z:floor.z},target:null,velocity:{x:0,y:0,z:0},ground:null,quiet:0});
  for(let i=0;i<30;i++)e.tick(dt);
  const a=((x*7+y*13)%360)*Math.PI/180,M=W.profile(u).mass;
  W.impulse(u,{x:Math.cos(a)*mag*M,y:Math.sin(a)*mag*M,z:M},{owner:'p-mage',skill:'M01',shot:1});
  Object.assign(b,{phase:'flight',side:0,active:'p-mage',projectiles:[],resolveAge:0});
  return {b,e,W,u,body,events};
}

test('a struck 교각귀 creeping on the act1-06 slope rests by prediction and releases the turn',()=>{
  // Which of these creeps and which stops dead turns on a few centimetres of ground, so each must let go and one must have crept. Open slopes: among stones the body wedges and says nothing of creep.
  let crept;
  for(const [x,y] of [[12,36],[30,84]]){
    const run=strike(x,y,9);
    let t=0,lastBusy=0;
    for(;t<20;t+=dt){run.e.tick(dt);if(run.W.bodyBusy(run.u))lastBusy=t;}
    assert.ok(lastBusy<5,`${x},${y}: busy until ${lastBusy.toFixed(2)}s`);
    if(run.body.recovery==='predicted-rest'){crept=run;break;}
  }
  assert.ok(crept,'a slope where the body creeps');
  const {b,e,W,u,body,events}=crept;
  assert.ok(!['flight','review'].includes(b.phase));
  assert.equal(events.filter(ev=>ev.type==='enemyStall'&&ev.reason==='player-settle-deadline').length,0);
  const rest={...body.position};
  for(let i=0;i<300;i++)e.tick(dt);
  assert.ok(Math.hypot(body.position.x-rest.x,body.position.y-rest.y,body.position.z-rest.z)<.01,'no creep after rest');
  // A new hit wakes the resting body.
  const M=W.profile(u).mass;
  W.impulse(u,{x:4*M,y:0,z:M},{owner:'p-mage',skill:'M01',shot:2});
  for(let i=0;i<10;i++)e.tick(dt);
  assert.ok(Math.hypot(body.position.x-rest.x,body.position.y-rest.y)>.3,'impulse moves the rested body');
});

test('settle prediction does not cut real motion short: a long tumble still finishes on the ground',()=>{
  const {e,W,u}=strike(35.6,67.5,4);
  const start={...u.hpx.position};
  let t=0,lastBusy=0;
  for(;t<20;t+=dt){e.tick(dt);if(W.bodyBusy(u))lastBusy=t;}
  const end=u.hpx.position;
  assert.ok(lastBusy>5,`real slide lasted ${lastBusy.toFixed(2)}s`);
  assert.ok(start.z-end.z>5,`fell ${(start.z-end.z).toFixed(2)}m`);
  assert.ok(u.hpx.ground,'rests on a floor');
});
