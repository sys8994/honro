import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {THREE} from '../characters/world-api.mjs';
import {createCover,loadModels,releasePictures} from '../src/rebirth/cover.mjs';
import {wind} from '../src/rebirth/foliage.mjs';
import {grassKinds,grassPatch} from '../src/rebirth/grass.mjs';

test('embedded bitmap recovery is bounded and eviction closes only owned images',async t=>{
  const native=fetch,images=[];
  t.mock.method(globalThis,'fetch',(request,...args)=>{
    const url=request.url??request;
    return url.startsWith('file:')?readFile(new URL(url)).then(bytes=>new Response(bytes)):native(request,...args);
  });
  let failures=3,calls=0;
  for(const [key,value] of Object.entries({self:globalThis,ProgressEvent:class {},createImageBitmap:async()=>{
    calls++;
    if(failures-->0)throw Error('bitmap pressure');
    const image={width:512,closed:0,close(){this.closed++;}};
    images.push(image);return image;
  }})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key]);
    Object.defineProperty(globalThis,key,{value,configurable:true});
  }
  const first=await loadModels('ground/cover.glb'),count=images.length;
  assert.ok(count>=3);
  assert.equal(calls,count+3);
  const next=await loadModels('ground/cover.glb');
  releasePictures([first,first]);
  assert.equal(images.length,2*count);
  assert.ok(images.every((image,i)=>image.closed===(i<count?1:0)));
  releasePictures([next]);
  failures=Infinity;calls=0;
  t.mock.method(console,'error',message=>assert.match(message,/Couldn't load texture/));
  await assert.rejects(loadModels('ground/cover.glb'),/bitmap pressure/);
  assert.equal(calls,2*count);
});

test('far grass keeps each tip and every rooted plant when the bend is simplified',()=>{
  for(const kind of grassKinds){
    const g=grassPatch(kind,1,1),index=g.index.array,full=g.drawRange.count;
    for(const q of [1,2,0]){
      g.userData.detail(q);
      const {start,count}=g.drawRange;
      assert.equal(count,full*(3-q)/3);
      const tips=new Set(index.subarray(start,start+count));
      for(let i=8;i<full;i+=9)assert.ok(tips.has(index[i]));
    }
    g.dispose();
  }
});

test('both tiers of every blade patch fit the conservative root envelope',()=>{
  const point=new THREE.Vector3();
  for(const kind of grassKinds)for(const tier of [0,1])for(const variant of [0,1,2]){
    const g=grassPatch(kind,tier,variant),positions=g.attributes.position;
    for(let i=0;i<positions.count;i++){
      assert.ok(g.boundingSphere.containsPoint(point.fromBufferAttribute(positions,i)));
    }
    g.dispose();
  }
});

test('a turning lens preserves in-frame roots, LOD, upload contents and the still-view cache',()=>{
  const ground={play:[-7,-7,7,7],height:()=>0,normalAt:(x,z,n)=>n.set(0,1,0),
    soil:()=>0,stone:()=>0,damp:()=>0,open:()=>1,crop:()=>null,road:()=>4,free:()=>1,wild:()=>0};
  const field=()=>createCover(new Map(),ground,{}, {collision:{sampleSupport:()=>({kind:'ground'})}});
  const reference=field(),test=field(),lens=new THREE.PerspectiveCamera(42,1,.08,45);
  const view=new THREE.Frustum(),clip=new THREE.Matrix4(),root=new THREE.Vector3();
  const initial=wind.rbWind.value.w;
  let culled=0,checked=0;
  const mirrors=test.group.children.map(m=>m.instanceMatrix.array.slice());
  try{
    for(let step=0;step<12;step++){
      lens.position.set(0,1.6,4);
      lens.lookAt(Math.sin(step*.25)*5,0,4-Math.cos(step*.25)*5);
      lens.updateMatrixWorld();
      view.setFromProjectionMatrix(clip.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
      // An envelope larger than the field leaves the old per-cell selection intact.
      wind.rbWind.value.w=100;
      reference.update(lens);
      wind.rbWind.value.w=1;
      test.update(lens);
      for(const [i,mesh] of test.group.children.entries()){
        const attr=mesh.instanceMatrix,version=attr.version,copy=mirrors[i];
        for(const {start,count} of attr.updateRanges)copy.set(attr.array.subarray(start,start+count),start);
        attr.clearUpdateRanges();
        assert.deepEqual(copy.subarray(0,mesh.count*16),attr.array.subarray(0,mesh.count*16));
        const before=reference.group.children[i],data=before.instanceMatrix.array;
        culled+=before.count-mesh.count;
        let next=0;
        for(let j=0;j<before.count;j++){
          root.fromArray(data,j*16+12);
          if(next<mesh.count&&root.x===copy[next*16+12]&&root.z===copy[next*16+14]){
            assert.deepEqual(copy.subarray(next*16,next*16+16),data.subarray(j*16,j*16+16));
            next++;
          }else assert.ok(!view.containsPoint(root));
          checked++;
        }
        assert.equal(next,mesh.count);
        test.update(lens);
        assert.equal(attr.version,version);
      }
    }
    assert.ok(culled>0&&checked>culled);
  }finally{
    wind.rbWind.value.w=initial;
    test.dispose();reference.dispose();
  }
});
