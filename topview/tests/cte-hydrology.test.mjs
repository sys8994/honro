import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createMap,createTerrainStroke} from '../editor/terrain-edit.mjs';
import {applyCteHydrology,buildCtePacket,cteRevisionPayload,loadCteMap,previewCteFlood,resolveCteHydrology,serializeCteMap} from '../src/cte/map.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const map=name=>loadCteMap(read('../evidence/cte18/'+name+'.hmap.json'));
const catalog=JSON.parse(read('../editable/terrain/doodads.json'));
const lower=(source,cells,amount)=>createTerrainStroke(source).apply(cells,{tool:'lower',amount});
const line=(a,b,y)=>Array.from({length:b-a+1},(_,i)=>[a+i,y]);
const flat=(source,cells,level)=>createTerrainStroke(source).apply(cells,{tool:'plateau',level});
const widths=result=>result.outlets.map(o=>o.width).sort((a,b)=>a-b).map(w=>+w.toFixed(6));

test('waterline intersections give subcell spill width, split and merge, and strict downstream levels',()=>{
  const source=map('terrace-gates');
  assert.deepEqual(widths(resolveCteHydrology(source)),[]);
  lower(source,[[11,10]],3);
  assert.deepEqual(widths(resolveCteHydrology(source)),[1.666667]);
  lower(source,[[20,10]],3);
  assert.deepEqual(widths(resolveCteHydrology(source)),[1.666667,1.666667]);
  flat(source,line(12,19,10),9.5);
  assert.deepEqual(widths(resolveCteHydrology(source)),[10.666667]);
  lower(source,line(14,17,18),2.2);
  const r=resolveCteHydrology(source);
  assert.deepEqual(widths(r),[4.636364,10.666667]);
  assert.deepEqual(r.outlets.map(({from,to,upperZ,lowerZ})=>[from,to,upperZ,lowerZ]),[
    ['upper-pool','middle-pool',10.5,5.9],['middle-pool','lower-pool',5.9,1.5]]);
  assert.ok(r.outlets.every(o=>o.segments.every(({start,end})=>Math.min(start[2],end[2])<o.upperZ)));
  const packet=buildCtePacket(source,catalog),collision=buildWorldCollision(packet);
  assert.equal(packet.falls.length,2);
  for(const sheet of packet.falls){
    const land=sheet.impacts.find(p=>p.width>.5);
    const {x,y,z}=land;
    const hit=collision.sweep({x,y:y-.5,z:z+.5},{x,y:y+.5,z:z+.5},0,
      face=>face.id===sheet.id);
    assert.equal(hit?.kind,'water');
    assert.equal(hit.landable,false);
    assert.equal(collision.support(x,y,Infinity,f=>f.id===sheet.id),undefined);
  }
});

test('a dry receiver is derived without mutation and commits as an ordinary stable water row',()=>{
  for(const version of [1,2]){
    const source=map('dry-catch');
    if(version===2)source.hydrology.flowVersion=2;
    lower(source,line(14,17,18),2.2);
    const copy=structuredClone(source),r=resolveCteHydrology(source),[generated]=r.generated;
    assert.ok(generated.level>1.15&&generated.level<1.65);
    assert.equal(r.outlets[0].to,generated.id);
    buildCtePacket(source,catalog);
    assert.deepEqual(source,copy);
    const committed=applyCteHydrology(source);
    assert.deepEqual(committed.terrain,copy.terrain);
    assert.deepEqual(committed.entities,copy.entities);
    assert.deepEqual(committed.locations,copy.locations);
    assert.deepEqual(committed.water.at(-1),generated);
    assert.equal(applyCteHydrology(committed),committed);
    const restored=loadCteMap(serializeCteMap(committed));
    assert.deepEqual(cteRevisionPayload(buildCtePacket(restored,catalog)),cteRevisionPayload(buildCtePacket(committed,catalog)));
    flat(committed,line(14,17,18),7.4);
    assert.deepEqual(resolveCteHydrology(committed).outlets,[]);
    assert.ok(committed.water.some(row=>row.id===generated.id));
    lower(committed,line(14,17,18),2.2);
    assert.equal(resolveCteHydrology(committed).outlets[0].to,generated.id);
    committed.water.pop();
    committed.hydrology.drainedBasins=[{id:generated.id,seed:generated.seed}];
    assert.deepEqual(resolveCteHydrology(committed).generated,[]);
  }
});

