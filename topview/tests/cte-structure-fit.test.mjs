import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {mapHistory} from '../editor/document.mjs';
import {connectorEnd,fitStructure} from '../editor/structure-fit.mjs';
import {createMap,createTerrainStroke} from '../editor/terrain-edit.mjs';
import {buildCtePacket,previewCteFlood} from '../src/cte/map.mjs';

const map=()=>createMap({width:24,height:20,cellMeters:1});
const connector=(kind,start=[5.1,9.9],end=[16.2,9.3])=>({id:'test-'+kind,kind,start,end,width:1.8});

function withPond(){
  const source=map();
  const stroke=createTerrainStroke(source);
  const cells=Array.from({length:49},(_,i)=>[8+i%7,6+Math.floor(i/7)]);
  stroke.apply(cells,{tool:'plateau',level:-1});
  stroke.finish();
  const fill=previewCteFlood(source,{x:10.25,y:10.25},-.25);
  source.water.push({id:'pond',level:-.25,flow:[0,0],cells:fill.cells,halves:fill.halves,seed:fill.seed});
  return source;
}

test('a bridge, stairs, and ramp shape landings and support a real crossing on flat ground',()=>{
  const source=map(),before=structuredClone(source);
  for(const kind of ['bridge','stairs','ramp']){
    const next=fitStructure(source,connector(kind));
    const packet=buildCtePacket(next,{},{draft:true}),[link]=packet.cte.links;
    assert.deepEqual(packet.diagnostics,[]);
    assert.equal(next.structures[0].kind,kind);
    assert.notDeepEqual(next.terrain.heights,before.terrain.heights);
    assert.equal(next.terrain.heights[0],0);
    const movement=packet.editorMovement;
    const first=movement.surfaceAt(4.65,link.start[1]);
    const last=movement.surfaceAt(16.35,link.end[1]);
    assert.ok(movement.walk(first,last,.26).complete,kind);
    assert.ok(movement.walk(last,first,.26).complete,kind);
  }
  assert.deepEqual(source,before);
});

test('a bridge adjusts a flood-filled shoreline without consuming the rest of the pond',()=>{
  const source=withPond();
  const next=fitStructure(source,connector('bridge'));
  const compiled=buildCtePacket(next);
  assert.equal(compiled.cte.links[0].kind,'bridge');
  assert.ok(compiled.collision.surfaces.some(row=>row.kind==='deck'&&row.id==='test-bridge'));
  assert.deepEqual(next.water.map(w=>[w.id,w.level]),[['pond',-.25]]);
  assert.ok(next.water[0].cells.some(([x,y])=>x===10&&y===7));
  assert.ok(next.water[0].cells.some(([x,y])=>x===10&&y===11));
});

test('a waterfall cuts a local two-level lip inside an existing pond and undoes as one edit',()=>{
  const source=withPond(),initial=structuredClone(source);
  const next=fitStructure(source,{...connector('waterfall',[10,9],[10,11]),drop:1.2});
  const [fall]=buildCtePacket(next).falls;
  assert.equal(fall.id,'test-waterfall');
  assert.equal(fall.segments.length,2);
  assert.ok(fall.segments.every(s=>s.upperZ===-.25&&s.lowerZ===-1.45&&s.normal[1]===1));
  assert.equal(next.water.length,2);
  assert.ok(next.water[0].cells.some(([x,y])=>x===10&&y===12));
  assert.deepEqual(source,initial);
  const history=mapHistory();
  history.commit(source,next,'폭포 배치');
  assert.equal(history.undo(next),'폭포 배치');
  assert.deepEqual(next,source);
  history.redo(next);
  assert.equal(buildCtePacket(next).falls.length,1);
});

test('a failed terrain fit keeps the original water and terrain intact',()=>{
  const source=withPond(),before=structuredClone(source);
  assert.throws(()=>fitStructure(source,{...connector('waterfall',[.2,9],[2,9]),drop:1.2}),/격자 경계|둑을 만들 공간/);
  assert.throws(()=>fitStructure(source,connector('bridge',[0,4],[2,4])),/발판 한 셀씩이 필요/);
  assert.deepEqual(source,before);
});

test('a connector can reshape terrain while conflicting objects remain removable drafts',()=>{
  const source=map();
  source.entities.push({id:'unit-in-cut',kind:'unit',asset:'seolo',x:10.5,y:9.6,
    radius:.2,surfaceId:source.terrain.surfaceId,team:'player'});
  assert.equal(buildCtePacket(source).placements.length,1);
  const next=fitStructure(source,{...connector('ramp'),drop:1.2});
  const draft=buildCtePacket(next,{},{draft:true});
  assert.equal(draft.cte.links[0].id,'test-ramp');
  assert.deepEqual(next.entities,source.entities);
  assert.ok(draft.diagnostics.some(({id,kind})=>id==='unit-in-cut'&&kind==='entities'));
});

