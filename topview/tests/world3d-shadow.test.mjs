import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {THREE as T} from '../characters/world-api.mjs';
import {applyShadowPolicy,invalidateStaticShadows,propShadowLayer,dynamicShadowLayer,refineShadowFrustum} from '../src/world3d-shadow.mjs';
import {buildWorldTerrain} from '../src/world3d-terrain.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {campfireShadow,shadowSkinBounds,worldLight} from '../src/world3d-light.mjs';
import {ShadowBox,farShadow} from '../src/world3d-far-shadow.mjs';
import {worldPropBatches} from '../src/world3d-prop-batches.mjs';
import {worldResources} from '../src/world3d-renderer.mjs';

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
    assert.equal(lighting.stats().farBakes,1,'breakage reaches the far map after the near one');
    render();assert.equal(lighting.stats().farBakes,2);assert.equal(lighting.stats().staticBakes,3);
    assert.equal(farShadow.reach,2048);
    camera.lookAt(0,20,0);camera.updateMatrixWorld();render(); // level gaze: the box stands around the eye
    const around=lighting.stats().staticBakes;
    for(const angle of [30,95,170,280,360]){
      camera.lookAt(camera.position.x+Math.sin(angle)*9,20,camera.position.z+Math.cos(angle)*9);camera.updateMatrixWorld();render();
    }
    assert.equal(lighting.stats().staticBakes,around,'an eye that only turns redraws no scenery');
    const bakes=around+1;
    camera.position.x+=20;camera.lookAt(20,0,0);camera.updateMatrixWorld();render();
    assert.equal(lighting.stats().staticBakes,bakes);assert.equal(camera.layers.mask,mask);
    moving.remove(gear);render();assert.ok(!passes.at(-1).includes(gear));
    const complex=applyShadowPolicy(mesh([new T.MeshStandardMaterial(),new T.MeshStandardMaterial({transparent:true,opacity:.3})]));moving.add(complex);
    render();const held=passes.length;render();assert.equal(passes.length,held,'unchanged mixed optical groups must not rebake');
    complex.material=complex.material.map(m=>m.clone());complex.material[0].color.setHex(0x123456);
    render();assert.equal(passes.length,held,'color-only replacement must not rebake');
    complex.material[0].alphaTest=.4;render();assert.equal(passes.length,held+1);
    complex.position.x+=1;render();assert.equal(passes.length,held+2);
    const fire=new T.PointLight(0xff9951,12,5.8);
    let owned;
    campfireShadow(fire,resource=>owned=resource);world.add(fire);
    const tick=t=>lighting.render(camera,new Map(),null,{mapRest:true},null,sky,t);
    tick(0);
    assert.equal(lighting.stats().pointBakes,1);
    assert.equal(lighting.stats().pointUpdates,1);
    assert.deepEqual(passes.at(-2),[solid,proxy]);
    assert(passes.at(-1).includes(complex));
    fire.intensity=9;tick(.2);
    assert.equal(lighting.stats().pointUpdates,1,'intensity is independent of depth');
    complex.position.z++;tick(.21);
    complex.position.z++;tick(.24);
    assert.equal(lighting.stats().pointUpdates,2);
    tick(.32);assert.equal(lighting.stats().pointUpdates,3,'pending pose survives the throttle');
    assert.equal(lighting.stats().staticBakes,bakes);
    invalidateStaticShadows(props);tick(.34);
    assert.equal(lighting.stats().pointBakes,2);assert.equal(lighting.stats().staticBakes,bakes+1);
    let releases=0;
    for(const map of [owned.map,fire.shadow.map])map.addEventListener('dispose',()=>releases++);
    const lights=new T.Group();
    lights.add(fire);
    worldResources(lights,true);
    assert.equal(owned.map,null);
    assert.equal(fire.shadow.map,null);
    world.add(fire);
    tick(.35);
    assert.equal(lighting.stats().pointBakes,3,'a restored context must rebake unchanged scenery');
    assert.ok(owned.map&&fire.shadow.map);
    owned.dispose();world.remove(fire);
    assert.equal(releases,2);assert.equal(camera.layers.mask,mask);assert(terrain.visible);
    lighting.release();assert.notEqual(renderer.shadowMap.render,original);
  }finally{delete globalThis.location;delete globalThis.document;delete globalThis.matchMedia;}
});

