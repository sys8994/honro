import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import '../../shared/runtime/time-of-day.js';
import {readWorldLook} from '../src/world3d-look.mjs';
import {celestialAt,resolveWeather} from '../src/world3d-weather.mjs';

globalThis.HONRO_TIMELINE=JSON.parse(readFileSync(new URL('../../shared/data/timeline.json',import.meta.url)));
const clock=globalThis.HonroTimeOfDay;
const state=(honroStage,round=1)=>({honroStage,round});
const reduced={reducedMotion:{matches:true}};

test('HLS uses the existing clock for entry, late rounds, and midnight',()=>{
  for(const [stage,begin,end] of [[1,1130,1155],[2,1160,1185],[3,1190,1240]]){
    const entry=clock.entry(state(stage));
    assert.equal(clock.targetMinutes(entry,1),begin);
    assert.equal(clock.targetMinutes(entry,entry.endRound),end);
    assert.equal(clock.targetMinutes(entry,99),end);
    const start=readWorldLook(clock,reduced,state(stage),null,true);
    const finish=readWorldLook(clock,reduced,state(stage,99),null,true);
    assert.equal(start.minutes,begin);
    assert.equal(finish.minutes,end);
    assert.notDeepEqual([start.left,start.right,start.mix],[finish.left,finish.right,finish.mix]);
  }
  const ember=state(10,12);
  assert.equal(clock.clockText(ember),'3일차 05:45');
  assert.equal(readWorldLook(clock,reduced,ember,null,true).left.backdrop.accent,0xad5c4c);
  const scene={reducedMotion:{matches:false}};
  const battle={...state(2,8),session:'resumed'};
  assert.equal(readWorldLook(clock,scene,battle,null,true).minutes,1185);
  battle.round=1;battle.session='retry';
  assert.equal(readWorldLook(clock,scene,battle,null,true).minutes,1160);
});

test('twilight, moonrise, phase, set and cave obey the stage sky',()=>{
  const one=clock.entry(state(1)), two=clock.entry(state(2));
  assert.equal(celestialAt(1155,clock.moon(one,1155)).moonDisk,0);
  assert.equal(celestialAt(1155,clock.moon(one,1155)).sunDisk,0);
  assert.equal(celestialAt(1170,clock.moon(two,1170)).moonDisk,0);
  const late=celestialAt(1185,clock.moon(two,1185));
  assert.ok(late.moonDisk>.5&&late.lunar[1]>0);
  assert.equal(late.phase,.72);
  assert.ok(celestialAt(1200,clock.moon(two,1200)).moonKey>.99);
  assert.equal(clock.moon(two,1440+450),null);
  assert.ok(clock.moon(two,1440).progress>.35);
  assert.equal(celestialAt(1110,null).sunDisk,0);
  assert.ok(celestialAt(990,null).sunDisk>.9);
  const cave=readWorldLook(clock,reduced,state(14),'noon',true);
  assert.equal(cave.indoors,true);
  assert.equal(cave.minutes,null);
  assert.equal(clock.clockText(state(14)),null);
});

test('official weather is deterministic and visual overrides keep cave rain out',()=>{
  const stage=state(1);
  const authored=clock.weather(stage);
  assert.deepEqual(authored,{id:'fog',strength:.32});
  assert.equal(clock.weather({...stage,round:8}),authored);
  for(const battle of [state(11),state(14),{...stage,honroCustom:true}]){
    assert.deepEqual(clock.weather(battle),{id:'clear',strength:1});
  }
  const clear=resolveWeather(null,null,false);
  const cloud=resolveWeather(clock.weather(state(3)),null,false);
  const fog=resolveWeather(authored,null,false);
  const rain=resolveWeather(authored,'rain',false);
  assert.ok(cloud.cloud<clear.cloud&&cloud.key<clear.key);
  assert.ok(fog.range<clear.range&&fog.mist>cloud.mist);
  assert.equal(rain.particle,'rain');
  assert.equal(resolveWeather(authored,'rain',true).particle,null);
  assert.equal(resolveWeather(null,'soul-drift',true).particle,'soul-drift');
  assert.equal(resolveWeather(authored,'rain',false,0).particle,null);
});
