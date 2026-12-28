import {test} from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../characters/world-api.mjs';
import {createCover} from '../src/rebirth/cover.mjs';
import {graphics} from '../src/graphics-settings.mjs';
import {wind} from '../src/rebirth/foliage.mjs';
import {grassKinds,grassPatch} from '../src/rebirth/grass.mjs';

test('both tiers of every blade patch fit the conservative root envelope',()=>{
  const point=new THREE.Vector3();
  for(const kind of grassKinds)for(const tier of [0,1,2])for(const variant of [0,1,2]){
    const g=grassPatch(kind,tier,variant),positions=g.attributes.position;
    for(let i=0;i<positions.count;i++){
      assert.ok(g.boundingSphere.containsPoint(point.fromBufferAttribute(positions,i)));
    }
    g.dispose();
  }
});

test('distant grass on low keeps every root and tip, the coverage and the same horizon',()=>{
  const area=g=>{
    const p=g.attributes.position,[a,b,c]=[0,1,2].map(()=>new THREE.Vector3());let sum=0;
    for(let i=0;i<g.index.count;i+=3){[a,b,c].forEach((v,k)=>v.fromBufferAttribute(p,g.index.getX(i+k)));sum+=b.sub(a).cross(c.sub(a)).length()/2;}
    return sum;
  };
  for(const kind of grassKinds){
    const bent=grassPatch(kind,1,0),plain=grassPatch(kind,2,0),p=bent.attributes.position,q=plain.attributes.position;
    assert.equal(plain.index.count*3,bent.index.count);
    for(let i=0;i<p.count;i+=5){
      assert.deepEqual([q.getX(i+4),q.getY(i+4),q.getZ(i+4)],[p.getX(i+4),p.getY(i+4),p.getZ(i+4)]);
      assert.ok(Math.abs(q.getX(i)+q.getX(i+1)-p.getX(i)-p.getX(i+1))<1e-5);
    }
    assert.ok(Math.abs(area(plain)/area(bent)-1)<.12,`${kind} ${area(plain)/area(bent)}`);
    bent.dispose();plain.dispose();
  }
  const ground={play:[-40,-40,40,40],height:()=>0,normalAt:(x,z,n)=>n.set(0,1,0),
    soil:()=>0,stone:()=>0,damp:()=>0,open:()=>1,crop:()=>null,road:()=>4,free:()=>1,wild:()=>0};
  const cover=createCover(new Map(),ground,{},{collision:{sampleSupport:()=>({kind:'ground'})}});
  const lens=new THREE.PerspectiveCamera(50,2,.08,200),quality=graphics.quality;
  lens.position.set(0,1.6,38);lens.lookAt(0,1,0);lens.updateMatrixWorld();
  const roots=()=>{
    const out=[];let triangles=0;
    for(const m of cover.group.children){
      triangles+=m.count*m.geometry.index.count/3;
      for(let i=0;i<m.count;i++)out.push([12,14].map(k=>m.instanceMatrix.array[i*16+k].toFixed(3)).join()+m.name);
    }
    return {out:out.sort(),triangles};
  };
  try{
    graphics.quality='high';cover.update(lens);const high=roots();
    graphics.quality='low';cover.update(lens);const low=roots();
    assert.deepEqual(low.out,high.out);
    assert.ok(low.triangles<high.triangles*.75);
    graphics.quality='high';cover.update(lens);assert.deepEqual(roots(),high);
  }finally{graphics.quality=quality;cover.dispose();}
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
