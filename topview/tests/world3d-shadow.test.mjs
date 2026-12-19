import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {THREE as T} from '../characters/world-api.mjs';
import {applyShadowPolicy,invalidateStaticShadows,propShadowLayer,dynamicShadowLayer} from '../src/world3d-shadow.mjs';
import {buildWorldTerrain} from '../src/world3d-terrain.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {worldLight} from '../src/world3d-light.mjs';
import {worldPropBatches} from '../src/world3d-prop-batches.mjs';

const mesh=(material=new T.MeshStandardMaterial())=>new T.Mesh(new T.BoxGeometry(),material);
const flags=m=>[m.castShadow,m.receiveShadow];

test('optical roles, not mesh names or visual fades, determine participation',()=>{
  const m=applyShadowPolicy(mesh());
  m.name='new-unknown-physical-geometry';
  assert.deepEqual(flags(m),[true,true]);
  m.material=m.material.clone();m.material.transparent=true;m.material.opacity=.2;
  assert.deepEqual(flags(m),[true,true],'presentation fade cannot change optical participation');
  const cutout=applyShadowPolicy(mesh(new T.MeshStandardMaterial({transparent:true,alphaTest:.4})));
  assert.deepEqual(flags(cutout),[true,true]);
  assert.deepEqual(flags(applyShadowPolicy(mesh(new T.MeshStandardMaterial({transparent:true,opacity:.4})))),[false,true]);
  assert.deepEqual(flags(applyShadowPolicy(mesh(new T.ShaderMaterial()))),[false,false]);
  assert.deepEqual(flags(applyShadowPolicy(mesh(),'none')),[false,false]);
  assert.deepEqual(flags(applyShadowPolicy(mesh(),'receiver')),[false,true]);
  assert.deepEqual(flags(applyShadowPolicy(mesh(),'color')),[false,true]);
  const proxy=applyShadowPolicy(mesh(),'proxy');
  assert.deepEqual(flags(proxy),[true,false]);assert.equal(proxy.layers.mask,1<<propShadowLayer);
});

test('actual practice packet and sector replacement use default terrain policy',()=>{
  const packet=JSON.parse(gunzipSync(readFileSync(new URL('../data/cte-practice-act1-world3d.json.gz',import.meta.url))));
  const map=cteRuntimeMap(packet);
  assert.equal(packet.cte.mapId,'practice-act1');
  assert.ok(packet.cte.terrainBodyIds.includes('shrine-arch'));
  packet.surfaces.newOpaque=packet.surfaces.cteDeck;
  packet.surfaceFields.newOpaque=packet.surfaceFields.cteDeck;
  // Exercise the same sector builder used by the campaign.
  packet.campaign={...packet.campaign,manifest:{}};
  const group=new T.Group(),terrain=buildWorldTerrain(map,packet,group);
  for(const key of ['bodyRock','cteGround','cteDeck','newOpaque']){
    const rows=group.children.filter(m=>m.name===key);
    assert.ok(rows.length,key);assert.ok(rows.every(m=>flags(m).every(Boolean)),key);
  }
  assert.ok(group.children.filter(m=>m.name==='bodyRock').length>1);
  assert.ok(!group.getObjectByName('water').castShadow);
  assert.ok(group.children.filter(m=>m.material.isShaderMaterial).every(m=>!m.castShadow&&!m.receiveShadow));
  terrain.dispose();
});

test('boundary geometry/restore changes depth revision, scorch and repeated poses do not',()=>{
  const map=createMap({width:16,height:12,cellMeters:1});
  map.fences=[{id:'test-fence',style:'brush',points:[[5,2],[5,8]]}];
  const p=buildCtePacket(map),group=new T.Group();
  const terrain=buildWorldTerrain(cteRuntimeMap(p),p,group);
  const edge=group.getObjectByName('cteBoundaries'),id=p.cte.fences[0].segments[0].id;
  const original=edge.geometry.attributes.position.array.slice();
  const rev=group.userData.shadowRevision;
  assert.deepEqual(flags(edge),[true,true]);
  edge.scorchSegment(id,2);assert.equal(group.userData.shadowRevision,rev);
  const pose=new T.Matrix4().makeTranslation(0,-.4,0);
  edge.poseSegment(id,pose);assert.equal(group.userData.shadowRevision,rev+1);
  assert.notDeepEqual(edge.geometry.attributes.position.array,original);
  edge.poseSegment(id,pose);assert.equal(group.userData.shadowRevision,rev+1);
  edge.poseSegment(id,null);assert.equal(group.userData.shadowRevision,rev+2);
  assert.deepEqual(edge.geometry.attributes.position.array,original);
  edge.poseSegment(id,null);assert.equal(group.userData.shadowRevision,rev+2);
  terrain.dispose();
});

