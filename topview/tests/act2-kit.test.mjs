import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {chapter} from '../editable/cte/act2-kit/kit.mjs';
import {atTime} from '../editable/cte/act2-kit/check.mjs';
import {meshTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {validatePlacementOverlap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';

const folder=fs.mkdtempSync(path.join(os.tmpdir(),'act2-kit-')),out=path.join(folder,'hall.hmap.json');
test.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
process.argv.push('--no-preview');
fs.writeFileSync(path.join(folder,'hall.campaign.json'),JSON.stringify({keepsake:{kept:true},anchors:{gone:[1,1]},rest:{type:'preparation'}}));

const notes=[];
function hall(){
  const k=chapter({stage:14,title:'작은 굴',size:[64,62],cell:1,play:[8,10,56,44],cave:true,mapId:'act2-90-g2',out,campaign:{waveSites:{late:[]}}});
  k.mass([[2,2,3],[62,2,3],[2,60,0],[62,60,0],[32,30,0]]).shelf('low',[34,22,0],3.6);
  k.cave('hall',{shape:[[32,28,16,1.3]],wall:18,roof:{spring:10,crown:20,cell:2,teeth:3,columns:[[20,20,1.3]],skylights:[{at:[36,34],r:4}]}});
  k.shelf('floor',[24,34,0],5).shelf('high',[46,20,5],4);
  k.trail('climb',[[24,34,0],[38,38,0],[48,32,1.6],[47,24,5]]);
  k.chasm('deep',{shape:[[14,26,5]],fall:30,run:3,rough:.4});
  k.gallery('eyrie',{shape:[{line:[[45,20,2.4],[38,20,2],[31,22,2.2]]}],z:5,thick:.8,cell:.8});
  k.twin('gate',['cave-stone-gate-closed','cave-stone-gate-open'],[28,38.5],{flag:'gate-open'});
  k.prop('jar','cave-jar',[20,36]).crag('tooth',[52,38],[2,1.6,2.6],{kind:'spire'}).cavern({limit:12}).hang({on:'hall-roof',count:3});
  k.anchors({start:[24,34],exit:[46,21],under:[34,22,0],above:[33,21.5,5]}).trigger('exit',3);
  k.actor('foe-1',[37,37],{kind:'hound',role:'first',level:11});
  k.rest([32,54,0],{heading:[24,34]});
  k.walk('start','under').walk('start','exit','above');
  return k.build({log:(...a)=>notes.push(a.join(' '))});
}
const built=await hall(),{map,packet,manifest,report}=built;

test('a short script gives a hall whose places all stand and join on foot',()=>{
  assert.deepEqual(report.problems,[],notes.join('\n'));
  assert.equal(report.lines.length,3);
  assert.equal(manifest.anchors.above.surfaceId,'eyrie');
  assert.equal(manifest.anchors.under.surfaceId,'ground');
  assert.ok(manifest.anchors.skylight,'the light finds the hole of the roof');
  assert.ok(packet.cte.overheadBodyIds.includes('hall-roof'));
  assert.ok(map.terrain.voidMask.some(Boolean),'the deep is open air');
  for(const e of map.entities)assert.ok(e.surfaceId,e.id);
});

test('roofs, galleries and columns are closed bodies',()=>{
  for(const body of map.terrainBodies.filter(b=>b.base.shape==='shell')){
    const edges=new Map(),key=p=>p.join();
    for(const f of meshTerrainBody(body))for(let i=0;i<3;i++){
      const a=key(f[i]),b=key(f[(i+1)%3]);if(a===b)continue;
      const forward=a<b,k=forward?a+'|'+b:b+'|'+a;edges.set(k,(edges.get(k)??0)+(forward?1:-1));
    }
    assert.equal([...edges.values()].filter(Boolean).length,0,body.id);
  }
});

// The raised door hangs over the way: its widest line once read as a wall.
test('a gate stands closed or open at one place, never both',()=>{
  const rows=packet.placements.filter(p=>p.state);
  assert.deepEqual(rows.map(p=>p.state.is),[false,true]);
  assert.doesNotThrow(()=>validatePlacementOverlap(rows[0],rows));
  assert.throws(()=>validatePlacementOverlap(rows[0],[{...rows[1],state:{flag:'other',is:true}}]));
  assert.throws(()=>validatePlacementOverlap(rows[0],[{...rows[1],state:undefined}]));
  const passes=flags=>{const p=atTime(packet,flags),m=createCteMovement(p,buildWorldCollision(p,0,{prepareSweeps:false}));
    return m.walk(m.surfaceAt(28,40),m.surfaceAt(28,37),.19,{bodyHeight:1.75,bodyRadius:.19}).distance>2.99;};
  assert.equal(passes({}),false);assert.equal(passes({'gate-open':true}),true);
});

test('campaign.json keeps what others wrote, and the camp lies level under its roof',()=>{
  assert.deepEqual(manifest.keepsake,{kept:true});assert.equal(manifest.rest.type,'preparation');
  assert.equal(manifest.anchors.gone,undefined);assert.deepEqual(manifest.waveSites,{late:[]});
  assert.equal(manifest.rest.locationId,'rest-act2-04');assert.equal(manifest.rest.z,0);
  assert.equal(manifest.actorSites['foe-1'].level,11);
});

test('the same script gives the same map',async()=>{
  const before=fs.readFileSync(out,'utf8');await hall();
  assert.equal(fs.readFileSync(out,'utf8'),before);
});
