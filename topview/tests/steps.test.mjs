import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gently,rest,through} from '../src/steps.mjs';
import {drawInParts} from '../src/world3d-renderer.mjs';
import {THREE} from '../characters/world-api.mjs';

const spin=ms=>{const end=performance.now()+ms;while(performance.now()<end);};
function* work(n,each){let sum=0;for(let i=0;i<n;i++){spin(each);sum+=i;yield;}return sum;}

test('work done gently gives the same result and lets a click in between',async()=>{
  assert.equal(through(work(5,0)),10);
  let ticks=0,longest=0,last=performance.now(),on=true;
  const beat=()=>{const now=performance.now();longest=Math.max(longest,now-last);last=now;ticks++;if(on)setTimeout(beat,0);};
  setTimeout(beat,0);
  assert.equal(await gently(work(60,3)),1770);on=false;
  assert(ticks>8,'others had their turn: '+ticks);
  assert(longest<60,'nobody waited long: '+longest);
  await assert.rejects(gently((function*(){yield;throw Error('ground');})()),/ground/);
  await rest();
});

test('the first pictures bring in a few surfaces at a time and leave every layer as it was',async()=>{
  globalThis.document??={hidden:false};
  const world=new THREE.Scene(),meshes=Array.from({length:12},(_,i)=>{
    const mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial());
    mesh.layers.mask=1+(i%3);world.add(mesh);return mesh;
  });
  const before=meshes.map(m=>m.layers.mask),counts=[],shown=()=>meshes.filter(m=>m.layers.mask).length;
  await drawInParts({},world,()=>counts.push(shown()),()=>true);
  assert(counts.length>2&&counts[0]<4&&counts.at(-1)===12,counts.join());
  assert.deepEqual(meshes.map(m=>m.layers.mask),before);
  let left=2;counts.length=0;
  await drawInParts({},world,()=>counts.push(shown()),()=>--left>0);
  assert(counts.at(-1)<12,'a scene that is left is not drawn on');
  assert.deepEqual(meshes.map(m=>m.layers.mask),before);
});