test('proxy participates exclusively; camera-only reveal and tint keep static depth',async()=>{
  const g=new T.Group(),roof=mesh();
  roof.name='roof';roof.updateMatrixWorld();
  const glass=mesh(new T.MeshStandardMaterial({transparent:true,opacity:.3}));glass.updateMatrixWorld();
  const parts=[roof,glass].map(model=>({model,material:model.material}));
  const b=worldPropBatches(g,()=>({transform:{key:'house',at:new T.Vector3(),yaw:0,scale:[1,1,1]},tiers:[parts],shadow:parts}),{shadows:true});
  await b.setMap({cell:1,objects:[{id:'a'}]},{});
  const rev=g.userData.shadowRevision,casters=g.children.filter(m=>m.castShadow);
  assert.equal(casters.length,1);
  assert.equal(casters[0].layers.mask,1<<propShadowLayer);
  b.revealRoom('a',true);assert.equal(casters[0].count,1);assert.equal(g.userData.shadowRevision,rev);
  b.revealRoom('a',false);assert.equal(g.userData.shadowRevision,rev);
  b.scorch('a','house');assert.equal(g.userData.shadowRevision,rev);
  b.pose('a',null);b.flushMotion();assert.equal(g.userData.shadowRevision,rev);
  b.pose('a',new T.Matrix4().makeTranslation(0,-1,0),true);b.flushMotion();
  assert.ok(g.userData.shadowRevision>rev);
  const changed=g.userData.shadowRevision;
  b.pose('a',null);b.flushMotion();assert.ok(g.userData.shadowRevision>changed);
  b.dispose();
});

// The actual worldLight wrapper is exercised with a submission spy, not a
// second implementation of its invalidation logic. GL pixels are verified in
// the representative browser run, not inferred from this mock.
test('actual light pass bakes static revisions once, composes late dynamic parts and restores state',()=>{
  globalThis.location={search:''};globalThis.document={hidden:false};globalThis.matchMedia=()=>({matches:false});
  const world=new T.Scene(),terrain=new T.Group(),props=new T.Group(),moving=new T.Group();
  const solid=applyShadowPolicy(mesh()),proxy=applyShadowPolicy(mesh(),'proxy');
  solid.name='any-terrain';terrain.add(solid);props.add(proxy);world.add(terrain,props,moving);
  invalidateStaticShadows(terrain);invalidateStaticShadows(props);
  const camera=new T.PerspectiveCamera(40,1,.1,200);
  camera.position.set(0,20,20);camera.lookAt(0,0,0);camera.updateMatrixWorld();
  const passes=[],gl={READ_FRAMEBUFFER:1,COLOR_BUFFER_BIT:2,DEPTH_BUFFER_BIT:4,NEAREST:5,bindFramebuffer(){},blitFramebuffer(){}};
  const renderer={info:{render:{calls:0,triangles:0},reset(){this.render.calls=this.render.triangles=0;}},
    properties:{get:()=>({__webglFramebuffer:{}})},getContext:()=>gl,
    shadowMap:{render(lights,scene,cam){
      for(const light of lights){
        const s=light.shadow;
        if(!s.needsUpdate&&!s.autoUpdate)continue;
        s.map??=new T.WebGLRenderTarget(s.mapSize.x,s.mapSize.y);
        s.updateMatrices(light);
        const members=[];
        scene.traverseVisible(m=>{if(m.isMesh&&m.castShadow&&m.layers.test(cam.layers)){members.push(m);renderer.info.render.calls++;}});
        passes.push(members);s.needsUpdate=false;
      }
    }},
    render(scene,cam){scene.updateMatrixWorld(true);this.shadowMap.render(scene.children.filter(m=>m.isLight&&m.castShadow),scene,cam);}
  };
  try{
    const lighting=worldLight(world,renderer,terrain,props,null,true);
    const sky={look(){},render(){}},mask=camera.layers.mask,original=renderer.shadowMap.render;
    const render=()=>lighting.render(camera,new Map(),null,{},null,sky,0);
    render();assert.deepEqual(passes[0],[solid,proxy]);assert.equal(lighting.stats().staticBakes,1);
    assert.equal(camera.layers.mask,mask);assert.ok(terrain.visible);assert.deepEqual(flags(solid),[true,true]);
    render();render();assert.equal(lighting.stats().staticBakes,1);
    const gear=applyShadowPolicy(mesh());moving.add(gear);gear.layers.set(dynamicShadowLayer);
    render();assert.equal(lighting.stats().staticBakes,1);assert.ok(passes.at(-1).includes(gear));
    assert.ok(!passes.at(-1).includes(proxy));
    invalidateStaticShadows(terrain);render();assert.equal(lighting.stats().staticBakes,2);
    invalidateStaticShadows(props);render();assert.equal(lighting.stats().staticBakes,3);
    camera.position.x+=20;camera.lookAt(20,0,0);camera.updateMatrixWorld();render();
    assert.equal(lighting.stats().staticBakes,4);assert.equal(camera.layers.mask,mask);
    moving.remove(gear);render();assert.ok(!passes.at(-1).includes(gear));
    lighting.release();assert.notEqual(renderer.shadowMap.render,original);
  }finally{delete globalThis.location;delete globalThis.document;delete globalThis.matchMedia;}
});
