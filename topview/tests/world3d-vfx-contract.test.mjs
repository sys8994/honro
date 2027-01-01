import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {THREE} from '../characters/world-api.mjs';
import {FlightHistory,flightProfile,arrowForm} from '../src/world3d-vfx-flight.mjs';
import {arrowShaftLength,displayScale} from '../src/world3d-vfx-scale.mjs';
import {WorldProjectiles} from '../src/world3d-projectiles.mjs';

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

test('the A09 instance and trail share the physical tip in every render during launch',()=>{
  const rendered=new WorldProjectiles(new THREE.Group(),null,112.5,{arc:[]});
  const p={id:1,shot:1,skill:'A09',mode:'turnArrow',worldArc:true,owner:'p-archer'};
  const engine={b:{projectiles:[p],units:[]},simulationStep:1/30};
  const priorCore=globalThis.HONRO_CORE;
  globalThis.HONRO_CORE={...priorCore,SKILLS:{A09:{branch:'drop'}},groundBladeRule:{height:2}};
  let tip;
  rendered.models.arc.add=matrix=>{tip=new THREE.Vector3().setFromMatrixPosition(matrix);};
  try{
    // The retired held-arrow correction must have no influence on the instance.
    const actors=new Map([[p.owner,{archeryRelease:{id:p.id,shot:p.shot,from:new THREE.Vector3(.55,.75,.05)}}]]);
    for(let step=0;step<=3;step++){
      const life=step/30;
      p.xyz={x:2.3+4*life,y:5.4,z:1.26+13*life-4.905*life*life,life,vx:4,vy:0,vz:13-9.81*life};
      rendered.bindFlight(engine);
      engine.onWorldFlight(p,p.xyz,life);
      rendered.update(engine,null,'#d3ddd2',1/24,life,undefined,false,undefined,actors);
      assert.deepEqual(tip.toArray(),[p.xyz.x,p.xyz.z,p.xyz.y]);
      const head=rendered.history.rows.get(p.id).head;
      assert.deepEqual([head.x,head.z,head.y],tip.toArray());
    }
  }finally{
    rendered.dispose();
    globalThis.HONRO_CORE=priorCore;
  }
});

test('authored GLB exposes each model and physical arrow tip at origin',async()=>{
  const bytes=await readFile(new URL('../assets/projectiles/vfx1/projectiles.glb',import.meta.url));
  assert.equal(bytes.subarray(0,4).toString(),'glTF');
  const doc=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
  assert.deepEqual(doc.nodes.map(n=>n.name),['precision','arc','heavy','gourd','stake','charm','spirit','wave']);
  for(const name of ['precision','arc','heavy']){
    const mesh=doc.meshes.find(x=>x.name===name);
    assert.equal(Math.max(...mesh.primitives.map(p=>doc.accessors[p.attributes.POSITION].max[1])),0);
    const shaft=Math.min(...mesh.primitives.map(p=>doc.accessors[p.attributes.POSITION].min[1]));
    assert.ok(Math.abs(-shaft*displayScale[name]-arrowShaftLength[name])<1e-6,name);
  }
  const gourd=doc.meshes.find(x=>x.name==='gourd');
  const bindings=gourd.primitives.filter(p=>doc.materials[p.material].name==='Dyed binding');
  assert.equal(bindings.length,1);
  assert.equal(gourd.primitives.length,2);
  assert.deepEqual(doc.nodes.map(n=>n.extras.shadowRole),['surface','surface','surface','surface','surface','surface','none','none']);
});


test('stance accents preserve each active skill rank and duration, including split children',()=>{
  for(const [skill,mode,stance,extra] of [['A11','dropArrow','focus',{}],['A15','seekChild','focus',{worldArrow:'seek'}],['M11','waveBounce','weight',{}],['S09','crescent','blood',{}],['O05','wraithReturn','sight',{}]]){
    const base=flightProfile({skill,mode,skillRank:8,...extra});
    const accented=flightProfile({skill,mode,skillRank:8,stanceCast:{id:stance},...extra});
    assert.equal(accented.tau,base.tau,skill);assert.equal(accented.rank,base.rank,skill);
    assert.ok(accented.tau>0);
  }
});

