import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mapHistory} from '../editor/document.mjs';
import {fitStructure} from '../editor/structure-fit.mjs';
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
