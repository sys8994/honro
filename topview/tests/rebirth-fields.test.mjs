import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../characters/world-api.mjs';
import {rebirthMap,rebirthStageCast} from '../src/rebirth/index.mjs';
import {waterMaterial} from '../src/rebirth/water.mjs';
import {PASS} from '../src/rebirth/m1/pass.mjs';
import {createLook} from '../src/rebirth/look.mjs';
import {createGround} from '../src/rebirth/ground.mjs';
import {convoyLanterns} from '../src/convoy-lanterns.mjs';
import {cavePracticalLights} from '../src/world3d-cave-lights.mjs';

test('Only selected CTE releases use the new environment. The innkeeper stays at the inn.',()=>{
  for(const mapId of ['act1-01-cte2','act1-02-cte2','act1-05-cte3','act1-10-cte3','practice-act1'])
    assert.equal(rebirthMap({cte:{mapId}}),true);
  for(const mapId of ['act1-05-cte2','act1-08-cte3','practice-act2',undefined])
    assert.equal(rebirthMap({cte:{mapId}}),false);
  assert.equal(rebirthStageCast(1).has('jumo'),true);
  for(const stage of [2,5,10])assert.deepEqual([...rebirthStageCast(stage)],['seolo']);
  assert.equal(rebirthStageCast(3),null);
});

test('Vigil crosses midnight before the authored dawn, fixed skies use one environment',()=>{
  const vigil=createLook('vigil');
  assert.equal(vigil.phase(1,1380),0);
  assert.equal(vigil.phase(1,1450),0);
  const t=vigil.phase(0,300);
  assert.ok(t>0&&t<1);
  assert.equal(vigil.phase(0,345),1);
  assert.equal(createLook('inn').phase(.4,345),.4);
  for(const id of ['morning','day'])assert.equal(createLook(id).fixed,true);
});

test('The camp beyond the pass lies under the moon of the pass, and the funeral field keeps its violet light',()=>{
  const pass=createLook('inn'),camp=createLook('evening'),near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-9));
  // The battle asks for this field at hour 0, whatever the clock says; only the camp adds one.
  for(const minutes of [null,300,1200])assert.equal(camp.phase(1,minutes),0);
  near(camp.direction('direction',1).toArray(),pass.direction('direction',3).toArray());
  for(const key of ['zenith','middle','rim','fogColor','sun'])near(camp.light(key,1),pass.light(key,3));
  assert.equal(camp.strength(0),4.7);
  assert.ok(camp.light('rim',0)[0]>camp.light('rim',0)[2]&&camp.light('rim',1)[0]<camp.light('rim',1)[2]);
});

test('A new field keeps the exact footing, face order, normals and water edge',()=>{
  const grid={origin:[-4,-4],width:8,height:8,cellMeters:1};
  const water=[-2,0,-2, 2,0,-2, 2,0,2, -2,0,-2, 2,0,2, -2,0,2];
  const ground=createGround({cte:{grid},surfaces:{water}}, {},false);
  const field={positions:[-4,0,-4,4,0,-4,4,0,4,-4,0,4],indices:[0,1,2,0,2,3],normals:[],paint:new Uint8Array(256)};
  assert.equal(ground.shape(field),field);
  ground.paint(field);
  assert.equal(ground.yard,null);
  assert.equal(ground.lift(2,1),0);
  assert.ok(ground.damp(0,0)>.8);
  assert.ok(ground.damp(3.9,3.9)<.1);
  assert.ok(ground.normalAt(0,0).y>.99);
});

test('The two moving convoy lights follow their carrier without a native shader variant',()=>{
  const world=new THREE.Scene(),root=new THREE.Group(),camera=new THREE.PerspectiveCamera(60,1,.1,120);
  world.add(root);
  const attachedLights=[],dispose=convoyLanterns(root,attachedLights);
  assert.equal(attachedLights.length,2);
  assert.ok(attachedLights.every(lamp=>lamp.layers.mask===0&&lamp.intensity===5&&lamp.distance===4.8));
  const actors=new Map([[7,{root,attachedLights}]]),pool=cavePracticalLights(world,{capabilities:{maxTextureSize:1024}});
  const fixtures=[];
  root.position.z=-8;
  pool.update(fixtures,camera,{actors});
  assert.equal(pool.stats().lights,2);
  assert.ok(pool.stats().textureBytes>0);
  root.position.x=60;
  pool.update(fixtures,camera,{actors});
  assert.equal(pool.stats().lights,0);
  root.position.x=0;
  root.visible=false;
  pool.update(fixtures,camera,{actors});
  assert.equal(pool.stats().lights,0);
  dispose();pool.dispose();
  assert.deepEqual(root.children,[]);
});

test('the open grotto modulates both current fields while the pass owns its plunge pool',()=>{
  const variants=[waterMaterial(),waterMaterial(null,true),waterMaterial(PASS.falls)];
  assert.equal(new Set(variants.map(m=>m.customProgramCacheKey())).size,3);
  const [river,grotto,pass]=variants.map(m=>{
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'};
    m.onBeforeCompile(shader);
    return shader.fragmentShader;
  });
  for(const field of [river,grotto]){
    assert.match(field,/veins=rbRipple/);
    assert.doesNotMatch(field,/rbPlunge/);
  }
  assert.match(grotto,/lace\*\.64\+veins/);
  assert.doesNotMatch(river,/lace\*\.64\+veins/);
  assert.match(pass,/rbHit=rbPlunge/);
  assert.doesNotMatch(pass,/veins/);
});
