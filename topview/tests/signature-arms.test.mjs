import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {cloneSkeleton,GLTFLoader,MeshoptDecoder,THREE} from '../characters/world-api.mjs';
import {SignatureArms,dressSignatureArms,signatureLooks,lookSlots,resolveLook,paperHold} from '../src/signature-arms.mjs';
import {shapeHwigyeomBlade} from '../src/hwigyeom-blade.mjs';
import {dressDamheoStaff,staffHeadLine} from '../src/damheo-staff.mjs';

// SIGNATURE ARMS (R1 plan, R2 plan WORLD_3D_SIGNATURE_ARMS_R2_PLAN): worn pieces ride the real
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
  hwigyeom:{SignatureHwigyeomGuardRim:'Sword',SignatureHwigyeomGripWrap:'Sword',SignatureHwigyeomInlay:'Sword',SignatureHwigyeomKnotCord:'SignatureHwigyeomKnotSwing'},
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
    assert.ok(triangles<3500,`${kind} ${triangles} triangles`);
    dressSignatureArms(scene,kind);
    assert.equal(pieces(scene).length,found.length,'idempotent');
  }
});

test('pieces stay small and close to the hand or weapon they dress',()=>{
  for(const [kind,scene] of Object.entries(scenes)){
    for(const mesh of pieces(scene)){
      mesh.geometry.computeBoundingSphere();
      const sphere=mesh.geometry.boundingSphere;
      // The bow's inlay and the blade's star inlay run long; everything else is a hand's width.
      assert.ok(sphere.radius<(mesh.parent.name==='Bow'||mesh.name==='SignatureHwigyeomInlay'?.30:.10),`${mesh.name} radius ${sphere.radius}`);
      assert.ok(sphere.center.length()<(mesh.name==='SignatureHwigyeomInlay'?.45:.35),`${mesh.name} sits ${sphere.center.length()} m from its mount`);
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
  assert.notEqual(a.inlayGlow.material,b.inlayGlow.material);
  for(let i=0;i<20;i++)a.update(state({skill:'S09',aiming:true,power:1,wave:true}),1/30,i/30,false);
  b.update(state({skill:'S09'}),1/30,0,false);
  assert.ok(a.inlayGlow.material.uniforms.uAlpha.value>.3);
  assert.equal(b.inlayGlow.visible,false);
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

test('R2 relics: no 守心 line, a long inlay on both flats, a crown without coil or ring',()=>{
  const sword=scenes.hwigyeom;
  assert.equal(sword.getObjectByName('SignatureHwigyeomInscription'),undefined);
  const inlay=sword.getObjectByName('SignatureHwigyeomInlay');
  inlay.geometry.computeBoundingBox();
  const {min,max}=inlay.geometry.boundingBox;
  // ~.55 m of a .82 m blade (60–75%), both flats (z either side of the steel).
  const blade=.905-.087,span=max.y-min.y;
  assert.ok(span/blade>.6&&span/blade<.75,`inlay covers ${(span/blade*100).toFixed(0)}%`);
  assert.ok(min.z<0&&max.z>0,'both flats');
  assert.ok(max.z<.007&&min.z>-.007,'laid on the steel, not floating');
  // The staff's crown ends near the release socket and never turns back on itself.
  const head=staffHeadLine();
  const end=head.at(-1),fork=[.096,.49,-.003];
  for(let i=1;i<head.length;i++)assert.ok(head[i][0]>head[i-1][0],'the crown leans one way');
  const nearest=Math.min(...head.map(p=>Math.hypot(p[0]-fork[0],p[1]-fork[1],p[2]-fork[2])-p[3]));
  assert.ok(nearest<.006,`StaffFork sits on the wood (${(nearest*1000).toFixed(1)} mm)`);
  assert.ok(end[1]<.56,'no tall Y-shaped fork');
  // The talisman moves to the fingers; its cast socket stays.
  const paper=scenes.sodan.getObjectByName('Paper');
  assert.deepEqual(paper.position.toArray().map(v=>+v.toFixed(4)),paperHold.position);
  assert.equal(paper.parent.name,'PaperCast');
});

test('looks: one path wears, swaps and clears a look; unknown or foreign keys fall back to base',()=>{
  for(const kind of Object.keys(lookSlots)){
    const keys=Object.keys(signatureLooks).filter(k=>signatureLooks[k].kind===kind);
    assert.ok(keys.includes(kind+'.base'),kind+' base');
    const extended=keys.filter(k=>!k.endsWith('.base'));
    assert.ok(extended.length>=1,kind+' has a working extended look');
    for(const key of extended)for(const slot of Object.keys(signatureLooks[key].pieces))assert.ok(lookSlots[kind][slot],`${key} uses ${kind}'s own slot ${slot}`);
    assert.equal(resolveLook(kind,undefined),kind+'.base');
    assert.equal(resolveLook(kind,'item_9999'),kind+'.base');
    const foreign=Object.keys(signatureLooks).find(k=>signatureLooks[k].kind!==kind&&!k.endsWith('.base'));
    assert.equal(resolveLook(kind,foreign),kind+'.base');

    const entry=actor(kind),arms=new SignatureArms(entry);
    const visible=()=>{let n=0;entry.rig.traverse(o=>{if(o.isMesh&&/^Signature/.test(o.name)&&!/Glow|Tip|Thread|Grain/.test(o.name)){let v=true;for(let p=o;p;p=p.parent)v&&=p.visible;n+=v;}});return n;};
    const children=()=>{let n=0;entry.rig.traverse(()=>n++);return n;};
    const base=visible(),nodes=children(),swings=arms.swings.length;
    // Bones and sockets: a look never moves them.
    const sockets=[];entry.rig.traverse(o=>{if(o.isBone)sockets.push([o,o.position.clone(),o.quaternion.clone()]);});
    const key=extended[0];
    assert.equal(arms.setLook(key),key);
    assert.ok(visible()>base-2,'pieces added');
    const worn=children();
    assert.equal(arms.setLook(key),key);
    assert.equal(children(),worn,'wearing twice adds nothing');
    for(let i=0;i<30;i++)arms.update(state({skill:null,aiming:true,power:.6}),1/30,i/30,false);
    for(const [o,p,q] of sockets){assert.ok(o.position.equals(p),o.name);assert.ok(o.quaternion.equals(q),o.name);}
    // A second actor of the same kind stays in its base look.
    const other=actor(kind),otherArms=new SignatureArms(other);
    let leaked=0;other.rig.traverse(o=>{if(o.userData.signatureLook)leaked++;});
    assert.equal(leaked,0,'looks are per actor');
    otherArms.dispose();
    assert.equal(arms.setLook('nonsense'),kind+'.base');
    assert.equal(children(),nodes,'clearing removes every added node');
    assert.equal(visible(),base,'the default pieces come back');
    assert.equal(arms.swings.length,swings);
    arms.setLook(key);arms.dispose();
    let left=0;entry.rig.traverse(o=>{if(o.userData.signatureLook)left++;});
    assert.equal(left,0,'dispose clears the look');
    assert.equal(visible(),base,'and restores the default pieces');
  }
});

test('a look tints the art only: the same input gives the same state either way',()=>{
  const run=look=>{
    const entry=actor('hwigyeom'),arms=new SignatureArms(entry,look);
    const trace=[];
    for(let i=0;i<40;i++){arms.update(state({skill:'S09',aiming:i<30,power:i<30?.8:null,cast:i===31,wave:true}),1/30,i/30,false);trace.push([+arms.light.toFixed(6),+arms.release.toFixed(6)]);}
    const color=arms.inlayGlow.material.uniforms.uColor.value.getHexString();
    arms.dispose();
    return {trace,color};
  };
  const base=run(null),polestar=run('hwigyeom.polestar');
  assert.deepEqual(polestar.trace,base.trace,'charge and release timing unchanged');
  assert.notEqual(polestar.color,base.color,'the profile changes the inlay light');
});

test('Sodan: the thread runs bracelet → fingers → the summoning palm, never back to its middle',()=>{
  const entry=actor('sodan'),arms=new SignatureArms(entry);
  for(let i=0;i<20;i++)arms.update(state({skill:'O11',aiming:true,power:.8}),1/30,i/30,false);
  const [a,m,b]=arms.route;
  const target=entry.rig.getObjectByName('SpiritPalm').getWorldPosition(new THREE.Vector3());
  entry.root.parent.worldToLocal(target);
  assert.ok(b.distanceTo(target)<1e-6,'ends at the palm');
  assert.ok(a.distanceTo(b)>m.distanceTo(b),'the middle point lies between');
  arms.dispose();
});
