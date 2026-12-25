import assert from 'node:assert/strict';
import test from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {copyGrass} from '../src/rebirth/cover.mjs';

test('only omit collapsed patches, preserving order, tight capacity and all matrix bits',()=>{
  const source=new Float32Array(6*16),dest=new Float32Array(7*16).fill(-1);
  const eye=new THREE.Vector3(3,8,-6);
  for(const [i,d] of [52,52.04,52.1,-12,-53,2].entries()){
    new THREE.Matrix4().makeRotationY(i*.12).setPosition(3,8+d,-6).toArray(source,i*16);
  }
  const row=i=>source.subarray(i*16,i*16+16);
  // The last visible root was already over the original draw budget.
  assert.equal(copyGrass(dest,16,source,5,eye),3);
  assert.deepEqual([...dest.subarray(16,64)],[...row(0),...row(1),...row(3)]);
  assert.ok(dest.subarray(0,16).every(x=>x===-1)&&dest.subarray(64).every(x=>x===-1));
  eye.y+=1;
  assert.equal(copyGrass(dest,0,source,5,eye),4);
  assert.deepEqual(dest.subarray(0,64),source.subarray(0,64));
});
