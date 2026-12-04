import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {
  vegetationCoefficients, deformVegetationPoint, deformVegetationBounds, deformVegetationProxy,
  patchVegetationShader,
} from '../src/world3d-vegetation-deform.mjs';

const point=(x,y,z)=>new THREE.Vector3(x,y,z);
const degrees=[0,20,35,50,70,90];
const contact=(angle)=>{
  const radians=angle*Math.PI/180;
  return {x:Math.sin(radians),y:0,z:Math.cos(radians)};
};

test('shape strength zero preserves old geometry and keeps colour independent',()=>{
  const p=point(-.08,2.6,.38);
  for(const kind of ['pine','rock','shrub']){
    assert.equal(vegetationCoefficients(kind,{}),null);
    const coeff=vegetationCoefficients(kind,{variation:{strength:0,parameters:{
      bend:1,spread:1,crown:1,form:1,tint:-.45,
    }}});
    assert.deepEqual(coeff.contact,[0,0,0,-.45]);
    assert.deepEqual(deformVegetationPoint(p,coeff),p);
  }
});

test('pine roots follow the support plane and the upper trunk returns to world up',()=>{
  for(const angle of degrees){
    const normal=contact(angle),worldNormal=point(normal.x,normal.z,normal.y),yaw=.63;
    const coeff=vegetationCoefficients('pine',{vegetationPose:{normal}},yaw);
    const world=new THREE.Matrix4().makeRotationY(yaw);
    const orientation=(at)=>deformVegetationProxy(new THREE.Matrix4().setPosition(at),coeff);
    const root=deformVegetationPoint(point(0,0,0),coeff);
    assert.ok(root.length()<1e-8);
    for(const p of [point(.31,0,0),point(0,0,-.29)]){
      const inPlane=deformVegetationPoint(p,coeff).applyMatrix4(world);
      assert.ok(Math.abs(worldNormal.dot(inPlane))<1e-6);
    }
    const baseTangent=point().setFromMatrixColumn(orientation(root),1).applyMatrix4(world).normalize();
    assert.ok(baseTangent.distanceTo(worldNormal)<1e-5,`${angle}° base axis`);
    const upperTangent=point().setFromMatrixColumn(orientation(point(0,3,0)),1).normalize();
    assert.ok(upperTangent.distanceTo(point(0,1,0))<1e-5,`${angle}° upper axis`);
  }
});

test('extra trunk length keeps roots, branch widths, and the upper canopy shape',()=>{
  const row={vegetationPose:{normal:contact(50)},variation:{strength:.6,parameters:{bend:.7,spread:.3,crown:.2}}};
  const normal=vegetationCoefficients('pine',row,.63);
  const taller=vegetationCoefficients('pine',{...row,trunkExtension:1.35},.63);
  const check=p=>{
    const before=deformVegetationPoint(p,normal),after=deformVegetationPoint(p,taller);
    assert.deepEqual([after.x,after.z],[before.x,before.z]);
    return after.y-before.y;
  };
  assert.equal(check(point(.25,0,-.2)),0);
  const rise=check(point(.25,1.5,-.2));
  assert(rise>0&&rise<1.35);
  assert(Math.abs(check(point(1,4,-.7))-1.35)<1e-8);
  const vertices=pinePositions(0),box=new THREE.Box3().setFromPoints(vertices);
  const envelope=deformVegetationBounds(box,taller);
  assert(vertices.every(p=>envelope.containsPoint(deformVegetationPoint(p,taller))));
});

function pinePositions(tier){
  const bytes=readFileSync(new URL(`../assets/world3d/props/pine-veg-lod${tier}.glb`,import.meta.url));
  const length=bytes.readUInt32LE(12);
  const {meshes,accessors,bufferViews}=JSON.parse(bytes.toString('utf8',20,20+length));
  return meshes.flatMap(({primitives})=>primitives.flatMap(({attributes})=>{
    const a=accessors[attributes.POSITION],view=bufferViews[a.bufferView];
    const start=28+length+(view.byteOffset??0)+(a.byteOffset??0);
    return Array.from({length:a.count},(_,i)=>{
      const offset=start+i*(view.byteStride??12);
      return point(bytes.readFloatLE(offset),bytes.readFloatLE(offset+4),bytes.readFloatLE(offset+8));
    });
  }));
}

test('deformed pine source geometry fits the render bounds and clears the wall above its roots',()=>{
  for(const tier of [0,1,2,3]){
    const points=pinePositions(tier),base=new THREE.Box3().setFromPoints(points);
    for(const angle of degrees){
      const normal=contact(angle),worldNormal=point(normal.x,normal.z,normal.y);
      for(const yaw of [0,.66,1.31,2.39,3.14,3.83,4.92,5.70]){
        const world=new THREE.Matrix4().makeRotationY(yaw);
        for(const strength of [0,.35,1]){
          const variation={strength,parameters:{bend:-1,spread:1,crown:1,form:1}};
          const coeff=vegetationCoefficients('pine',{vegetationPose:{normal},variation},yaw);
          const envelope=deformVegetationBounds(base,coeff),deformed=point();
          for(const p of points){
            deformVegetationPoint(p,coeff,deformed);
            assert.ok(envelope.containsPoint(deformed),`${angle}° bounds at LOD${tier}`);
            // The far card corners include transparent padding beyond the tree.
            if(tier<3&&p.y>1.96){
              assert.ok(deformed.applyMatrix4(world).dot(worldNormal)>.045,
                `${angle}° crown clearance at LOD${tier}`);
            }
          }
        }
      }
    }
  }
  const heights=new Set(pinePositions(3).map(p=>p.y.toFixed(3)));
  for(const height of ['0.000','0.550','1.450','2.190'])assert.ok(heights.has(height));
});

test('colour and shadow share the position field with a single main-pass evaluation',()=>{
  const stub={vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  patchVegetationShader(stub,'pine');
  assert.match(stub.vertexShader,/vec3 vegPoint=honroVegFrame\(position,vegJ\)/);
  assert.match(stub.vertexShader,/transformed=vegPoint/);
  assert.match(stub.vertexShader,/cross\(vegJ\[1\],vegJ\[2\]\)/);
  const depth={vertexShader:THREE.ShaderLib.depth.vertexShader,fragmentShader:THREE.ShaderLib.depth.fragmentShader};
  patchVegetationShader(depth,'pine',{tint:false});
  assert.match(depth.vertexShader,/transformed=honroVegFrame\(transformed,vegPositionJ\)/);
  assert.doesNotMatch(depth.fragmentShader,/vHonroVegTint/);
});
