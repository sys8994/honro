import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editTerrainBodies} from '../editor/terrain-body-edit.mjs';
import {cteTerrainFinish} from '../src/cte/terrain-finish.mjs';
import {GROUND_MATERIALS,buildCtePacket,cteVolumeRegions,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {faceKey} from '../src/cte/terrain-sculpt.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {generateMapDraft} from '../editor/map-draft.mjs';
import {applyMapDraftEdit} from '../editor/map-draft-edit.mjs';
import {addTerrainKits,regenerateTerrainKits,TERRAIN_KITS} from '../editor/terrain-kit.mjs';
import {composeTerrain} from '../editor/landform-compose.mjs';

const grid={width:42,height:42,cellMeters:1,origin:[0,0]};
const kit=use=>({id:'test',use,at:[21,21]});
const recipe=use=>({seed:17,allowThrough:true,kits:[kit(use)]});
const serialize=serializeCteMap;
const reopen=map=>loadCteMap(serialize(map));
const plan={mapId:'ridge',grid,seed:17,terrain:{preset:'rolling',range:0},worldcraft:{
  version:1,allowThrough:true,kits:[kit('stone-arch')]
}};

function compareGeometry(packet){
  const render=packet.surfaces.bodyRock,faces=[],physics=[];
  for(let i=0;i<render.length;i+=9)
    faces.push(faceKey([0,3,6].map(j=>[render[i+j],render[i+j+2],render[i+j+1]])));
  for(const {kind,points} of packet.collision.surfaces)if(kind==='terrainBody'){
    for(let i=0;i<points.length;i+=9)
      physics.push(faceKey([0,3,6].map(j=>points.slice(i+j,i+j+3))));
  }
  assert.ok(faces.length);
  assert.deepEqual(faces.sort(),physics.sort());
}

test('eight kit silhouettes compile into CTE rock, including openings below a roof',()=>{
  const source=createMap(grid);
  for(const use of Object.keys(TERRAIN_KITS)){
    const {map,ports}=addTerrainKits(source,recipe(use));
    assert.equal(serialize(map),serialize(addTerrainKits(source,recipe(use)).map));
    assert.ok(ports.length&&ports.every(p=>p.xyz.every(Number.isFinite)));
    const packet=buildCtePacket(reopen(map));
    compareGeometry(packet);
    const collision=buildWorldCollision(packet);
    const solid=(dx,dy,z)=>collision.solidAt({x:21+dx,y:21+dy,z});
    const spans=(x,y)=>collision.supportSpans(21+x,21+y).map(s=>s.z);
    if(use==='spire')assert.ok(solid(0,0,14));
    if(use==='wall')assert.ok(solid(0,0,7));
    if(use==='stone-arch')assert.ok(!solid(0,0,4)&&solid(0,0,8)&&solid(-5,0,3));
    if(use==='shelf')assert.ok(!solid(0,3,3)&&solid(0,3,7));
    if(use==='passage')assert.ok(!solid(0,0,2)&&solid(0,0,5)&&solid(4,0,2));
    if(use==='chamber'){
      // A shared roof vertex can straddle a rounded crossing key.
      for(const dx of [0,-1e-8,1e-8]){
        assert.equal(solid(4+dx,0,2),false);
        assert.ok(spans(4+dx,0).some(z=>z<2));
      }
      assert.ok(solid(-1.5,0,7));
    }
    if(use==='skylight')assert.ok(!solid(-1.5,0,7)&&solid(2,0,6));
    if(use==='ravine')assert.ok(spans(0,0)[0]<-3&&solid(0,3,4));
  }
  assert.deepEqual(source,createMap(grid));
});

test('one joined group, XYZ ports, command guard and terrain-preset roundtrip',()=>{
  const {map,packet,receipt}=applyMapDraftEdit(createMap(grid),{operation:'kit',seed:5,allowThrough:true,
    kits:[{...kit('wall'),yawDeg:90,group:'bank'}, {id:'horn',use:'spire',at:[22,18,0],group:'bank'}]});
  assert.ok(receipt.ok);
  assert.equal(cteVolumeRegions(map).length,1);
  assert.equal(packet.cte.volumeRegion.id,'bank');
  assert.ok(receipt.edit.ports[0].direction[0]<-.99);
  assert.throws(()=>addTerrainKits(map,{...recipe('wall'),allowThrough:false}),/allowThrough/);
  assert.throws(()=>addTerrainKits(map,recipe('wall'),()=>true),/보호/);
  assert.throws(()=>addTerrainKits(map,{...recipe('wall'),kits:[{...kit('wall'),at:[1,1]}]}),/격자/);
  assert.throws(()=>applyMapDraftEdit(map,{operation:'kit',...recipe('wall')}),/overlap/);
  const preset={kind:'terrain-preset',version:1,grid,mapType:'kit',preset:'shelf',seed:5,allowThrough:true};
  assert.deepEqual(reopen(generateMapDraft(preset).map).authoring.terrainPreset,preset);
});

test('Worldcraft skips automatic earthworks, legacy and explicit grades remain available',()=>{
  const source=createMap(grid),base=source.terrain.heights;
  const spec={seed:17,worldcraft:true,unify:{thermal:0,drainage:false},
    modules:[{id:'rim',use:'cliff-rim',points:[[4,20],[40,20]],rise:-8,side:'right'}]};
  const rows={pads:[{id:'bench',center:[18,19],radius:4,z:2}],routes:[{id:'trace',points:[[8,2],[22,34]]}],
    clearances:[{id:'test',start:[5,19],end:[30,19]}]};
  const compose=composition=>composeTerrain({grid,base,composition,playBounds:source.playBounds});
  const original=compose(spec),preserved=compose({...spec,...rows});
  assert.ok(Math.min(...original.heights)<-4);
  assert.deepEqual(original.heights,preserved.heights);
  assert.equal(preserved.report.routes.length,0);
  const graded=compose({...spec,pads:[{...rows.pads[0],grade:true}]});
  assert.equal(graded.heights[19*43+18],2);
  assert.equal(compose({...spec,...rows,worldcraft:false}).report.routes.length,1);
});

test('open rims really remove ground, and X3 rejects a mixed wet or protected footprint',()=>{
  const worldcraft={version:1,voids:[{id:'hollow',shape:{circle:{center:[6,7],radius:3}}}]};
  const {packet}=generateMapDraft({...plan,worldcraft});
  const collision=buildWorldCollision(packet);
  assert.deepEqual(collision.supportSpans(6,7),[]);
  assert.equal(collision.supportSpans(15,7).length,1);
  const water=[{id:'pond',points:[[17,20],[24,21]],level:-.5,width:3}];
  assert.throws(()=>generateMapDraft({...plan,worldcraft:{...plan.worldcraft,water}}),/protected/);
  assert.throws(()=>generateMapDraft({...plan,worldcraft:{...plan.worldcraft,
    keep:[{shape:{circle:{center:[21,21],radius:2}}}]}}),/보호/);
  assert.throws(()=>generateMapDraft({...plan,worldcraft:{...plan.worldcraft,unknown:true}}),/지원하지/);
  const saved=generateMapDraft({...plan,worldcraft:{version:1,keep:[{shape:{rect:[19,19,22,22]}}]}}).map;
  assert.throws(()=>applyMapDraftEdit(saved,{operation:'kit',...recipe('shelf')}),/보호/);
});

test('regeneration checks selection and generated prefix, preserves brush tail and user changes',()=>{
  const {map,receipt}=generateMapDraft(plan);
  assert.ok(receipt.ok);
  const source=reopen(map),spec=structuredClone(plan);
  spec.worldcraft.kits[0].height=9;
  const regen=(base,raw,selection={x:0,y:0,width:42,height:42})=>
    generateMapDraft(raw,{}, {base,selection,layers:['terrain']}).map;
  assert.throws(()=>regen(source,spec,{x:10,y:10,width:4,height:4}),/전체 영역/);
  const changed=regen(source,spec);
  assert.notDeepEqual(changed.terrain.volumeSculpt.ops,source.terrain.volumeSculpt.ops);
  const edit={operation:'sculpt',id:'test',at:[21,21,10],tool:'push',direction:[0,0,-1],radius:1.1,depth:1.7};
  assert.throws(()=>applyMapDraftEdit(source,edit),/through/);
  const edited=reopen(applyMapDraftEdit(source,{...edit,allowThrough:true}).map);
  assert.equal(edited.terrain.volumeSculpt.ops.length,source.terrain.volumeSculpt.ops.length+1);
  edited.terrain.heights[1]=2;
  edited.terrain.materials[0]='dirt';
  edited.terrain.volumeSculpt.visualMaterial='rock-wet';
  const before=serialize(edited),surface=structuredClone(plan);
  surface.worldcraft.kits[0].weathering=.66;
  const next=reopen(regen(edited,surface));
  assert.equal(next.terrain.volumeSculpt.surfaceProfile.weathering,.66);
  assert.equal(next.terrain.volumeSculpt.visualMaterial,'rock-wet');
  assert.deepEqual(next.terrain.volumeSculpt.ops,edited.terrain.volumeSculpt.ops);
  assert.equal(next.terrain.heights[1],2);
  assert.equal(next.terrain.materials[0],'dirt');
  assert.throws(()=>regen(edited,spec),/수동 획/);
  assert.equal(serialize(edited),before);
  edited.terrain.volumeSculpt.ops[0].depth+=.1;
  assert.throws(()=>regen(edited,surface),/원형/);
});

test('Pine Gate preserves authored geography and reproduces current slope-based scatter without stage bindings',async()=>{
  const read=path=>readFile(new URL('../editable/'+path,import.meta.url),'utf8');
  const text=await read('worldcraft/pine-gate.hmap.json');
  const draft=async()=>generateMapDraft(JSON.parse(await read('worldcraft/pine-gate.mapplan.json')),
    JSON.parse(await read('terrain/doodads.json')));
  const {map,receipt,packet}=await draft();
  assert.ok(receipt.ok);
  // Compare authored inputs to the frozen HMAP. Its catalog and the
  // normals used to scatter generated vegetation predate the free mesh.
  const authored=value=>{
    const result=structuredClone(value);
    result.entities=result.entities.filter(row=>!row.generatedBy);
    delete result.authoring.draft.catalogHash;
    delete result.authoring.draft.generated;
    return serialize(result);
  };
  assert.equal(authored(map),authored(JSON.parse(text)));
  // The whole output again, every generated plant and receipt ID. A frozen hash
  // broke with each better plant and said nothing of what had changed.
  assert.equal(serialize((await draft()).map),serialize(map));
  const grown=map.entities.filter(row=>row.generatedBy),frozen=JSON.parse(text).entities.filter(row=>row.generatedBy);
  assert.ok(grown.length>.5*frozen.length&&grown.length<2*frozen.length,`${grown.length} grown, ${frozen.length} before`);
  assert.equal(receipt.compose.pads.length+receipt.compose.routes.length,0);
  assert.equal(packet.cte.volumeRegions.length,4);
  assert.deepEqual(receipt.regions.map(r=>r.samples),packet.cte.volumeRegions.map(r=>r.samples));
  const collision=buildWorldCollision(packet);
  assert.equal(collision.supportSpans(39,36).length,2);
  assert.ok(!collision.solidAt({x:39,y:36,z:9})&&collision.solidAt({x:39,y:36,z:13}));
  assert.equal(collision.supportSpans(62,48.8).length,2);
  assert.equal(collision.supportSpans(58.5,47.55).length,1);
  assert.ok(map.water.some(w=>w.id==='pool'));
  assert.ok(map.entities.some(e=>e.asset==='jangseung-worn'));
  assert.equal(map.entities.filter(e=>e.kind==='unit').length,0);
});

test('two native drops keep their receivers beside dry sculpting, and the timber deck spans a real gap',async()=>{
  const read=async path=>JSON.parse(await readFile(new URL('../editable/worldcraft/'+path+'.json',import.meta.url),'utf8'));
  const source=await read('twin-falls.mapplan');
  const water=generateMapDraft(source);
  assert.ok(water.receipt.ok);
  const falls=applyMapDraftEdit(water.map,await read('twin-falls.kit'));
  assert.ok(falls.receipt.ok);
  assert.deepEqual(falls.receipt.water.outlets.map(o=>[o.to,o.drop,o.freefall]),[['pot',9,true],['tail',9,true]]);
  assert.equal(buildCtePacket(reopen(falls.map)).falls.length,2);
  assert.equal(cteVolumeRegions(falls.map)[0].id,'hollow');
  assert.throws(()=>generateMapDraft(source,{}, {base:falls.map,selection:{x:0,y:0,width:40,height:40}}),/높이장 Plan/);
  const walk=generateMapDraft(await read('timber-ledge.mapplan'));
  assert.ok(walk.receipt.ok);
  const collision=buildWorldCollision(buildCtePacket(reopen(walk.map)));
  const spans=collision.supportSpans(24,20);
  assert.ok(spans.some(p=>p.id==='boards')&&spans.some(p=>p.z<1));
});

test('mixed draft carries a sculpt, embedded peak and exterior outcrop through edit and reopen',()=>{
  const kits=[{id:'cavern',use:'skylight',at:[17,21]},
    {id:'peak',mode:'embed',use:'spire',at:[42,24],width:9,depth:8,height:24,yawDeg:30},
    {id:'far',mode:'scenic',use:'wall',at:[78,23,-12],width:14,depth:8,height:22,step:2.5}];
  const raw={...plan,grid:{...grid,width:60,height:52},worldcraft:{...plan.worldcraft,kits}};
  const {map,packet}=generateMapDraft(raw);
  const next=reopen(editTerrainBodies(reopen(map),{action:'transform',id:'peak',offset:[1,0,0],yawDeg:10}));
  assert.deepEqual(next.terrain.volumeSculpt,map.terrain.volumeSculpt);
  assert.deepEqual(next.terrainBodies[1],map.terrainBodies[1]);
  assert.equal(next.terrainBodies[0].transform.yawDeg,40);
  assert.throws(()=>generateMapDraft({...raw,worldcraft:{...raw.worldcraft,keep:[{shape:{rect:[41,23,43,25]}}]}}),/보호/);
  const revised=structuredClone(next.authoring.draft.plan);
  revised.worldcraft.kits[1].height++;
  assert.throws(()=>regenerateTerrainKits(next,revised,{...raw.grid,x:0,y:0}),/자동 교체/);
  const finish=cteTerrainFinish(packet);
  assert.ok(packet.surfaceEffects.bodyGround.length&&finish.bodyRock.positions.length);
  assert.ok(finish.bodyRock.positions.length<packet.surfaces.bodyRock.length);
  assert.equal(finish.ground.indices.length/3+finish.steep.indices.length/3+finish.bodyRock.positions.length/9,
    [...GROUND_MATERIALS,'bodyRock'].reduce((sum,key)=>sum+(packet.surfaces[key]?.length??0),0)/9);
});