test('continuous heightfield carries varying depth and direction into all four kinds of water',()=>{
  const source=map('mountain-stream');
  flat(source,line(18,20,9),11.25);
  const initial=structuredClone(source),r=resolveCteHydrology(source);
  assert.deepEqual(widths(r),[2.653483]);
  assert.deepEqual(r.reaches[0].types.toSorted(),['cascade','creek','freefall','rapids']);
  assert.deepEqual(r.outlets[0].receivers,['lower-pool']);
  assert.ok(r.water[0].halves.length<320);
  assert.ok(new Set(r.patches.map(p=>p.flow.join())).size>10);
  const joins=new Map();
  let joined=0;
  for(const {polygon} of r.patches)for(const [x,y,z,d] of polygon){
    const key=[x,y,z-d].map(n=>Math.round(n*1e6)).join(',');
    if(joins.has(key)){
      assert.ok(Math.abs(joins.get(key)-z)<1e-5);
      joined++;
    }else joins.set(key,z);
  }
  assert.ok(joined>100);
  const packet=buildCtePacket(source,catalog,{draft:true}),collision=buildWorldCollision(packet);
  const movement=createCteMovement(packet,collision);
  assert.equal(packet.surfaceEffects.waterCurrent.length,packet.surfaces.water.length/3*2);
  assert.ok(Math.max(...packet.surfaceEffects.waterCurrent)>1);
  for(const patch of r.patches.filter(p=>p.roughness<.1).slice(0,12)){
    const points=patch.subdivided?patch.polygon:patch.polygon.slice(0,3);
    const [x,y,z,d]=[0,1,2,3].map(index=>points.reduce((sum,p)=>sum+p[index],0)/points.length);
    const support=movement.surfaceAt(x,y),water=collision.support(x,y,Infinity,face=>face.kind==='water');
    assert.equal(support.kind,'ground');
    assert.ok(Math.abs(water.z-z)<1e-5&&Math.abs(movement.waterDepth(support)-d)<1e-5);
  }
  assert.deepEqual(source,initial);
  const roundedPacket=structuredClone(packet);
  const roughness=roundedPacket.surfaceEffects.waterCurrent;
  const visualIndex=roughness.findIndex(n=>n>0);
  roughness[visualIndex]+=Number.EPSILON*4;
  assert.deepEqual(cteRevisionPayload(roundedPacket),cteRevisionPayload(packet));
  flat(source,line(18,20,9),9.8);
  assert.ok(resolveCteHydrology(source).water[0].halves.length<330);
});

test('shore expansion preserves basin IDs and open bounds do not generate a fake receiver',()=>{
  const source=createMap({width:14,height:12,cellMeters:1.6,initialHeight:2});
  const {width}=source.grid;
  for(let y=3;y<=6;y++)for(let x=3;x<=6;x++)source.terrain.heights[y*(width+1)+x]=-.4;
  const fill=previewCteFlood(source,{x:6,y:6},.2);
  source.water=[{id:'pond',level:.2,flow:[0,0],...Object.fromEntries(['seed','halves','cells'].map(k=>[k,fill[k]]))}];
  source.hydrology={mode:'auto',autoBasins:true};
  const original=resolveCteHydrology(source);
  flat(source,[[6,4],[6,5]],-.35);
  const expanded=resolveCteHydrology(source);
  assert.equal(expanded.water[0].id,'pond');
  assert.deepEqual(expanded.outlets,[]);
  assert.ok(expanded.water[0].halves.length>original.water[0].halves.length);
  flat(source,line(0,2,4),-.25);
  const opened=resolveCteHydrology(source);
  assert.ok(opened.outlets.length>0);
  assert.deepEqual(opened.generated,[]);
  assert.ok(opened.outlets.some(row=>row.to===null));
  const keep=structuredClone(source);
  keep.water[0].autoFlow=false;
  assert.deepEqual(resolveCteHydrology(keep).outlets,[]);
});

