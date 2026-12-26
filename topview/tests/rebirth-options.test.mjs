import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fieldPreview,sharedGraphics,textureScale} from '../src/rebirth/options.mjs';

test('Radeon 780M is diagnosed on the active game context without reducing textures',()=>{
  const gl={
    RENDERER:0x1f01,
    getExtension:name=>name==='WEBGL_debug_renderer_info'?{UNMASKED_RENDERER_WEBGL:0x9246}:null,
    getParameter:id=>id===0x9246?'ANGLE (AMD, AMD Radeon 780M Graphics (0x00001900) Direct3D11 vs_5_0 ps_5_0, D3D11)':'WebKit WebGL',
  };
  assert.equal(sharedGraphics(gl),true);
  assert.equal(textureScale(),1);
  assert.equal(sharedGraphics({...gl,getParameter:()=> 'AMD Radeon RX 7800 XT'}),false);
  assert.equal(sharedGraphics({...gl,getExtension:()=>null}),false);
  assert.equal(textureScale(),1);
});

test('texture reduction requires an explicit preview override',t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'location');
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'location',previous);
    else delete globalThis.location;
  });
  globalThis.location=new URL('https://example.invalid/#rbscale=1&msaa=0');
  assert.equal(textureScale(),1);
  globalThis.location.hash+='&tex=0.5';
  assert.equal(textureScale(),.5);
});

test('field picker and field eviction use the same isolated G1 preview IDs',()=>{
  for(const id of ['genesis-g1','genesis-g1-core','genesis-g1-journey','genesis-g0-20261223','rebirth-r3-20261223'])
    assert.equal(fieldPreview(id),true);
  for(const id of [undefined,'','genesis-g10','x-genesis-g1'])assert.equal(fieldPreview(id),false);
});
