import assert from 'node:assert/strict';
import test from 'node:test';
import {THREE as T} from '../characters/world-api.mjs';
import {fieldSun,sunTiles,sunBlend} from '../src/world3d-sun.mjs';

test('both orthographic tiles address the same world and follow a continuous unsnapped centre',()=>{
  const sun=new T.DirectionalLight(),ground=new T.Mesh(new T.BoxGeometry(138,62,96));
  ground.castShadow=true;
  const d=new T.Vector3(.67,.72,-.3).normalize(),s=fieldSun(sun,ground,new T.Group(),2048);
  const point=new T.Vector3(-22,3,7);
  sun.position.copy(sun.target.position).addScaledVector(d,s.distance);
  sun.target.updateMatrixWorld();sun.updateMatrixWorld();
  function sample(i){
    s.project(i);sun.shadow.updateMatrices(sun);
    return point.clone().applyMatrix4(sun.shadow.matrix);
  }
  // Three keeps an uploaded projection for as long as the camera is the same object.
  s.project(0);const wide=sun.shadow.camera;s.project(1);
  assert.notEqual(sun.shadow.camera,wide);
  let last;
  for(let i=0;i<300;i++){
    const foot={x:i*.04,y:8,z:1};
    s.align(d,foot);
    const a=sample(0),b=sample(1);
    assert.ok(Math.abs((b.x-.5)*sunTiles.x+sunTiles.z-a.x)<1e-6);
    assert.ok(Math.abs((b.y-.5)*sunTiles.y+sunTiles.w-a.y)<1e-6);
    assert.ok(Math.abs(a.z-b.z)<1e-6);
    const p=b.clone().sub(new T.Vector3(sunBlend.x,sunBlend.y,0));
    if(last){
      assert.ok(p.distanceTo(last.p)<.04/54+1e-6);
      const dx=(last.b.x-b.x)*2048;
      assert.ok(Math.abs(Math.round(dx)-dx)<1e-6);
      assert.ok(a.equals(last.a));
    }
    last={p,a,b};
    const body=new T.Box3().setFromCenterAndSize(new T.Vector3(foot.x,foot.z,foot.y),new T.Vector3(2,3,2));
    assert.equal(s.casterMask(body),2);
    assert.equal(s.casterMask(body.translate(d.clone().multiplyScalar(30))),2);
    assert.equal(s.casterMask(body.translate(new T.Vector3(0,0,70))),1);
  }
});