test('mixed optical groups retain only solid and cutout depth; original draw ranges are restored',()=>{
  const solid=new T.MeshStandardMaterial();
  const glass=new T.MeshStandardMaterial({transparent:true,opacity:.3});
  const cutout=new T.MeshStandardMaterial({alphaTest:.5,transparent:true});
  const transmissive=new T.MeshPhysicalMaterial({transmission:1,alphaTest:.5});
  const m=mesh([solid,glass,cutout,transmissive]);
  const ranges=m.geometry.groups.map((g,i)=>({...g,materialIndex:i%4}));
  let callbacks=0;m.onBeforeShadow=()=>callbacks++;
  applyShadowPolicy(m);
  assert.deepEqual(flags(m),[true,true]);
  m.material=m.material.map(x=>x.clone());m.material[0].opacity=.2;m.material[0].transparent=true;
  for(const g of ranges){
    const count=g.count;
    m.onBeforeShadow(null,m,null,null,m.geometry,null,g);
    assert.equal(g.count,[1,3].includes(g.materialIndex)?-1:count);
    m.onAfterShadow(null,m,null,null,m.geometry,null,g);
    assert.equal(g.count,count);
  }
  assert.equal(callbacks,ranges.length);
  applyShadowPolicy(m,'none');assert.deepEqual(flags(m),[false,false]);
  m.onBeforeShadow();assert.equal(callbacks,ranges.length+1);
  const alphaVertex=mesh(new T.MeshStandardMaterial({vertexColors:true,transparent:true}));
  alphaVertex.geometry.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(alphaVertex.geometry.attributes.position.count*4).fill(.5),4));
  assert.equal(applyShadowPolicy(alphaVertex).castShadow,false);
});

test('moving stockade ranges use the same geometry and only invalidate on pass transitions',()=>{
  const map=createMap({width:16,height:12,cellMeters:1});
  map.fences=[{id:'test-fence',style:'brush',points:[[5,2],[5,8]]}];
  const packet=buildCtePacket(map);packet.campaign={manifest:{}};
  const group=new T.Group(),dynamic=new T.Group();
  const terrain=buildWorldTerrain(cteRuntimeMap(packet),packet,group,null,undefined,undefined,dynamic);
  const edge=group.getObjectByName('cteBoundaries'),[a,b]=packet.cte.fences[0].segments.map(x=>x.id);
  const rev=group.userData.shadowRevision,geom=edge.geometry;
  edge.setSegmentMoving(a,true);edge.setSegmentMoving(b,true);
  assert.equal(group.userData.shadowRevision,rev+1);
  assert.equal(edge.parent,dynamic);assert.equal(edge.geometry,geom);
  edge.poseSegment(a,new T.Matrix4().makeTranslation(0,-.2,0));
  edge.poseSegment(b,new T.Matrix4().makeTranslation(0,-.4,0));
  assert.equal(group.userData.shadowRevision,rev+1);
  edge.setSegmentMoving(a,false);assert.equal(edge.parent,dynamic);
  edge.setSegmentMoving(b,false);
  assert.equal(edge.parent,group);assert.equal(group.userData.shadowRevision,rev+2);
  terrain.dispose();assert.equal(dynamic.children.length,0);
});

test('moving instanced casters share original batch and never enter color pass',async()=>{
  const fixed=new T.Group(),dynamic=new T.Group(),model=mesh();model.updateMatrixWorld();
  const part={model,material:model.material},parts=[part];
  const b=worldPropBatches(fixed,()=>({transform:{key:'wood',at:new T.Vector3(),yaw:0,scale:[1,1,1]},tiers:[parts],shadow:parts}),{shadows:true,dynamicGroup:dynamic});
  await b.setMap({cell:1,objects:[{id:'a'},{id:'b'}]},{});
  const caster=fixed.children.find(m=>m.castShadow),rev=fixed.userData.shadowRevision;
  b.setMoving('a',true);b.setMoving('b',true);
  assert.equal(caster.parent,dynamic);assert.equal(caster.layers.mask,1<<dynamicShadowLayer);
  assert.equal(caster.count,2);assert.equal(fixed.userData.shadowRevision,rev+1);
  for(let i=0;i<5;i++){b.pose('a',new T.Matrix4().makeTranslation(0,-i*.1,0));b.flushMotion();}
  assert.equal(fixed.userData.shadowRevision,rev+1);
  b.setMoving('a',false);assert.equal(caster.parent,dynamic);
  b.pose('b',null,false,false,false,true);b.flushMotion();assert.equal(caster.count,1);
  b.setMoving('b',false);assert.equal(caster.parent,fixed);
  assert.equal(fixed.userData.shadowRevision,rev+2);assert.equal(caster.layers.mask,1<<propShadowLayer);
  b.dispose();assert.equal(dynamic.children.length,0);
});

