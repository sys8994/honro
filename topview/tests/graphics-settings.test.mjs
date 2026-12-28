import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FramePacer} from '../src/frame-pacing.mjs';
import {graphics,setGraphics,detailLevel} from '../src/graphics-settings.mjs';
import {filterEnvironmentShadow} from '../src/rebirth/shadow-filter.mjs';
import {updateGroundFilter} from '../src/rebirth/ground.mjs';
import {foliageMaterial,needleMargin,primeNeedles,wind} from '../src/rebirth/foliage.mjs';
import {THREE} from '../characters/world-api.mjs';

test('existing clocks see independent controls, only this browser stores them',async()=>{
  const store=new Map(),pacer=new FramePacer();
  globalThis.localStorage={getItem:key=>store.get(key),setItem:(k,v)=>store.set(k,v)};
  try{
    for(const fps of [30,60,0])for(const idle of [true,false])for(const quality of ['high','medium','low']){
      setGraphics('fps',String(fps));setGraphics('idle',idle?'1':'0');setGraphics('quality',quality);
      assert.deepEqual(pacer.settings,{fps,idle});
      assert.equal(graphics.quality,quality);
      assert.equal(detailLevel.value,['high','medium','low'].indexOf(quality));
      assert.equal(store.size,1);
      const reopened=await import('../src/graphics-settings.mjs?'+[fps,idle,quality].join('-'));
      assert.deepEqual(reopened.graphics,graphics);
    }
    store.set('honro-graphics-v1','{');
    const {graphics:defaults}=await import('../src/graphics-settings.mjs?broken');
    assert.deepEqual(defaults,{quality:'high',frames:{fps:0,idle:true}});
    globalThis.matchMedia=()=>({matches:true});
    const phone=await import('../src/graphics-settings.mjs?phone');
    assert.deepEqual(phone.graphics,{quality:'high',frames:{fps:30,idle:true}});
    globalThis.localStorage.setItem=()=>{throw Error('no storage');};
    setGraphics('quality','medium');setGraphics('quality','invalid');
    assert.equal(detailLevel.value,1);
  }finally{delete globalThis.localStorage;delete globalThis.matchMedia;setGraphics('quality','high');setGraphics('idle','1');}
});

test('ground filtering changes in place, once per switch and only on opaque layers',()=>{
  const texture=()=>({value:{anisotropy:8,version:1}});
  const layers={rbLayers:texture(),rbNormals:texture(),rbMask:texture()};
  const calls=[];
  const gl={TEXTURE_2D_ARRAY:35866,getExtension:()=>({TEXTURE_MAX_ANISOTROPY_EXT:34046}),
    texParameterf:(target,key,n)=>calls.push(n)};
  const renderer={getContext:()=>gl,properties:{get:t=>({__webglTexture:t})},
    state:{bindTexture:(target,t)=>assert.ok(t===layers.rbLayers.value||t===layers.rbNormals.value)},
    capabilities:{getMaxAnisotropy:()=>4}};
  try{
    for(const quality of ['high','medium','low','low','high']){
      setGraphics('quality',quality);updateGroundFilter(renderer,layers);
      assert.equal(layers.rbMask.value.anisotropy,8);
      assert.equal(layers.rbLayers.value.version,1);
    }
    assert.deepEqual(calls,[4,4,1,1,4,4]);
    assert.equal(layers.rbNormals.value.anisotropy,8);
    gl.getExtension=()=>null;
    setGraphics('quality','low');updateGroundFilter(renderer,layers);
    assert.equal(calls.length,6);
  }finally{setGraphics('quality','high');}
});

test('the shared filter retains the actual high PCF kernel and live cave beam',async()=>{
  await import('../src/rebirth/act2/cave.mjs');
  const shader={uniforms:{},fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  filterEnvironmentShadow(shader);
  assert.equal(shader.uniforms.rbDetail,detailLevel);
  assert.match(shader.fragmentShader,/rbBeamAt\( shadowCoord/);
  assert.match(shader.fragmentShader,/1\.0 \/ 17\.0/);
  assert.match(shader.fragmentShader,/1\.\/9\./);
});

test('pine culling encloses wind at nonuniform scale and opts out for unknown transforms',()=>{
  const g=new THREE.BufferGeometry();
  g.setAttribute('color',new THREE.Float32BufferAttribute([0,.1,0,0,1.25,0],3));
  const mesh=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial(),1);
  mesh.windMargin=.055;
  const pose=new THREE.Matrix4().makeRotationY(2).scale(new THREE.Vector3(.8,1.7,1));
  mesh.setMatrixAt(0,pose);
  const original=wind.rbWind.value.clone();
  try{
    wind.rbWind.value.set(.6,.8,0,4);
    assert.ok(needleMargin(mesh,0)>.055*4*1.25*1.35*1.7**2/.8**2);
    mesh.matrixWorld.makeScale(2,2,2);
    assert.equal(needleMargin(mesh,0),Infinity);
  }finally{wind.rbWind.value.copy(original);mesh.dispose();g.dispose();mesh.material.dispose();}
});

test('needle depth keeps the same wind, cutout and camera mask and retires with its colour material',()=>{
  const color=foliageMaterial(new THREE.MeshStandardMaterial(),{sway:.055});
  const compile=color.onBeforeCompile;
  color.onBeforeCompile=function(shader){
    compile.call(this,shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','$&\nif(mask)discard;');
  };
  const depth=primeNeedles(color);
  const program=m=>{
    const shader={...THREE.ShaderLib.standard,uniforms:{}};
    m.onBeforeCompile(shader);
    return shader;
  };
  const a=program(color),z=program(depth);
  assert.equal(a.vertexShader,z.vertexShader);
  assert.equal(z.uniforms.rbWind,a.uniforms.rbWind);
  assert.match(z.fragmentShader,/if\(mask\)discard;/);
  assert.equal(a.fragmentShader,z.fragmentShader);
  assert.equal(a.uniforms.rbDepthOnly.value,false);
  assert.equal(z.uniforms.rbDepthOnly.value,true);
  assert.match(z.fragmentShader,/if\(mask\)discard;[\s\S]+if\(rbDepthOnly\)[\s\S]+#include <lights_fragment_begin>/);
  assert.equal(depth.colorWrite,false);
  let draws=0,released=0;
  const renderer={renderBufferDirect(c,s,g,m){assert.equal(m,depth);draws++;}};
  color.onBeforeRender(renderer,{},null,null,{count:1});
  assert.equal(color.depthFunc,THREE.EqualDepth);
  const camera=new THREE.PerspectiveCamera();
  color.onBeforeRender(renderer,{},camera,null,{count:1,boundingSphere:new THREE.Sphere(new THREE.Vector3(0,0,-80),1)});
  assert.equal(color.depthFunc,THREE.LessEqualDepth);
  color.onBeforeRender(renderer,{},null,null,{count:0});
  color.onBeforeRender(renderer,{overrideMaterial:{}},null,null,{count:1});
  assert.equal(draws,1);
  depth.addEventListener('dispose',()=>released++);
  color.dispose();
  assert.equal(released,1);
});
