/** Apply the final Stage 01 exterior dressing to the accepted natural candidate. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createCteMovement} from '../../../../../topview/src/cte/movement.mjs';
import {buildCtePacket,serializeCteMap} from '../../../../../topview/src/cte/map.mjs';
import {buildWorldCollision} from '../../../../../topview/src/world3d-collision.mjs';
import {assessMapDraft,mapDraftPacketRevision} from '../../../../../topview/editor/map-draft.mjs';
import {indexMapRows,writeMapRow} from '../../../../../topview/editor/document.mjs';
import {createEditorPlacements} from '../../../../../topview/editor/placement-edit.mjs';
import {setMapBounds} from '../../../../../topview/editor/terrain-edit.mjs';

const sourceDir='topview/evidence/mr-map/01/natural-rework/v2/refined';
const outputDir=process.argv[2]??'topview/evidence/mr-map/01/natural-rework/v3/polished';
const sourceBytes=await readFile(`${sourceDir}/final.hmap.json`);
const source=JSON.parse(sourceBytes),map=structuredClone(source);
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const catalog=await read('topview/editable/terrain/doodads.json');
const plan=await read(`${sourceDir}/rest-assessment.mapplan.json`);
const packet=buildCtePacket(map,catalog,{draft:true});
const rows=indexMapRows(map),placements=createEditorPlacements(packet,catalog,rows);
const {surfaceId}=map.terrain;
const ground=(x,y)=>placements.movement.surfaceAt(x,y,Infinity,surfaceId);
const house=map.entities.find(row=>row.id==='rest-01-tavern');
const turn=house.rotation;
const metre=(x,y)=>[house.x+x*Math.cos(turn)+y*Math.sin(turn),house.y+y*Math.cos(turn)-x*Math.sin(turn)];
const placed=[];

function prop(id,asset,x,y,rotation,scale=1,hookZ){
  const floor=ground(x,y);
  assert.ok(floor,`${id} needs a ground anchor`);
  const row={id,asset,kind:'doodad',x,y,rotation,scale,surfaceId,
    ...(Number.isFinite(hookZ)?{zOffset:hookZ-floor.z}:{})};
  assert.ok(x+Math.max(catalog[asset].rx/40,catalog[asset].ry/27.5)*scale<map.playBounds[0],id);
  const resolved=placements.preview(row);
  assert.ok(!resolved.issue,`${id}: ${JSON.stringify(resolved.issue)}`);
  writeMapRow(map,rows,'entities',id,row);
  placements.update(new Set([id]),rows);
  assert.deepEqual(placements.issues(),[]);
  placed.push({id,asset,at:[x,y,resolved.row.z],groundZ:floor.z,rotation,scale});
}

// Work and stores stay against the hut. A single shallow stone shoulder
// marks the turn beyond the yard and leaves the existing outcrop in place.
prop('rest-01-platform','tavern-daybed',5.6,38.7,.32,.86);
prop('rest-01-sack','cargo_sack',5.54,36.65,-.31,.79);
prop('rest-01-path-stone','schist',3.1,41.54,1.06,.58);
// Both hooks enter the actual exposed pine beam, measured on the original GLB.
prop('rest-01-lantern-left','tavern-eave-lantern',...metre(-.60*.88,1.72*.88),turn-.07,.94,1.997);
prop('rest-01-lantern-right','tavern-eave-lantern',...metre(1.15*.88,1.72*.88),turn+.12,1.07,1.997);

const playBounds=map.playBounds;
const routeXY=[[4,38.5],[6.1,41.3],[7.6,44.1],[11.2,46.8]];
const location=map.locations.find(row=>row.id==='rest-act1-01');
location.rect={x:.8,y:34,width:5.53,height:8.6};
location.note='초가 처마의 종이등, 평상과 생활 짐이 있는 고개 아래 주막. 실제 출발점과 숲길·경계의 연속 시점은 저작 기록을 참조. 주모·모닥불·출발 상호작용의 실행 연결은 MR-1 인계.';

for(const key of ['grid','terrain','water','hydrology','structures','playBounds','environment','campaign'])
  assert.deepEqual(map[key],source[key],`Preserve ${key}`);
assert.deepEqual(map.entities.slice(0,source.entities.length),source.entities,'Preserve every existing entity');
const {receipt,packet:strict}=assessMapDraft(map,plan,catalog);
assert.ok(receipt.ok&&strict,JSON.stringify(receipt.diagnostics?.filter(row=>row.hard&&row.status!=='pass')));
assert.deepEqual(strict.hydrology?.diagnostics??[],[]);
receipt.packetRevision=await mapDraftPacketRevision(strict);

const outside={...strict,cte:{...strict.cte,playBounds:strict.bounds}};
const collision=buildWorldCollision(strict,0,{prepareSweeps:false});
const walk=createCteMovement(outside,collision);
const level=(x,y)=>walk.surfaceAt(x,y,Infinity,surfaceId);
const xyz=({x,y,z})=>[x,y,z];
const route=routeXY.map(([x,y])=>level(x,y));
const occupied=at=>walk.waterDepth(at)>.025;
const lengthXY=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const between=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t);
const trace=[routeXY[0]];
function straightTo(end){
  const start=trace.at(-1),count=Math.ceil(lengthXY(start,end)/.125);
  for(let i=1;i<=count;i++)trace.push(between(start,end,i/count));
}
for(let i=1;i<routeXY.length-1;i++){
  const bend=routeXY[i],before=routeXY[i-1],after=routeXY[i+1];
  const entry=between(bend,before,.5/lengthXY(bend,before)),exit=between(bend,after,.5/lengthXY(bend,after));
  straightTo(entry);
  for(let j=1;j<=8;j++){
    const t=j/8;
    trace.push(between(between(entry,bend,t),between(bend,exit,t),t));
  }
}
straightTo(routeXY.at(-1));
const samples=trace.map(([x,y])=>level(x,y));
let length=0,downhill=0,grade=0,maxDepth=0;
for(const [i,p] of samples.entries()){
  maxDepth=Math.max(maxDepth,walk.waterDepth(p));
  if(!i)continue;
  const a=samples[i-1],run=Math.hypot(p.x-a.x,p.y-a.y),rise=p.z-a.z;
  assert.ok(walk.walk(a,p,.28,{occupied}).complete&&walk.walk(p,a,.28,{occupied}).complete,`Route sample ${i}`);
  length+=Math.hypot(run,rise);downhill+=Math.max(0,-rise);grade=Math.max(grade,Math.abs(rise/run));
}
assert.ok(length>=10&&length<=14&&maxDepth<=.025&&samples.at(-1).z>samples[0].z);
const battleWalk=createCteMovement(strict,collision);
assert.equal(battleWalk.canStand(route[0],.28),false,'Retain the exterior combat boundary');
assert.ok(battleWalk.canStand(route.at(-1),.28),'The canonical first battle foot must remain valid');

const socket=(x,y,radius)=>{
  const at=level(x,y);
  assert.ok(x+radius<playBounds[0]&&walk.canStand(at,radius)&&!occupied(at),`Socket ${x},${y}`);
  return xyz(at);
};
const innkeeper=socket(3.2,39.03,.22);
const fire=socket(3.42,39.82,.56);
const sign=socket(4.9,40.85,.22);
const lookout=socket(1.12,40.18,.46);
assert.ok([fire,sign].every((p,i)=>trace.every(q=>lengthXY(p,q)>[.84,.50][i])),'Keep ritual sockets off the walking footprint');
const camera={desktop:{target:[3.64,.98,38.42],span:7.45,pitch:.20,yaw:.88},
  portrait:{target:[3.65,1.03,38.47],span:10.8,pitch:.166,yaw:.88}};
const arts={stage:1,locationId:location.id,sourceSha256:createHash('sha256').update(sourceBytes).digest('hex'),
  packetRevision:receipt.packetRevision,playBounds,placementRadius:.28,placed,camera,
  preserved:{heights:map.terrain.heights.length,materials:map.terrain.materials.length,existingEntities:source.entities.length,
    hydrology:true,playBounds:true,canonicalStart:[11.2,46.8,route.at(-1).z]},
  sockets:{seolo:xyz(route[0]),innkeeper,fire,sign,practiceDirection:lookout,
    lanternLightCenters:placed.filter(row=>row.id.includes('-lantern-')).map(row=>[row.at[0],row.at[1],row.at[2]-.213*row.scale])},
  departure:{route:route.map(xyz),samples:samples.map(xyz),length,rise:route.at(-1).z-route[0].z,downhill,grade,
    maxDepth,reviewSpeed:1.2,reviewWalkPeriod:(await read('topview/assets/characters3d/manifest.json')).seolo.clips.Walk,
    secondsAtReviewSpeed:length/1.2,verifiedBidirectional:true},
  scope:'MR-MAP authoring and review data; production MR-1 owns actors, interactions, lights, save and transition.'};

const preview=setMapBounds(structuredClone(map),{playBounds:strict.bounds});
preview.entities=preview.entities.filter(row=>row.kind!=='unit');
const face=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
for(const [id,asset,team,p,to] of [
  ['review-seolo','seolo','player',arts.sockets.seolo,innkeeper],
  ['review-innkeeper','village_woman','neutral',innkeeper,arts.sockets.seolo]]){
  preview.entities.push({id,asset,kind:'unit',x:p[0],y:p[1],surfaceId,team,radius:.18,rotation:face(p,to)});
}
buildCtePacket(preview,catalog);

await mkdir(outputDir,{recursive:true});
for(const [name,data] of Object.entries({'final.hmap.json':map,'final.receipt.json':receipt,'tavern-art.receipt.json':arts,'preview.hmap.json':preview}))
  await writeFile(`${outputDir}/${name}`,serializeCteMap(data));
console.log(JSON.stringify({packetRevision:arts.packetRevision,length,rise:arts.departure.rise,downhill,maxDepth,grade},null,2));
