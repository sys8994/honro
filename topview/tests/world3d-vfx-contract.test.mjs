import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FlightHistory,flightProfile,arrowForm} from '../src/world3d-vfx-flight.mjs';

test('O01 keeps two seconds of actual samples and preserves a hard contact',()=>{
  const cast={id:1,skill:'O01',mode:'spirit'},history=new FlightHistory();
  for(let i=0;i<=480;i++){
    const t=i/120,x=i<=260?t:260/120-(t-260/120)*.7;
    history.record(cast,{x,y:0,z:1+.1*Math.sin(t)},t,undefined,i===260);
  }
  const row=history.rows.get(cast.id);
  assert.equal(row.profile.tau,2);
  assert.equal(row.head.t,4);
  assert.ok(4-row.points[0].t>=2&&4-row.points[1].t<=2);
  assert.equal(row.points.find(p=>p.corner).t,260/120);
  assert.ok(row.points.length<=72);
  history.mark(cast);
  assert.equal([...history.visible(0)].length,1);
  assert.equal([...history.visible(.39)][0].fading,.39);
  assert.equal([...history.visible(.39)].length,0);
});

test('plain arrows stay clear of tails and child tracks belong to their real ID',()=>{
  const history=new FlightHistory(),arrow={id:1,skill:'A01',mode:'arrow'};
  for(let i=0;i<10;i++)history.record(arrow,{x:i,y:0,z:1},i/120);
  assert.equal(history.rows.size,0);
  assert.equal(arrowForm({branch:'speed'}),'heavy');
  assert.equal(arrowForm({branch:'drop'}),'arc');
  assert.equal(arrowForm({branch:'distance'}),'precision');
  const parent={id:2,skill:'A15',mode:'seekRain'};
  history.record(parent,{x:2,y:0,z:1},.1);
  const child={...parent,id:3,worldArrow:'seek',mode:'seekChild'};
  history.record(child,{x:5,y:0,z:1},0);
  assert.equal(flightProfile(child).tau,.35);
  assert.deepEqual(history.rows.get(child.id).points,[{x:5,y:0,z:1,t:0}]);
});

test('authored GLB exposes each model and physical arrow tip at origin',async()=>{
  const bytes=await readFile(new URL('../assets/projectiles/vfx1/projectiles.glb',import.meta.url));
  assert.equal(bytes.subarray(0,4).toString(),'glTF');
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  assert.deepEqual(doc.nodes.map(n=>n.name),['precision','arc','heavy','gourd','stake','charm','spirit','wave']);
  for(const name of ['precision','arc','heavy']){
    const mesh=doc.meshes.find(x=>x.name===name);
    assert.equal(Math.max(...mesh.primitives.map(p=>doc.accessors[p.attributes.POSITION].max[1])),0);
  }
  const gourd=doc.meshes.find(x=>x.name==='gourd');
  const bindings=gourd.primitives.filter(p=>doc.materials[p.material].name==='Dyed binding');
  assert.equal(bindings.length,1);
  assert.equal(gourd.primitives.length,2);
});
