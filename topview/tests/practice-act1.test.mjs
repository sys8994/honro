import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {compileFile,practicePacket,practiceSource} from '../tools/cte-map-cli.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

const packet=await compileFile(practiceSource);
const units=packet.placements.filter(p=>p.kind==='unit');

test('the shipped 허공터 packet is the compiled practice ridge',async()=>{
  const shipped=JSON.parse(gunzipSync(await readFile(practicePacket)));
  assert.equal(shipped.elevationRevision,packet.elevationRevision);
  assert.equal(packet.cte.mapId,'practice-act1');
});

test('each practice slot holds the monster kind the runtime creates there',async()=>{
  // shared/runtime/world.js owns the station list; the map repeats one kind per slot.
  const source=await readFile(new URL('../../shared/runtime/world.js',import.meta.url),'utf8');
  const block=source.slice(source.indexOf('const stations=['),source.indexOf('let index=0;'));
  const stations=[...block.matchAll(/\{id:'(\w+)',targets:\[(.*?)\]\}/g)].map(([,id,rows])=>
    [id,[...rows.matchAll(/\['(\w+)'/g)].map(m=>m[1])]);
  assert.equal(stations.length,8);
  const authored=units.filter(u=>u.practiceStation);
  assert.equal(authored.length,stations.reduce((n,[,kinds])=>n+kinds.length,0));
  for(const [id,kinds] of stations)kinds.forEach((kind,slot)=>{
    const row=authored.find(u=>u.practiceStation===id&&u.slot===slot);
    assert.ok(row,id+' '+slot);
    assert.equal(row.asset,kind,row.id);
    assert.equal(!!row.airborne,['crow','bat','lantern'].includes(kind),row.id);
  });
});

test('every ground monster can be walked to from the practice start',()=>{
  const collision=buildWorldCollision(packet),nav=createCteMovement(packet,collision);
  const start=units.find(u=>u.id==='p-archer'),from=nav.surfaceAt(start.x,start.y);
  for(const u of units.filter(u=>u.practiceStation&&!u.airborne)){
    const route=nav.route(from,nav.surfaceAt(u.x,u.y),.2);
    assert.ok(route.points.length&&!route.limited&&!route.partial,u.id+' unreachable');
  }
});

test('the hanging tarn feeds the stream and the stream pours off the rim',()=>{
  const outlets=packet.hydrology.outlets.map(o=>[o.from,o.to]);
  assert.deepEqual(outlets.sort(),[['hanging-tarn','ridge-stream'],['ridge-stream',null]]);
  assert.equal(packet.falls.length,2);
});

test('every engaged practice group acts, under its own early-evening clock',async()=>{
  // The old two-actor ration let the ranged crows take both turns every round,
  // so a hound in front of the hero never attacked (2026-12-15 user report).
  const world=await readFile(new URL('../../shared/runtime/world.js',import.meta.url),'utf8');
  assert.match(world,/practiceCombat:true,practiceWind:7,enemyLimit:12,/);
  const {stages}=JSON.parse(await readFile(new URL('../../shared/data/timeline.json',import.meta.url),'utf8'));
  assert.equal(stages.practice.profile,'default');
  assert.ok(stages.practice.start>='15:30'&&stages.practice.start<'18:00','practice is evening, not stage 1 night');
  assert.ok(!stages.practice.weather,'practice is clear');
});