test('rotated full-width approaches preserve metric endpoints and support two-way travel on a slope',()=>{
  const source=createMap({width:26,height:24,cellMeters:.8});
  source.grid.origin=[-8,-7];
  source.playBounds=[-8,-7,12.8,12.2];
  for(let y=0;y<=24;y++)for(let x=0;x<=26;x++)source.terrain.heights[y*27+x]=(-.14*x+.065*y)*.8;
  const before=structuredClone(source),length=8.7,radius=.26;
  for(const [kind,degrees] of [['bridge',32],['stairs',22.5],['ramp',45],['bridge',212]]){
    const angle=degrees*Math.PI/180,start=degrees>180?[4,6]:[-4,-3.1];
    const end=[start[0]+length*Math.cos(angle),start[1]+length*Math.sin(angle)];
    const row={...connector(kind,start,end),width:1.75,...(kind==='bridge'?{}:{drop:1.2})};
    const next=fitStructure(source,row),packet=buildCtePacket(next,{},{draft:true}),[link]=packet.cte.links;
    assert.deepEqual(link.start,start);
    assert.deepEqual(link.end,end);
    assert.equal(link.width,1.75);
    assert.ok(Math.abs(link.length-length)<1e-9);
    assert.deepEqual(packet.diagnostics,[]);
    assert.ok(next.terrain.heights.some((z,i)=>z!==source.terrain.heights[i]));
    assert.equal(next.terrain.heights[0],source.terrain.heights[0]);
    assert.deepEqual(next.terrain.cliffEdges,source.terrain.cliffEdges);
    if(kind!=='bridge')assert.ok(Math.abs(link.endZ[0]-link.endZ[1]-1.2)<1e-9);
    const at=(t,u)=>packet.editorMovement.surfaceAt(start[0]+t*link.dir[0]+u*link.across[0],
      start[1]+t*link.dir[1]+u*link.across[1],Infinity,source.terrain.surfaceId);
    for(const side of [-.6,0,.6]){
      const first=at(-.31,side),last=at(length+.31,side);
      assert.ok(packet.editorMovement.walk(first,last,radius).complete,kind+' forward '+side);
      assert.ok(packet.editorMovement.walk(last,first,radius).complete,kind+' reverse '+side);
    }
  }
  assert.deepEqual(source,before);
});

test('angle snapping preserves the run without snapping the projected endpoint back to the grid',()=>{
  const start=[-3,1],target=[6,4.9],ray=end=>[end[0]-start[0],end[1]-start[1]];
  assert.deepEqual(connectorEnd(start,target,'free'),target);
  for(const [snap,expected] of [['8',45],['16',22.5]]){
    const delta=ray(connectorEnd(start,[5,4.8],snap));
    assert.ok(Math.abs(Math.atan2(delta[1],delta[0])*180/Math.PI-expected)<1e-10);
    assert.ok(Math.abs(Math.hypot(...delta)-Math.hypot(8,3.8))<1e-10);
  }
});

test('a free-angle bridge retains the automatic spill and supports separate deck and wet bed',()=>{
  const source=JSON.parse(readFileSync(new URL('../evidence/cte18/stream-edited.hmap.json',import.meta.url)));
  const catalog=JSON.parse(readFileSync(new URL('../editable/terrain/doodads.json',import.meta.url)));
  for(const version of [1,2]){
    if(version===2)source.hydrology.flowVersion=2;
    const original=buildCtePacket(source,catalog,{draft:true});
    const row={...connector('bridge',[12,14],[20,19]),width:1.5};
    const next=fitStructure(source,row,catalog,original),packet=buildCtePacket(next,catalog,{draft:true});
    assert.deepEqual(packet.diagnostics,[]);
    assert.deepEqual(packet.hydrology.outlets,original.hydrology.outlets);
    assert.deepEqual(next.water,source.water);
    assert.deepEqual(next.entities,source.entities);
    assert.deepEqual(next.locations,source.locations);
    const [link]=packet.cte.links,t=4.5,x=link.start[0]+link.dir[0]*t,y=link.start[1]+link.dir[1]*t;
    const movement=packet.editorMovement,bed=movement.surfaceAt(x,y,Infinity,source.terrain.surfaceId);
    const deck=movement.surfaceAt(x,y);
    assert.equal(deck.surfaceId,link.id);
    assert.equal(movement.waterDepth(deck),0);
    assert.equal(bed.z,original.editorMovement.surfaceAt(x,y,Infinity,source.terrain.surfaceId).z);
    assert.ok(Math.abs(movement.waterDepth(bed)-original.editorMovement.waterDepth(bed))<1e-8);
    assert.ok(movement.waterDepth(bed)>.10);
  }
});
