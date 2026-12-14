import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {cloneSkeleton,GLTFLoader,MeshoptDecoder,THREE} from '../characters/world-api.mjs';
import {SignatureArms,dressSignatureArms} from '../src/signature-arms.mjs';
import {shapeHwigyeomBlade} from '../src/hwigyeom-blade.mjs';
import {dressDamheoStaff} from '../src/damheo-staff.mjs';

// SIGNATURE ARMS (WORLD_3D_SIGNATURE_ARMS_PLAN): worn pieces ride the real
// bones; the per-actor light follows the real charge, lets go only on a cast,
// and never leaks between actors.
const assets=new URL('../assets/characters3d/',import.meta.url);
async function hero(kind){
  const bytes=await readFile(new URL(kind+'.glb',assets));
  const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(()=>({name:'HeadlessTextures',loadTexture:()=>Promise.resolve(new THREE.Texture())}))
    .parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  if(kind==='hwigyeom')shapeHwigyeomBlade(model.scene);
  if(kind==='damheo')dressDamheoStaff(model.scene);
  return model.scene;
}
const pieces=scene=>{const out=[];scene.traverse(o=>{if(o.isMesh&&o.name.startsWith('Signature'))out.push(o);});return out;};
const mounts={
  seolo:{SignatureSeoloBands:'Bow',SignatureSeoloBracer:'lowerarm_l',SignatureSeoloThumbRing:'thumb_02_r',SignatureSeoloKnotJade:'SignatureSeoloKnotSwing'},
  damheo:{SignatureDamheoStaffBand:'Held',SignatureDamheoGourdStopper:'Gourd',SignatureDamheoGourdSeal:'Gourd',SignatureDamheoStakeRing:'Totem'},
  hwigyeom:{SignatureHwigyeomGuardRim:'Sword',SignatureHwigyeomGripWrap:'Sword',SignatureHwigyeomInscription:'Sword',SignatureHwigyeomKnotCord:'SignatureHwigyeomKnotSwing'},
  sodan:{SignatureSodanBracelet:'hand_r',SignatureSodanDisc:'SignatureSodanDiscSwing',SignatureSodanBellBand:'Held',SignatureSodanTasselCord:'SignatureSodanTasselSwing'},
};
const scenes={};
for(const kind of Object.keys(mounts)){scenes[kind]=await hero(kind);dressSignatureArms(scenes[kind],kind);}

test('each hero wears its pieces on the real bones, once',()=>{
  for(const [kind,expected] of Object.entries(mounts)){
    const scene=scenes[kind],found=pieces(scene);
    for(const [name,parent] of Object.entries(expected)){
      const mesh=scene.getObjectByName(name);
      assert.ok(mesh,`${kind} ${name}`);
      assert.equal(mesh.parent.name,parent,`${name} rides ${parent}`);
    }
    // Small: a few draw calls and a few thousand triangles at most.
    assert.ok(found.length<=8,`${kind} ${found.length} pieces`);
    const triangles=found.reduce((n,m)=>n+m.geometry.index.count/3,0);
    assert.ok(triangles<3000,`${kind} ${triangles} triangles`);
    dressSignatureArms(scene,kind);
    assert.equal(pieces(scene).length,found.length,'idempotent');
  }
});

test('pieces stay small and close to the hand or weapon they dress',()=>{
  for(const [kind,scene] of Object.entries(scenes)){
    for(const mesh of pieces(scene)){
      mesh.geometry.computeBoundingSphere();
      const sphere=mesh.geometry.boundingSphere;
      // The bow's inlay runs down both limbs; everything else is a hand's width.
      assert.ok(sphere.radius<(mesh.parent.name==='Bow'?.25:.10),`${mesh.name} radius ${sphere.radius}`);
      assert.ok(sphere.center.length()<.35,`${mesh.name} sits ${sphere.center.length()} m from its mount`);
    }
  }
});

function actor(kind){
  const rig=cloneSkeleton(scenes[kind]),root=new THREE.Group(),group=new THREE.Group();
  root.add(rig);group.add(root);
  return {kind,rig,root};
}
const state=(extra)=>({skill:null,branch:0,stance:'normal',aiming:false,power:null,cast:false,wave:false,arrow:true,...extra});

test('the light follows the real charge; a cast lets it go, a cancel only fades',()=>{
  for(const [kind,skill,branch,extra] of [['seolo','A05',3,{}],['damheo','M06',1,{}],['hwigyeom','S09',3,{wave:true}],['sodan','O06',2,{}]]){
    const entry=actor(kind),arms=new SignatureArms(entry);
    for(let i=0;i<30;i++)arms.update(state({skill,branch,aiming:true,power:.8,...extra}),1/30,i/30,false);
    assert.ok(arms.light>.6,`${kind} charges to ${arms.light}`);
    // Cancel: the charge stops and no cast follows.
    for(let i=0;i<30;i++)arms.update(state({skill,branch,aiming:false,...extra}),1/30,1+i/30,false);
    assert.equal(arms.release,0,`${kind} cancel lets nothing go`);
    assert.ok(arms.light<.05,`${kind} fades after cancel`);
    // Release: the charge ends and the cast plays.
    for(let i=0;i<30;i++)arms.update(state({skill,branch,aiming:true,power:.8,...extra}),1/30,2+i/30,false);
    arms.update(state({skill,branch,aiming:false,cast:true,...extra}),1/30,3,false);
    assert.ok(arms.release>.9,`${kind} release`);
    for(let i=0;i<30;i++)arms.update(state({skill,branch,...extra}),1/30,3+i/30,false);
    assert.equal(arms.release,0,`${kind} release decays`);
    arms.dispose();
    entry.rig.traverse(node=>assert.ok(!/Glow|Thread|SignatureSeoloTip|SignatureDamheoGrain/.test(node.name),`${kind} disposed ${node.name}`));
  }
});

test('two actors never share the light they carry',()=>{
  const a=new SignatureArms(actor('hwigyeom')),b=new SignatureArms(actor('hwigyeom'));
  assert.notEqual(a.carveGlow.material,b.carveGlow.material);
  for(let i=0;i<20;i++)a.update(state({skill:'S09',aiming:true,power:1,wave:true}),1/30,i/30,false);
  b.update(state({skill:'S09'}),1/30,0,false);
  assert.ok(a.carveGlow.material.uniforms.uAlpha.value>.3);
  assert.equal(b.carveGlow.visible,false);
  a.dispose();b.dispose();
});

test('hanging knots swing within reach, settle, and sit still in reduced motion',()=>{
  const entry=actor('seolo'),arms=new SignatureArms(entry);
  const pivot=entry.rig.getObjectByName('SignatureSeoloKnotSwing');
  arms.update(state(),1/60,0,false);
  arms.kick({branch:3});
  let turned=0;
  for(let i=0;i<20;i++){arms.update(state(),1/60,i/60,false);turned=Math.max(turned,pivot.quaternion.angleTo(new THREE.Quaternion()));}
  assert.ok(turned>.05,'the release swings the knot');
  for(let i=0;i<240;i++)arms.update(state(),1/60,i/60,false);
  const rest=pivot.quaternion.clone();
  arms.update(state(),1/60,5,false);
  assert.ok(rest.angleTo(pivot.quaternion)<.01,'settled');
  // A huge frame gap or reduced motion never flings it.
  arms.kick({branch:3});
  arms.update(state(),5,6,true);
  assert.ok(Number.isFinite(pivot.quaternion.x)&&pivot.quaternion.angleTo(rest)<.05);
  arms.dispose();
});