test('physical instanced shots participate while optical effects do not, and unchanged poses stay uploaded',()=>{
  const world=new THREE.Group(),rendered=new WorldProjectiles(world,null,112.5,null,false,false,false);
  const matrix=new THREE.Matrix4().makeTranslation(1,2,3),color=new THREE.Color(0xffffff);
  try{
    for(const name of ['arrow','gourd','stake','spirit','blade','crescent']){
      const model=rendered.models[name];
      model.begin();model.add(matrix,color);model.finish();
      const physical=['arrow','gourd','stake'].includes(name);
      assert.ok(model.batches[0].every(m=>m.castShadow===physical),name);
      const meshes=model.batches[0],versions=meshes.map(m=>m.instanceMatrix.version);
      model.begin();model.add(matrix,color);model.finish();
      assert.deepEqual(meshes.map(m=>m.instanceMatrix.version),versions);
      model.begin();model.add(new THREE.Matrix4().makeTranslation(1,3,3),color);model.finish();
      assert.deepEqual(meshes.map(m=>m.instanceMatrix.version),versions.map(v=>v+1));
      model.begin();model.finish();assert.ok(meshes.every(m=>!m.visible&&m.count===0));
    }
  }finally{rendered.dispose();}
});

test('entry prepares only selected batches, keeps glow programs and isolates overlapping hits',async t=>{
  const {ChargeVfx}=await import('../src/world3d-charge-vfx.mjs');
  const {prepareDraws}=await import('../src/world3d-renderer.mjs');
  const original=globalThis.HONRO_CORE;
  globalThis.HONRO_CORE={SKILLS:{M06:{},M13:{},M07:{}}};
  const world=new THREE.Scene(),fx=new WorldProjectiles(world,null,112.5,null);
  const charge=new ChargeVfx(),actors={prepareCharge:()=>charge};
  t.after(()=>{charge.dispose();globalThis.HONRO_CORE=original;});
  const battle={units:[{loadout:['M06','M13']}]};
  const draws=fx.prepare(battle,actors,false);
  const {gourd,stake}=fx.models;
  assert.equal(gourd.batches.length,1);
  assert.equal(stake.batches.length,0);
  assert.ok(gourd.batches[0][0].instanceColor);
  const flames=draws.filter(o=>o.name==='Fire tongues');
  assert.equal(flames.length,1);
  assert.equal(fx.effects.length,0);
  // A second mesh can borrow the same dynamic geometry. Restore the
  // original range even when preparation fails between the two passes.
  fx.lines.geometry.setDrawRange(0,0);
  draws.push(fx.lines.clone());
  const before=draws.map(m=>[m.parent,m.visible,m.frustumCulled,m.count,{...m.geometry.drawRange}]);
  const viewport=new THREE.Vector4(3,4,640,480);
  const renderer={compile(){},getViewport:v=>v.copy(viewport),setViewport(v){if(v.isVector4)viewport.copy(v);else viewport.set(0,0,1,1);},
    render(pass){
      assert.ok(pass.children.includes(charge.sigil));
      assert.ok(gourd.batches[0].every(m=>m.visible&&m.count===1));
      throw Error('interrupted');
    }};
  assert.throws(()=>prepareDraws(renderer,world,new THREE.PerspectiveCamera(),draws),/interrupted/);
  assert.deepEqual(viewport.toArray(),[3,4,640,480]);
  assert.ok(draws.every((m,i)=>m.parent===before[i][0]));
  assert.deepEqual(draws.map(m=>[m.visible,m.frustumCulled,m.count,m.geometry.drawRange]),before.map(row=>row.slice(1)));
  assert.equal(charge.object.visible,false);
  assert.equal(fx.prepare(battle,actors,true).includes(charge.motes),false);
  const {instanceMatrix,instanceColor}=gourd.batches[0][0];
  const submit=()=>{
    gourd.begin();
    gourd.add(new THREE.Matrix4().makeTranslation(1,2,3),new THREE.Color(.1,.2,.3));
    gourd.finish();
    return [instanceMatrix.version,instanceColor.version];
  };
  const versions=submit();
  assert.deepEqual(instanceMatrix.updateRanges,[{start:0,count:16}]);
  assert.deepEqual(instanceColor.updateRanges,[{start:0,count:3}]);
  assert.deepEqual(submit(),versions);
  let disposed=0;
  flames[0].material.addEventListener('dispose',()=>disposed++);
  for(const id of [1,2])fx.record({name:'fireBloom',xyz:{x:id,y:0,z:1},impact:{id,skill:'M13',radius:1,kind:'fire'}},{b:battle});
  const [a,b]=fx.effects.map(e=>e.glow.group.getObjectByName('Fire tongues'));
  assert.equal(a.geometry,flames[0].geometry);
  assert.notEqual(a.material.uniforms,b.material.uniforms);
  fx.effects[0].glow.update(.1,false);
  assert.notEqual(a.material.uniforms.uAge.value,b.material.uniforms.uAge.value);
  fx.clearEffects();
  assert.equal(disposed,0);
  fx.dispose();
  assert.equal(disposed,1);
});
