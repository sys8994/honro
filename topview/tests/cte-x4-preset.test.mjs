import test from 'node:test';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {editTerrainBodies} from '../editor/terrain-body-edit.mjs';
import {generateMapDraft} from '../editor/map-draft.mjs';
import {generateTerrainPresetPlan} from '../editor/terrain-preset.mjs';
import {makeNewMap} from '../editor/map-size-dialog.mjs';
import {meshTerrainBody,faceKey,previewTerrainSculpt,applyTerrainSculpt,terrainBodyCenter} from '../src/cte/terrain-sculpt.mjs';
import {buildCtePacket,serializeCteMap,loadCteMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
const make=(mapType,preset,seed=1701)=>({kind:'terrain-preset',version:1,mapType,preset,seed,mapId:'new-map',title:'새 지도',tileset:'yeonmok',grid:{width:100,height:100,cellMeters:1,origin:[0,0]},playBounds:[0,0,100,100],initialHeight:0,heightMeters:40,density:.6,variation:.75});
const key=p=>p.map(v=>Math.round(v*1e8)).join(',');
function meshCheck(faces){
  const edges=new Map(),unique=new Set();
  for(const f of faces){
    const fk=faceKey(f);assert.ok(!unique.has(fk),'duplicate triangle');unique.add(fk);
    for(let i=0;i<3;i++){
      const a=key(f[i]),b=key(f[(i+1)%3]);assert.notEqual(a,b);
      const k=[a,b].sort().join('|'),[n,w]=edges.get(k)??[0,0];edges.set(k,[n+1,w+(a<b?1:-1)]);
    }
  }
  for(const [n,w] of edges.values())assert.ok(n===2&&w===0,'seam/winding error');
}
for(const [type,preset] of [['cave','great-cavern'],['cave','pillar-cavern'],['floating','central-island'],['floating','archipelago'],['floating','empty']]){
  test('terrain-only '+preset,()=>{
    const p=make(type,preset),start=performance.now(),heap=process.memoryUsage().heapUsed;
    const source=generateTerrainPresetPlan(p);
    assert.deepEqual(source,generateTerrainPresetPlan(p));
    assert.ok(source.terrain.voidMask.every(Boolean));
    assert.equal(source.entities.length+source.locations.length+source.structures.length,0);
    const packet=buildCtePacket(source),ms=performance.now()-start;
    for(const b of source.terrainBodies)meshCheck(meshTerrainBody(b));
    assert.equal(packet.collision.surfaces.filter(s=>s.kind==='ground').length,0);
    const emitted=packet.collision.surfaces.filter(s=>s.kind==='terrainBody').flatMap(s=>{
      const faces=[];for(let i=0;i<s.points.length;i+=9)faces.push([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]);return faces.map(faceKey);
    });
    const render=packet.surfaces.bodyRock??[],renderKeys=[];
    for(let i=0;i<render.length;i+=9)renderKeys.push(faceKey([0,3,6].map(j=>[render[i+j],render[i+j+2],render[i+j+1]])));
    assert.deepEqual(renderKeys.sort(),emitted.sort());
    const collision=buildWorldCollision(packet);
    if(preset==='great-cavern'){
      const [x,y,z]=source.terrainBodies[0].base.center;
      assert.equal(collision.solidAt({x,y,z}),false);
      assert.equal(collision.solidAt({x,y,z:z+source.terrainBodies[0].base.half[2]*.86}),true);
    }
    if(preset==='pillar-cavern'){
      const b=source.terrainBodies[0].base;
      const f=b.features.find(f=>f.kind==='column'),t=(0-f.bottom)/(f.top-f.bottom);
      const p={x:b.center[0]+b.half[0]*(f.x+.035*Math.sin(t*3+f.phase)),y:b.center[1]+b.half[1]*(f.y+.028*Math.cos(t*4+f.phase)),z:b.center[2]};
      assert.equal(collision.solidAt(p),true,'pillar is actual solid geometry');
    }
    if(type==='floating')assert.equal(collision.solidAt({x:50,y:50,z:-20}),false);
    assert.deepEqual(loadCteMap(serializeCteMap(source)),source);
    if(preset==='archipelago')assert.ok(source.terrainBodies.length>8);
    if(source.terrainBodies.length)assert.notDeepEqual(generateTerrainPresetPlan({...p,seed:p.seed+1}).terrainBodies,source.terrainBodies);
    console.log(JSON.stringify({preset,compileMs:ms,bodyCount:source.terrainBodies.length,triangles:emitted.length,heapDelta:process.memoryUsage().heapUsed-heap,packetBytes:Buffer.byteLength(JSON.stringify(packet))}));
  });
}
test('dialog and plan use identical recipe',()=>{
  const data=new FormData();for(const [k,v] of Object.entries({mapType:'cave',volumePreset:'great-cavern',volumeSeed:1701,volumeHeight:40,volumeDensity:60,volumeVariation:75,width:100,height:100,cell:1,playInset:0,initialHeight:0,tileset:'yeonmok',title:'새 지도',startTerrain:'flat'}))data.set(k,String(v));
  assert.deepEqual(makeNewMap(data),generateTerrainPresetPlan(make('cave','great-cavern')));
});

test('body transform, duplicate, paste, delete, bounds and rotate preserve recipe and valid XYZ',()=>{
  const plan=make('floating','central-island'),source=generateTerrainPresetPlan(plan);
  const id=source.terrainBodies[0].id;
  const first=editTerrainBodies(source,{action:'transform',id,offset:[0,0,10],yawDeg:35,scale:.5});
  assert.deepEqual(first.terrainBodies[0].base,source.terrainBodies[0].base);
  assert.deepEqual(first.authoring.terrainPreset,plan);
  const second=editTerrainBodies(first,{action:'duplicate',id,offset:[0,0,50]});
  assert.equal(second.terrainBodies.length,2);
  assert.throws(()=>editTerrainBodies(first,{action:'duplicate',id}),/overlapping/);
  const pasted=editTerrainBodies(second,{action:'paste',body:first.terrainBodies[0],offset:[0,0,-50]});
  assert.equal(pasted.terrainBodies.length,3);
  const grown=editTerrainBodies(pasted,{action:'bounds',width:120,height:110});
  assert.ok(grown.terrain.voidMask.every(Boolean));
  assert.deepEqual(grown.terrainBodies,pasted.terrainBodies);
  assert.throws(()=>editTerrainBodies(grown,{action:'bounds',width:20,height:20}),/경계/);
  const rotated=editTerrainBodies(grown,{action:'rotate-map'});
  assert.deepEqual([rotated.grid.width,rotated.grid.height],[110,120]);
  for(const b of rotated.terrainBodies)meshCheck(meshTerrainBody(b));
  const erased=rotated.terrainBodies.reduce((m,b)=>editTerrainBodies(m,{action:'delete',id:b.id}),rotated);
  assert.equal(buildCtePacket(erased).collision.surfaces.length,0);
  assert.deepEqual(loadCteMap(serializeCteMap(rotated)),rotated);
  assert.deepEqual(generateMapDraft(plan).map,source);
});

test('sculpt uses the transformed actual body; preview commit save reload and geometry remain consistent',()=>{
  const initial=generateTerrainPresetPlan(make('floating','central-island'));
  const source=editTerrainBodies(initial,{action:'transform',id:initial.terrainBodies[0].id,offset:[0,0,8],yawDeg:35,scale:1});
  const body=source.terrainBodies[0],faces=meshTerrainBody(body);
  // Find the actual highest mesh vertex; do not assume nominal primitive surface.
  const v=faces.flat().reduce((best,q)=>q[2]>best[2]?q:best);
  const op={tool:'push',shape:'circle',center:v,direction:[0,0,-1],normal:[0,0,1],radius:7,depth:3,softness:.25,randomness:0,seed:9,variationMeters:2,allowThrough:true};
  const start=performance.now(),preview=previewTerrainSculpt(body,op,faces),previewMs=performance.now()-start;
  assert.ok(preview.removed.length>0&&preview.added.length>0&&!preview.blocked);
  const commitStart=performance.now(),candidate=applyTerrainSculpt(body,op);
  assert.deepEqual(candidate,preview.candidate);
  const edited={...source,terrainBodies:[candidate]};
  const packet=buildCtePacket(edited),commitMs=performance.now()-commitStart;
  meshCheck(preview.after);
  const loadStart=performance.now(),reload=loadCteMap(serializeCteMap(edited)),reloaded=buildCtePacket(reload),loadMs=performance.now()-loadStart;
  assert.deepEqual(reloaded,packet);
  console.log(JSON.stringify({brushPreviewMs:previewMs,brushCommitCompileMs:commitMs,loadCompileMs:loadMs,triangles:preview.after.length}));
});

test('large cavern and general presets use the same evaluator and retain old general behavior',()=>{
  const plan={...make('cave','great-cavern'),grid:{width:192,height:144,cellMeters:1,origin:[0,0]},playBounds:[0,0,192,144],heightMeters:80};
  const start=performance.now(),map=generateTerrainPresetPlan(plan),packet=buildCtePacket(map);
  meshCheck(meshTerrainBody(map.terrainBodies[0]));
  console.log(JSON.stringify({largeCavernMeters:[192,144,80],compileMs:performance.now()-start,triangles:packet.collision.surfaces.reduce((n,s)=>n+s.points.length/9,0),packetBytes:Buffer.byteLength(JSON.stringify(packet))}));
  for(const preset of ['flat','random','rolling']){
    const p=make('general',preset),data=new FormData();
    for(const [k,v] of Object.entries({mapType:'general',startTerrain:preset==='rolling'?'preset':preset,preset:'rolling',width:100,height:100,cell:1,playInset:0,initialHeight:0,tileset:'yeonmok',title:'새 지도'}))data.set(k,String(v));
    assert.deepEqual(makeNewMap(data,p.seed),generateTerrainPresetPlan(p));
  }
});
