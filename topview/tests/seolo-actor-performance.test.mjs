import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {loadWorldActors} from '../src/world3d-actors.mjs';

const rigFixture=()=>{
  const rig=new THREE.Group(),pelvis=new THREE.Bone();
  pelvis.name='pelvis';
  pelvis.position.set(0,.915,0);
  rig.add(pelvis);
  for(const [side,x] of [['l',-.14],['r',.14]]){
    const thigh=new THREE.Bone(),calf=new THREE.Bone(),foot=new THREE.Bone();
    thigh.name='thigh_'+side;calf.name='calf_'+side;foot.name='foot_'+side;
    thigh.position.set(x,0,0);calf.position.set(0,-.418,.065);foot.position.set(0,-.422,-.065);
    pelvis.add(thigh);thigh.add(calf);calf.add(foot);
  }
  const animations=[new THREE.AnimationClip('Idle',1,[]),new THREE.AnimationClip('Hurt',.5,[])];
  return {scene:rig,animations,clips:new Map(animations.map(clip=>[clip.name,clip]))};
};

test('inactive CTE Idle keeps its correction within the sampled tick and invalidates on a changed pose or surface',async t=>{
  const {fetch:before,HONRO_CORE:core}=globalThis;
  const windows={l:[[0,1]],r:[[0,1]]};
  const offsets={heel:[0,-.05,-.08],toe:[0,-.05,.13]};
  const manifest={seolo:{clips:{Idle:1,Hurt:.5},locomotion:{
    version:1,strideM:1.55,start:{travelM:.22,walkPhase:.24},
    feet:{l:offsets,r:offsets},contacts:{Idle:windows}
  }}};
  globalThis.fetch=async()=>new Response(JSON.stringify(manifest));
  globalThis.HONRO_CORE={flyingEnemy:()=>false};
  t.after(()=>{globalThis.fetch=before;globalThis.HONRO_CORE=core;});
  const library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  const actors=library.create(new THREE.Group(),{scale:40},{forward:(x,y)=>({x,y})});
  actors.models.set('seolo',rigFixture());
  t.after(()=>actors.dispose());

  const unit={id:'p-archer',name:'설오',cls:'archer',side:0,h:64,x:0,y:0},
    battle={units:[unit],projectiles:[],active:'another',side:0,phase:'aim'};
  let x=0,queries=0;
  const world=height=>{
    const support=()=>{queries++;return {z:height,kind:'ground',landable:true,normal:{x:0,y:0,z:1}};};
    return {cte:true,support,collision:{support}};
  };
  const engine={b:battle,combat3d:world(.026),actorWorld:()=>({x,y:0,z:0})};
  const originalNow=performance.now;
  t.after(()=>{performance.now=originalNow;});
  const frame=(ms,camera=null)=>{
    queries=0;
    performance.now=()=>ms;
    actors.update(engine,1/60,false,ms/1000,{},camera);
    return queries;
  };
  assert.equal(frame(10000),5);
  const entry=actors.entries.get(unit.id),ankle=entry.rig.getObjectByName('foot_l');
  const position=()=>ankle.getWorldPosition(new THREE.Vector3());
  const planted=position(),rotation=ankle.quaternion.toArray();
  assert.ok(entry.seoloFoot.applied);
  assert.equal(frame(10001),1,'same inactive tick only checks root support');
  assert.deepEqual(position().toArray(),planted.toArray(),'subsample keeps the corrected pose');
  assert.deepEqual(ankle.quaternion.toArray(),rotation);

  x=.45;
  assert.equal(frame(10002),5,'teleport resolves new support');
  assert.ok(Math.abs(position().x-planted.x-.45)<1e-8);
  engine.combat3d=world(.051);
  assert.equal(frame(10003),5,'a replaced collision surface invalidates the retained correction');
  assert.ok(position().y>planted.y+.015);
  assert.equal(frame(10004),1,'new support can be reused');

  const distantView=new THREE.PerspectiveCamera(38,1,.08,30);
  distantView.position.x=50;distantView.updateMatrixWorld(true);
  assert.equal(frame(10005,distantView),1);
  assert.equal(entry.root.visible,false);
  assert.equal(entry.idleContact.surface,null);
  assert.equal(frame(10006),5,'returning to view resolves support again in the same tick');
  assert.equal(entry.root.visible,true);

  unit.hurt=.7;
  assert.equal(frame(10007),1,'the Hurt transition does not reuse or solve Idle contact');
  assert.equal(entry.sample.clip,'Hurt');
  assert.ok(entry.seoloFoot.applied&&entry.seoloFoot.settling,'the pelvis finishes unloading without another terrain query');
  assert.equal(entry.seoloFoot.legs.some(leg=>leg.planted),false);
  assert.equal(entry.idleContact.surface,null);
  unit.hurt=0;
  assert.equal(frame(10185),5,'re-entering Idle resolves contacts while the blend starts');
  assert.equal(entry.sample.clip,'Idle');
  assert.equal(frame(10330),5);
  battle.active=unit.id;
  assert.equal(frame(10331),5,'active Idle uses the full rendering cadence');
  assert.equal(entry.tick,null);
});

