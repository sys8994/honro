import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {fitMapSize} from '../editor/map-size.mjs';
import {createTerrainStamp,previewTerrainStamp,readStampLibrary,writeStampLibrary} from '../editor/stamp-surface.mjs';
import {copyTerrain,createMap,pasteTerrain,resizeMap,transformMap,transformTerrainSelection} from '../editor/terrain-edit.mjs';
import {nextVegetationSeed,updateVegetationRows,vegetationCandidate} from '../editor/vegetation-tools.mjs';
import {buildCtePacket,cliffAttachmentAt,cteRevisionPayload,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {mountLocal,mountWorld} from '../src/cte/mount.mjs';

const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url)));
const fixed={scale:1,rotation:0};

function vegetatedWall() {
  const map=createMap({width:10,height:10,cellMeters:1});
  for(let y=0;y<=10;y++)for(let x=5;x<=10;x++)map.terrain.heights[y*11+x]=5;
  for(let y=0;y<10;y++)map.terrain.cliffEdges.push({axis:'y',x:5,y});
  for(let y=0;y<=10;y++)map.terrain.splitVertices.push({x:5,y,cellX:4,cellY:Math.min(9,y),z:0});
  const hit={id:'cliff:y:5:4',x:5,y:4.5,z:2};
  const tree={...hit,...vegetationCandidate('pine_a',584,undefined,fixed),id:'pine',kind:'doodad',asset:'pine_a',
    surfaceId:map.terrain.surfaceId,attachment:cliffAttachmentAt(map,hit)};
  map.entities.push(tree);
  return {map,tree};
}

test('a persistent next seed resolves whole brush candidates and honor per-asset limits',()=>{
  const settings={scaleMin:1.12,scaleMax:1.12,yaw:false,tint:false,strength:.22,limits:{bend:{min:.4,max:.4}}};
  const candidate=vegetationCandidate('pine_a',39,settings,fixed);
  assert.deepEqual(candidate,vegetationCandidate('pine_a',39,settings,fixed));
  assert.deepEqual([candidate.scale,candidate.rotation,candidate.variation.parameters.bend,candidate.variation.parameters.tint],[1.12,0,.4,0]);
  assert.notEqual(vegetationCandidate('pine_a',nextVegetationSeed(39),settings,fixed).variation.parameters.crown,candidate.variation.parameters.crown);
  assert.deepEqual(vegetationCandidate('pine_a',39,{auto:false},fixed),{...fixed,slopeAdapt:true});
  assert.deepEqual(vegetationCandidate('pine_a',39,{auto:false,slopeAdapt:false},fixed),{...fixed,slopeAdapt:false});
  assert.deepEqual(vegetationCandidate('shrine',39,undefined,fixed),fixed);
});

test('inspector keeps old rows on unrelated edits and applies new seeds and parameters to selected rows',()=>{
  const {tree}=vegetatedWall();
  const form=new FormData();
  form.set('vegSeed',tree.variation.seed);
  form.set('vegStrength',tree.variation.strength);
  for(const [key,value] of Object.entries(tree.variation.parameters))form.set('veg-'+key,value);
  assert.equal(updateVegetationRows([tree],form).size,0);
  form.set('vegReroll','on');
  const rerolled=updateVegetationRows([tree],form,()=>783).get('pine');
  assert.equal(rerolled.variation.seed,783);
  assert.notDeepEqual(rerolled.variation.parameters,tree.variation.parameters);
  assert.deepEqual(rerolled.attachment,tree.attachment);
  const group=new FormData();group.set('vegStrength','.51');group.set('veg-tint','-.2');
  for(const row of updateVegetationRows([tree,{...tree,id:'old',variation:undefined}],group,()=>631).values()){
    assert.equal(row.variation.strength,.51);
    assert.equal(row.variation.parameters.tint,-.2);
  }
});

