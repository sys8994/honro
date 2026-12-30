import test from 'node:test';
import assert from 'node:assert/strict';
import {createArtQSkillGlow} from '../src/world3d-artq-effects.mjs';
import {soilSweep} from '../src/world3d-vfx-profile.mjs';
import {THREE} from '../characters/world-api.mjs';

const meshes = effect => {
  const visible=[];
  effect.group.traverseVisible(o=>{if(o.isMesh)visible.push(o);});
  return visible;
};
const count = effect => meshes(effect).length;
const at={x:4,y:7,z:2.09};

test('a pulse fans along the struck dirt slope, in one ordinary dust batch',()=>{
  const face={kind:'ground',material:'dirt',normal:{x:0,y:-.6,z:.8}};
  const hit={worldSurface:face,velocity:{x:-3,y:5,z:-2}};
  const sweep=soilSweep(hit),v=sweep.forward;
  assert.ok(v.x<0&&v.y>0&&v.z>0);
  assert.ok(Math.abs(-.6*v.y+.8*v.z)<1e-6);
  for(const change of [{kind:'water'},{kind:'prop'},{material:'rock'},{material:'grass'},{normal:{x:1,y:0,z:0}}])
    assert.equal(soilSweep({...hit,worldSurface:{...face,...change}}),null);
  assert.equal(soilSweep({...hit,unit:{}}),null);
  assert.equal(soilSweep({...hit,velocity:{x:0,y:6,z:-8}}),null);
  const dust=createArtQSkillGlow('dust',at,null,{radius:.75,seed:2,sweep});
  dust.update(.2,false);
  const [mesh]=meshes(dust);
  assert.equal(count(dust),1);
  assert.equal(mesh.geometry.index.count,24);
  const delta=mesh.getWorldPosition(new THREE.Vector3()).sub(dust.group.position);
  assert.ok(delta.length()>0&&delta.normalize().distanceTo(new THREE.Vector3(v.x,v.z,v.y))<1e-6);
  dust.update(.2,true);
  assert.equal(mesh.position.x,0);
  dust.update(.43,false);
  assert.equal(count(dust),0);
  dust.dispose();
});

test('one depth-tested radial fire asset follows the reported centre and timed phases', ()=>{
  const a=createArtQSkillGlow('fire',at,null,{radius:2.2,seed:1,normal:{x:0,y:0,z:1}});
  const b=createArtQSkillGlow('fire',{...at,z:8},null,{radius:2.2,seed:1,normal:{x:1,y:0,z:0}});
  assert.equal(a.life,1.24);
  assert.deepEqual(a.group.position.toArray(),[4,2.09,7]);
  assert.deepEqual(b.group.position.toArray(),[4,8,7]);
  a.update(.15,false); b.update(.15,false);
  assert.equal(count(a),3);
  const shell=effect=>meshes(effect).find(o=>o.name==='Fire volume');
  assert.equal(shell(a).geometry,shell(b).geometry);
  assert.deepEqual(a.group.quaternion.toArray(),b.group.quaternion.toArray());
  assert.ok(meshes(a).every(o=>o.material.depthTest&&!o.castShadow));
  a.update(.03,false); assert.ok(count(a)>=3);
  a.update(.82,false); assert.equal(shell(a),undefined); assert.ok(count(a)>0);
  a.update(a.life,false); assert.equal(count(a),0);
  a.dispose(); b.dispose();
});

test('lightning holds its exact XYZ segment and ends before ART-Q baseline', ()=>{
  const end={...at,x:6,y:8,z:.74};
  const bolt=createArtQSkillGlow('thunder',at,end,{skill:'M05',seed:2});
  const original=createArtQSkillGlow('thunder',at,end);
  assert.ok(bolt.life<original.life);
  const strike=bolt.group.children[0];
  strike.updateMatrix();
  const tip=new THREE.Vector3(0,3.3,0).applyMatrix4(strike.matrix);
  tip.add(bolt.group.position);
  assert.ok(tip.distanceTo(new THREE.Vector3(end.x,end.z,end.y))<1e-9);
  bolt.dispose(); original.dispose();
});

test('frost has a distinct crystal mesh and expires independently of the contact flicker', ()=>{
  const frost=createArtQSkillGlow('frost',at,null,{radius:2.4,seed:0});
  const contact=createArtQSkillGlow('chip',at,null,{radius:.43,seed:0,tint:'#c2d4da'});
  frost.update(.23,false);contact.update(.12,false);
  assert.ok(count(frost)>count(contact));
  assert.ok(frost.life>contact.life);
  assert.notEqual(meshes(frost).find(o=>o.geometry.getAttribute('drift')).geometry,meshes(contact)[0].geometry);
  frost.dispose();contact.dispose();
});
