import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fitStructure} from '../editor/structure-fit.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';

const blank=()=>createMap({width:24,height:20,cellMeters:1});
const connector=(kind,start,end)=>({id:kind,kind,start,end,width:1.8,drop:1.2});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);

test('ramp and stair fittings put the first click above the second by the exact requested drop',()=>{
  const source=blank(),before=structuredClone(source);
  for(const [kind,start,end] of [
    ['ramp',[5,9],[16,9]],['ramp',[12,15],[12,4]],
    ['stairs',[16,9],[5,9]],['stairs',[12,4],[12,15]],
    ['ramp',[6,12],[8,12]],['stairs',[6,12],[8,12]]
  ]){
    const row=connector(kind,start,end),result=fitStructure(source,row);
    const packet=buildCtePacket(result,{},{draft:true}),[link]=packet.cte.links;
    assert.deepEqual(packet.diagnostics,[]);
    assert.deepEqual(link.start,start);
    assert.deepEqual(link.end,end);
    assert.equal(link.width,row.width);
    near(link.endZ[0]-link.endZ[1],row.drop);
    const point=t=>packet.editorMovement.surfaceAt(start[0]+t*link.dir[0],start[1]+t*link.dir[1]);
    const a=point(-.35),b=point(link.length+.35);
    assert.ok(packet.editorMovement.walk(a,b,.26).complete);
    assert.ok(packet.editorMovement.walk(b,a,.26).complete);
  }
  assert.deepEqual(source,before);
});

test('ramp fill has collidable stone sides and a separately landable top',()=>{
  const row=connector('ramp',[6,12],[17,12]);
  const source=fitStructure(blank(),row);
  const packet=buildCtePacket(source,{},{draft:true});
  const forms=packet.collision.surfaces.filter(face=>face.id===row.id);
  assert.equal(forms.filter(face=>face.landable).length,1);
  const sides=forms.find(face=>!face.landable);
  assert.equal(sides.material,'cliff');
  assert.equal(sides.points.length,90); // Four sides and the base.
  const collision=packet.editorCollision;
  const floor=collision.support(11.5,11.05);
  assert.ok(floor.z < -1);
  const hit=collision.sweep({x:11.5,y:11.05,z:-1},{x:11.5,y:12,z:-1});
  assert.equal(hit.id,row.id);
  assert.equal(hit.landable,false);
  near(hit.point.y,11.1);
  assert.ok(collision.solidAt({x:11.5,y:12,z:-1}));
  const top=packet.editorMovement.surfaceAt(11.5,12);
  near(top.z,-.6);
  assert.ok(packet.editorMovement.canStand(top,.26));
  const under=collision.support(11.5,12,-1,face=>face.kind==='ground');
  assert.equal(packet.editorMovement.standIssue(under,.26,undefined,true),'footprint touches solid ramp fill');
});

test('an unsafe requested run reports the minimum and a mismatched authored drop is diagnosed',()=>{
  const row=connector('ramp',[6,12],[8,12]);
  assert.throws(()=>fitStructure(blank(),{...row,drop:3}),/최소 4\.29m/);
  const result=fitStructure(blank(),row);
  const shorterDrop={...result,structures:[{...result.structures[0],drop:row.drop-.25}]};
  assert.throws(()=>buildCtePacket(shorterDrop),/footing.*specified drop/);
  assert.equal(buildCtePacket(shorterDrop,{},{draft:true}).diagnostics[0].id,row.id);
});