test('point-shadow culling encloses blended skin vertices after independent bone motion',()=>{
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([0,1,0,.5,1,0,.1,2,.4],3));
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute([0,1,0,0,0,1,0,0,0,1,0,0],4));
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute([1,0,0,0,.4,.6,0,0,0,1,0,0],4));
  const part=new T.SkinnedMesh(geometry),a=new T.Bone(),b=new T.Bone();
  a.add(b);part.add(a);part.bind(new T.Skeleton([a,b]));
  part.position.set(3,1,-1);
  for(const angle of [0,1.4,-.8]){
    a.rotation.y=angle;b.rotation.z=-angle;b.position.y=angle;
    part.updateMatrixWorld(true);
    const box=shadowSkinBounds(part,new T.Box3());
    for(let i=0;i<3;i++)assert(box.containsPoint(part.localToWorld(part.getVertexPosition(i,new T.Vector3()))));
  }
  geometry.morphAttributes.position=[geometry.attributes.position];
  assert.equal(shadowSkinBounds(part,new T.Box3()),null);
});

test('the directional pass rejects sphere false positives only for certified caster bounds',()=>{
  const light=new T.DirectionalLight();
  light.position.set(0,0,10);light.updateMatrixWorld();
  light.target.updateMatrixWorld();
  Object.assign(light.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.1,far:40});
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.updateMatrices(light);
  const frustum=light.shadow.getFrustum();
  const caster=new T.Mesh(new T.BoxGeometry(.25,26,.25));
  caster.position.x=5;caster.updateMatrixWorld();
  caster.geometry.computeBoundingBox();
  assert.equal(frustum.intersectsObject(caster),true);
  const rejects=refineShadowFrustum(light.shadow);
  assert.equal(frustum.intersectsObject(caster),true);
  caster.shadowCullBox=caster.geometry.boundingBox;
  assert.equal(frustum.intersectsObject(caster),false);
  assert.equal(rejects(),1);
  caster.position.x=1.98;caster.updateMatrixWorld();
  assert.equal(frustum.intersectsObject(caster),true);
  assert.equal(rejects(),0);
});

test('the shadow box waits, then moves by whole texels across the light',()=>{
  const direction=new T.Vector3(-.65,.93,-.54).normalize();
  const right=new T.Vector3(0,1,0).cross(direction).normalize(),up=new T.Vector3().crossVectors(direction,right);
  const box=new ShadowBox(2048),at=new T.Vector3(12.3,1.7,-40.2),texel=54/2048;
  assert.ok(box.follow(at,27,3,right,up,direction));
  const first=box.center.clone();
  // Small steps to and fro, as a hand holds a phone, move nothing.
  for(let i=0;i<40;i++)assert.ok(!box.follow(at.clone().add(new T.Vector3(Math.sin(i)*2,0,Math.cos(i*1.7)*2)),27,3,right,up,direction));
  assert.ok(box.center.equals(first));
  for(let i=1;i<30;i++){
    const before=box.center.clone(),p=at.clone().addScaledVector(right,i*1.1).addScaledVector(up,-i*.7);
    box.follow(p,27,3,right,up,direction);
    const moved=box.center.clone().sub(before);
    for(const axis of [right,up]){const n=moved.dot(axis)/texel;assert.ok(Math.abs(n-Math.round(n))<1e-6);}
    assert.ok(Math.abs(p.clone().sub(box.center).dot(right))<=3.02&&Math.abs(p.clone().sub(box.center).dot(up))<=3.02);
  }
  const turned=direction.clone().applyAxisAngle(right,.01);
  assert.ok(box.follow(box.center.clone(),27,3,right,new T.Vector3().crossVectors(turned,right),turned),'a new hour redraws in place');
});

test('every lit shader can read the far map behind the near one',()=>{
  assert.equal(farShadow.reach,0,'off until a field draws one');
  for(const name of ['standard','physical','lambert','phong'])assert.equal(T.ShaderLib[name].uniforms.honroFar.value,farShadow);
  const chunk=T.ShaderChunk.shadowmap_pars_fragment,near=chunk.slice(chunk.indexOf('float getShadow('),chunk.indexOf('float getPointShadow('));
  assert.equal(near.split('honroFarShade(').length,2);
  assert.ok(near.indexOf('honroFarShade(')<near.indexOf('return mix( 1.0, shadow, shadowIntensity )'));
});
