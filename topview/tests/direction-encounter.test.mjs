// DIR-2: who stands where when a chapter opens is laid over the finished land,
// and a fuller field never adds to what the chapter asks to be put down.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {encounterOf,readEncounter} from '../editable/cte/act2-kit/encounter.mjs';
import {projectJourney} from '../src/genesis/journey-field.mjs';
import {field,scale,at,flatGap,enemyTurn} from './enemy-field-fixture.mjs';
import {terrainSpace} from '../src/terrain.mjs';

const root=new URL('../editable/cte/',import.meta.url),json=url=>JSON.parse(fs.readFileSync(url));
const laid=fs.readdirSync(root).filter(name=>fs.existsSync(new URL(name+'/encounter.json',root)));

test('laying a chapter twice changes nothing, renaming a group leaves nothing behind',()=>{
  const packet=buildCtePacket(createMap({width:40,height:30,cellMeters:1}));
  const base={anchors:{start:[10,10]},placements:{'p-archer':'start'},actorSites:{old:{kind:'hound',level:5,role:'A1',site:{xy:[30,20],surfaceId:'ground',heightRange:[-1,1]}}},spawnSites:{},behaviors:{}};
  const plan={places:{'p-knight':'ahead'},anchors:{ahead:[16,12]},groups:{pack:{role:'A2',level:4,wait:12,foes:{hound:[[30,20],[24,20]]}}},spawns:{late:{from:2,role:'S1',level:4,foes:{human:[[20,8]]}}}};
  const lay=(m,p)=>{const r=encounterOf(m,p,{packet,log(){}});assert.deepEqual(r.problems,[]);return r.manifest;};
  const once=lay(base,plan);
  assert.deepEqual(lay(once,plan),once);
  assert.deepEqual(Object.keys(once.actorSites),['old','pack-hound-1','pack-hound-2']);assert.ok(once.spawnSites['late/2']);
  const [a,b]=[once.actorSites.old,once.actorSites['pack-hound-1']].map(r=>r.site.xy);
  assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>.6,'room is found beside whoever is there already');
  const next=lay(once,{groups:{band:{...plan.groups.pack,role:'A3'}}});
  assert.deepEqual(Object.keys(next.actorSites),['old','band-hound-1','band-hound-2']);
  assert.deepEqual([next.spawnSites,next.placements,Object.keys(next.anchors)],[{},{'p-archer':'start'},['start']]);
  assert.deepEqual(encounterOf(base,{groups:{far:{role:'A2',level:4,foes:{hound:[[90,90]]}}}},{packet,log(){}}).problems.length,1);
});
test('what was added is never part of a required clearing, and no stronger than its chapter',()=>{
  assert.ok(laid.length>=28);
  for(const name of laid){
    const [,act,no]=name.match(/^act(\d)-(\d+)$/),dir=new URL(name+'/',root),plan=readEncounter(dir),m=json(new URL('campaign.json',dir));
    const chapter=json(new URL(`../../shared/data/act${act}/${no}.json`,import.meta.url));
    const asked=new Set(chapter.steps.filter(s=>s.kind==='clear').flatMap(s=>[s.group??[]].flat()));
    for(const key of Object.keys(chapter.rules??[]))for(const g of [chapter.rules[key].when?.gone??[]].flat())asked.add(g);
    const own=Math.max(...Object.entries(m.actorSites).filter(([id,r])=>r.level&&!m.laid.includes(id)).map(([,r])=>r.level));
    for(const [id,g] of Object.entries(plan.groups)){
      assert.ok(!asked.has(g.role),`${name} ${id} ${g.role}`);assert.ok(g.level<=own,`${name} ${id}`);
    }
    // 12: whatever stands below the white mist is handed back to the first rock.
    for(const id of m.laid){const row=m.actorSites[id]??m.spawnSites[id];if(row&&chapter.mist)assert.ok(row.site.heightRange[0]>chapter.mist.below,`${name} ${id}`);}
    for(const id of m.laid)assert.ok(m.actorSites[id]||m.spawnSites[id]||m.anchors[id],`${name} ${id}`);
  }
});
test('whoever set out apart comes in beside the others when the chapter is entered by its other road',()=>{
  const q=field([],{heroes:[['archer',10,10],['knight',17,10]]}),m=scale;
  const anchors={start:{x:10,y:10,z:0,surfaceId:'ground'},high:{x:22,y:18,z:0,surfaceId:'ground'}},space=terrainSpace(q.map,q.e.combat3d);
  space.map={...space.map,anchors,campaignPlacement:{unitsPerMeter:m}};space.point=id=>({...anchors[id],x:anchors[id].x*m,y:anchors[id].y*m});
  const was=[globalThis.HonroAct2Journey,globalThis.HonroApp];
  globalThis.HonroAct2Journey={spec:()=>({entry:{high:'high'}}),prepareFresh(){},flag(){}};globalThis.HonroApp={profile:{honroAct2Ways:{[q.b.honroStage-1]:'high'}}};
  q.b.honroMarkers=[];
  try{projectJourney(q.b,space);}finally{[globalThis.HonroAct2Journey,globalThis.HonroApp]=was;}
  for(const u of q.party)assert.ok(Math.hypot(u.x/m-22,(u.y-u.h*.5)/m-18)<3.2,u.cls);
});

test('a blade that has no way up to the one it hunts turns to whoever else is in reach',()=>{
  // 23: the archer stands on the storehouse roof, the mage at the bridge below.
  const packet=JSON.parse(gunzipSync(fs.readFileSync(new URL('../data/cte-act3-03-world3d.json.gz',import.meta.url))));
  const q=field([['sealGuard',44.2,43.6]],{heroes:[['archer',30,44],['mage',25.8,45.4]],packet,stage:23}),[archer,mage]=q.party;
  for(const [u,x,y,z] of [[archer,30,44,7.1],[mage,25.8,45.4,5],[q.foe,44.2,43.6,4.3]])q.e.worldBodies.place(u,{x,y,z});
  q.b.tvCteCampaign=true;
  const gap=()=>flatGap(at(q,q.foe),at(q,mage)),before=gap();
  enemyTurn(q,1);
  assert.equal(q.foe.tvPrey,mage.id);
  assert.ok(gap()<before-.5,`still ${gap().toFixed(1)} m away`);
});