test('an explicit old curtain keeps its ID and does not double-render the same automatic span',()=>{
  const source=map('terrace-gates');
  lower(source,[[11,10]],3);
  const [outlet]=resolveCteHydrology(source).outlets;
  const {start,end}=outlet.segments.find(row=>Math.abs(row.end[0]-row.start[0])>.9);
  source.structures=[{id:'manual-fall',kind:'waterfall',from:outlet.from,to:outlet.to,
    start:start.slice(0,2),end:end.slice(0,2),lip:[start.slice(0,2),end.slice(0,2)]}];
  const packet=buildCtePacket(source,catalog);
  assert.ok(packet.falls.some(fall=>fall.id==='manual-fall'&&!fall.auto));
  assert.ok(packet.falls.some(fall=>fall.auto));
  const automatic=packet.falls.find(fall=>fall.auto);
  const length=automatic.impacts.reduce((sum,row)=>sum+row.width,0);
  assert.ok(Math.abs(length-(outlet.width-1))<1e-5);
});

test('flow version 2 rounds the wetted ribbon locally and preserves outlet and Basin contracts',()=>{
  const source=map('stream-edited'),before=resolveCteHydrology(source);
  const originalPacket=buildCtePacket(source,catalog);
  const next={...source,hydrology:{...source.hydrology,flowVersion:2}};
  const frozen=structuredClone(next),after=resolveCteHydrology(next),packet=buildCtePacket(next,catalog);
  assert.deepEqual(next,frozen);
  assert.deepEqual(after.water,before.water);
  assert.deepEqual(after.outlets,before.outlets);
  assert.deepEqual(after.falls,before.falls);
  assert.deepEqual(after.generated,before.generated);
  assert.equal(originalPacket.hydrology.flowVersion,undefined);
  assert.equal(cteRevisionPayload(packet).hydrology.flowVersion,2);
  const {areaBefore,areaAfter,roundedCorners,maxInset}=after.boundary;
  assert.ok(roundedCorners>=20&&maxInset>0&&maxInset<=next.grid.cellMeters*.24);
  assert.ok(areaAfter<areaBefore&&areaBefore-areaAfter<areaBefore*.01);
  const {waterBanks,waterShore,waterReach}=packet.surfaceEffects;
  assert.equal(waterShore.length,packet.surfaces.water.length/3);
  assert.equal(waterReach.length,waterShore.length);
  assert.ok(waterBanks.some(row=>row.hard)&&waterBanks.some(row=>!row.hard));
  assert.ok(waterShore.includes(0)&&waterShore.includes(1)&&waterShore.some(n=>n>0&&n<1));
  assert.ok(waterReach.includes(0)&&waterReach.includes(1));
  const collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
  // Known F5 probe positions stay on the same critical sides of the walk limit.
  assert.ok(movement.canStand(movement.surfaceAt(16,12.25),.18));
  assert.ok(!movement.canStand(movement.surfaceAt(17.5,25.25),.18));
  assert.ok(!movement.canStand(movement.surfaceAt(14.75,19),.18));
  const flow=collision.sweep({x:15.7,y:16.116,z:9.2},{x:15.7,y:16.116,z:8},
    0,face=>face.id===after.outlets[0].id);
  const wet=collision.support(15.7,16.116,Infinity,face=>face.id===after.outlets[0].id);
  assert.ok(flow&&wet&&Math.abs(flow.point.z-wet.z)<1e-7);
});