test('pine extension is independent of brush variation and preserves the saved support',()=>{
  const {map,tree}=vegetatedWall();
  const before=buildCtePacket(map,catalog);
  const form=new FormData();form.set('trunkExtension','1.25');
  const rows=updateVegetationRows([tree,{id:'naru',asset:'naru-pine'},{id:'rock',asset:'rock_small'}],form);
  assert.deepEqual([...rows.values()].map(row=>[row.id,row.trunkExtension]),[['pine',1.25],['naru',1.25]]);
  assert.deepEqual(vegetationCandidate('pine_a',39,{auto:false,trunkExtension:1.25},fixed),
    {...fixed,slopeAdapt:true,trunkExtension:1.25});
  assert.deepEqual(vegetationCandidate('naru-pine',39,{trunkExtension:1.25},fixed),{...fixed,trunkExtension:1.25});
  map.entities[0]=rows.get(tree.id);
  const after=buildCtePacket(loadCteMap(serializeCteMap(map)),catalog);
  const [parent]=after.placements;
  assert.equal(parent.trunkExtension,1.25);
  const ground=packet=>cteRevisionPayload({...packet,collision:{...packet.collision,
    surfaces:packet.collision.surfaces.filter(surface=>surface.kind!=='prop')}});
  assert.deepEqual(ground(after),ground(before));
  assert.notDeepEqual(cteRevisionPayload(after),cteRevisionPayload(before));
  for(const local of [[.1,.2,.3],[.1,1,.3],[.1,3,.3]]){
    const world=mountWorld(parent,local),untouched=mountWorld(before.placements[0],local);
    assert.deepEqual([world.x,world.y],[untouched.x,untouched.y]);
    assert(local.every((n,i)=>Math.abs(n-mountLocal(parent,world)[i])<1e-8));
  }
  assert.equal(mountWorld(parent,[0,3,0]).z-mountWorld(before.placements[0],[0,3,0]).z,1.25);
  form.set('trunkExtension','0');
  assert.deepEqual(updateVegetationRows(map.entities,form).get(tree.id),tree);
});

test('map, selection, clipboard and named terrain stamp remap cliff planting without rerolling',()=>{
  const {map,tree}=vegetatedWall();
  function checked(next,normal) {
    const saved=loadCteMap(serializeCteMap(next));
    const placed=buildCtePacket(saved,catalog).placements[0];
    assert.deepEqual(placed.variation,tree.variation);
    assert.deepEqual(placed.vegetationPose.normal,normal);
    return placed;
  }
  checked(transformMap(map,'rotateCW'),{x:0,y:-1,z:0});
  checked(transformMap(map,'flipX'),{x:1,y:0,z:0});
  const centered=resizeMap(map,14,14,'center').map;
  assert.equal(checked(centered,{x:-1,y:0,z:0}).attachment.edge.x,7);
  const refined=fitMapSize(map,20,20,'center',{cellMeters:.5}).map;
  assert.equal(checked(refined,{x:-1,y:0,z:0}).attachment.edge.x,10);
  const changed=transformTerrainSelection(map,{x:2,y:2,width:6,height:6},'flipX').map;
  assert.equal(checked(changed,{x:1,y:0,z:0}).id,'pine');
  const cropped=resizeMap(map,4,10,'left').map;
  assert.equal(cropped.entities[0].attachment.invalid,true);
  assert.match(buildCtePacket(cropped,catalog,{draft:true}).diagnostics[0].message,/cliff face/);

  const region={x:2,y:2,width:6,height:6},target=()=>createMap({width:18,height:18,cellMeters:1});
  const clip=copyTerrain(map,region,{attachedOnly:true}),copied=target();
  pasteTerrain(copied,clip,5,5,2,{vegetation:true});
  assert.equal(checked(copied,{x:-1,y:0,z:0}).z,4);
  const stamp=createTerrainStamp(map,region,{includeVegetation:true});
  const reloaded=readStampLibrary(writeStampLibrary([stamp]))[0];
  const planted=previewTerrainStamp(target(),reloaded,{x:5,y:5,rotation:90,feather:0,heightMode:'absolute',zOffset:2}).map;
  assert.equal(checked(planted,{x:0,y:-1,z:0}).z,4);
  assert.deepEqual(previewTerrainStamp(target(),reloaded,{x:5,y:5,includeVegetation:false}).map.entities,[]);
});