test('same source skin shares one cloned pose per Seolo while preserving individual bind matrices',async t=>{
  const originalFetch=globalThis.fetch;
  let library;
  try{
    globalThis.fetch=async()=>new Response(JSON.stringify({seolo:{clips:{Idle:1}}}));
    library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  }finally{globalThis.fetch=originalFetch;}

  const actors=library.create(new THREE.Group(),{},{}),model=rigFixture();
  actors.models.set('seolo',model);
  t.after(()=>actors.dispose());
  const pelvis=model.scene.getObjectByName('pelvis');
  model.scene.updateMatrixWorld(true);
  const sharedSource=new THREE.Skeleton([pelvis]),differentSource=new THREE.Skeleton([pelvis]);
  const geometry=new THREE.BufferGeometry(),material=new THREE.MeshStandardMaterial();
  t.after(()=>{geometry.dispose();material.dispose();});
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute([0,0,0,0],4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute([1,0,0,0],4));
  const bindMatrices=[];
  for(const [i,skin] of [sharedSource,sharedSource,differentSource].entries()){
    const mesh=new THREE.SkinnedMesh(geometry,material),bind=new THREE.Matrix4().makeTranslation(.13*i,.19*i,0);
    mesh.bind(skin,bind);
    model.scene.add(mesh);
    bindMatrices.push(bind.toArray());
  }

  const first=actors.createEntry({id:'seolo-1'},'seolo'),second=actors.createEntry({id:'seolo-2'},'seolo');
  const parts=entry=>entry.meshes.map(({part})=>part);
  const [body,tie,other]=parts(first),[nextBody,nextTie]=parts(second);
  assert.equal(body.skeleton,tie.skeleton);
  assert.notEqual(body.skeleton,other.skeleton,'different source identities keep their original skin');
  assert.notEqual(body.skeleton,nextBody.skeleton,'one pose per actor');
  assert.equal(nextBody.skeleton,nextTie.skeleton);
  assert.notEqual(body.skeleton.bones[0],nextBody.skeleton.bones[0]);
  assert.deepEqual(parts(first).map(part=>part.bindMatrix.toArray()),bindMatrices);
  const track=t.mock.method(body.skeleton,'dispose');
  const separate=t.mock.method(other.skeleton,'dispose');
  const next=t.mock.method(nextBody.skeleton,'dispose');
  actors.remove('seolo-1',first);
  assert.equal(track.mock.callCount(),1,'distributed primitives release their shared texture once');
  assert.equal(separate.mock.callCount(),1);
  assert.equal(next.mock.callCount(),0,'removing one actor cannot dispose a second actor pose');
});
