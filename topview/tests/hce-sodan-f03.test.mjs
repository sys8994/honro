import assert from 'node:assert/strict';
import {test} from 'node:test';
import {materializeR3,R3_DERIVED_HASH} from '../face-editor/sodan-surface-r3.mjs';
import {softenSodanSkin,SOFT_TONE_HASH} from '../face-editor/sodan-skin-tone.mjs';
import {regenerateR3} from '../../tools/character-pipeline/refine-sodan-surface-r3.mjs';
import {F03_ID,F03_HASH,F03_R6_ID,F03_R6_HASH,F03_FACE,F03_CONTROLS,makeF03Warp,deformF03,verifyF03Triangles,readF03Glb,bakeF03Glb,neutralSodanGlb} from '../face-editor/sodan-f03.mjs';
import {f03CharacterEditor} from '../face-editor/sodan-f03-view.mjs';
import {localBasis,localCandidate,loadGeometry,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {newSession,zeroParameters,commitParameters,validateSession,bundleOf,validateBundle} from '../face-editor/state.mjs';
import {THREE} from '../characters/world-api.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {heroes} from '../face-editor/catalog.mjs';

const candidate=await localCandidate('sodan');
const rawAsset=await read('topview/face-editor/'+candidate.asset);
const asset=Buffer.from(materializeR3(rawAsset));
const original=readF03Glb(asset);
const basis=await localBasis('sodan');
const profile={faceWidth:-.5,browAngle:.25,mouthDepth:-.4};

test('corrected base and original R6 have separate immutable identities; zero keeps the base',async()=>{
  assert.equal(candidate.id,F03_ID);
  assert.equal(sha256(rawAsset),F03_HASH);
  assert.equal(sha256(asset),R3_DERIVED_HASH);
  assert.deepEqual(rawAsset,await read(candidate.source));
  assert.equal(basis.f03,true);
  assert.equal(basis.userDefault,true);
  assert.equal(basis.v7,false);
  assert.equal(basis.controls.length,31);
  assert.ok(Object.values(newSession(basis,1).parameters).every(v=>v===0));
  assert.equal(bakeF03Glb(asset,zeroParameters(basis)),asset);
  assert.equal(original.document.animations.length,52);
  assert.equal(original.document.skins[0].joints.length,67);
  assert.equal(original.document.meshes.length,30);
  const old=await localCandidate('sodan',{mode:'r6'});
  assert.equal(old.id,F03_R6_ID);
  assert.equal(sha256(await read('topview/face-editor/'+old.asset)),F03_R6_HASH);
  assert.equal((await localBasis('sodan',{mode:'r6'})).basisHash,'b0eab245b4f463de7d4c3dac282992f593c325f697bd38efb26cba33f9208c3b');
  assert.equal((await localCandidate('sodan',{mode:'v7'})).id,'sodan-v7-bind-r4');
  assert.equal((await localCandidate('sodan',{legacy:true})).id,'sodan-surface-continuity-r3');
});

test('all face controls act on real geometry and preserve the joined boundary',()=>{
  const p=original.floats(original.primitive.attributes.POSITION).values;
  const n=original.floats(original.primitive.attributes.NORMAL).values;
  const indices=original.indices(original.primitive.indices);
  // Discover shared material/mesh boundary vertices from the shipped asset,
  // rather than testing an implementation-specific face mask.
  const key=(values,i)=>[values[i],values[i+1],values[i+2]].join(',');
  const protectedPoints=new Set();
  for(const mesh of original.document.meshes)for(const primitive of mesh.primitives){
    if(primitive===original.primitive)continue;
    const values=original.floats(primitive.attributes.POSITION).values;
    for(let i=0;i<values.length;i+=3)protectedPoints.add(key(values,i));
  }
  const shared=[];
  for(let i=0;i<p.length;i+=3)if(protectedPoints.has(key(p,i)))shared.push(i);
  assert.ok(shared.length>0);
  for(const {id} of F03_CONTROLS)for(const value of [-1,1]){
    const result=deformF03(p,n,makeF03Warp({[id]:value}));
    assert.ok(result.changed&&result.maxMm>0,id);
    assert.ok(verifyF03Triangles(p,result.positions,indices)>.1,id);
    for(const i of shared)assert.deepEqual(result.positions.slice(i,i+3),p.slice(i,i+3),id+' seam');
  }
});

test('surface repair removes the rear-neck folds without changing topology, textures, skinning or motions',async()=>{
  const prior=await localCandidate('sodan',{mode:'r6'});
  const old=readF03Glb(await read('topview/face-editor/'+prior.asset));
  assert.equal(old.bin.length,original.bin.length);
  const allowed=new Uint8Array(old.bin.length);
  for(const pi of [1,2,3])for(const semantic of ['POSITION','NORMAL']){
    const {a,offset,stride}=old.floats(old.document.meshes[4].primitives[pi].attributes[semantic]);
    for(let i=0;i<a.count;i++)allowed.fill(1,offset+i*stride,offset+i*stride+12);
  }
  let changes=0;
  for(let i=0;i<old.bin.length;i++){
    if(allowed[i])changes+=Number(original.bin[i]!==old.bin[i]);
    else assert.equal(original.bin[i],old.bin[i],'protected source binary '+i);
  }
  assert.ok(changes>0);
  for(const key of Object.keys(old.document))if(key!=='accessors'&&key!=='materials')
    assert.deepEqual(original.document[key],old.document[key],key);
  const material=original.document.meshes[4].primitives[3].material;
  const restored=structuredClone(original.document.materials);restored[material].pbrMetallicRoughness.roughnessFactor=old.document.materials[material].pbrMetallicRoughness.roughnessFactor;
  assert.deepEqual(restored,old.document.materials);
  const p=original.floats(original.primitive.attributes.POSITION).values;
  const previous=old.floats(old.primitive.attributes.POSITION).values;
  assert.ok(verifyF03Triangles(previous,p,original.indices(original.primitive.indices))>.1);
  function folds(glb){
    const patch=glb.document.meshes[4].primitives[3];
    const p=glb.floats(patch.attributes.POSITION).values,t=glb.indices(patch.indices);
    let reversed=0;
    for(let i=0;i<t.length;i+=3){
      const [a,b,c]=[t[i]*3,t[i+1]*3,t[i+2]*3];
      const z=(p[b]-p[a])*(p[c+1]-p[a+1])-(p[b+1]-p[a+1])*(p[c]-p[a]);
      if(z>=0)reversed++;
    }
    return reversed;
  }
  assert.equal(folds(old),12);
  assert.equal(folds(original),0);
});

test('export only changes face positions/normals; UV, skin, hair, body and motions survive',()=>{
  const baked=readF03Glb(bakeF03Glb(asset,profile));
  const allowed=new Uint8Array(original.bin.length);
  for(const semantic of ['POSITION','NORMAL']){
    const {a,offset,stride}=original.floats(original.primitive.attributes[semantic]);
    for(let i=0;i<a.count;i++)allowed.fill(1,offset+i*stride,offset+i*stride+12);
  }
  let changes=0;
  for(let i=0;i<original.bin.length;i++){
    if(allowed[i])changes+=Number(original.bin[i]!==baked.bin[i]);
    else assert.equal(baked.bin[i],original.bin[i],'protected binary '+i);
  }
  assert.ok(changes>0);
  for(const key of Object.keys(original.document)){
    if(key==='accessors')continue;
    assert.deepEqual(baked.document[key],original.document[key],key);
  }
  const positionId=original.primitive.attributes.POSITION;
  for(let i=0;i<original.document.accessors.length;i++)if(i!==positionId)
    assert.deepEqual(baked.document.accessors[i],original.document.accessors[i]);
});

test('real preview, exported geometry and posed animation agree; reset restores source geometry',async()=>{
  const asset=Buffer.from(neutralSodanGlb(await read('topview/face-editor/'+candidate.finishAsset)));
  const model=await loadGeometry(asset),editor=f03CharacterEditor(model),buffer=editor.createBuffer();
  const result=editor.evaluate(buffer,profile);
  const baked=await loadGeometry(Buffer.from(bakeF03Glb(asset,profile)));
  const next=f03CharacterEditor(baked);
  for(const name of ['position','normal'])assert.deepEqual(
    result.edited[0].geometry.attributes[name].array,next.meshes[0].base.attributes[name].array);
  const pose=new MotionPose(model.scene,true),nextPose=new MotionPose(baked.scene,true);
  for(const name of ['Idle','BellRite','Spirit']){
    const a=model.animations.find(c=>c.name===name),b=baked.animations.find(c=>c.name===name);
    assert.ok(Math.abs(a.duration-candidate.clips[name])<1e-4);
    pose.seek(a,a.duration*.4);nextPose.seek(b,b.duration*.4);
    editor.display(result,pose);nextPose.restore();baked.scene.updateMatrixWorld(true);
    for(let i=0;i<F03_FACE.count;i+=17){
      const x=editor.meshes[0].mesh,y=next.meshes[0].mesh;
      const p=x.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(x.matrixWorld);
      const q=y.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(y.matrixWorld);
      assert.ok(p.distanceTo(q)<1e-6,name);
    }
  }
  assert.equal(editor.evaluate(buffer,zeroParameters(basis)).edited[0].geometry,editor.meshes[0].base);
});

test('corrected F03 JSON round trip uses its own basis and rejects unrelated coefficients',async()=>{
  const bases=new Map(await Promise.all(Object.keys(heroes).map(async id=>[id,await localBasis(id)])));
  const sessions=new Map([...bases].map(([id,b])=>[id,newSession(b,11)]));
  const state=commitParameters({...sessions.get('sodan'),mode:'adjust',activeGroups:['headAll']},
    {...zeroParameters(basis),...profile},'adjust');
  sessions.set('sodan',state);
  const bundle=bundleOf(sessions,'sodan',new Set(['sodan']));
  assert.deepEqual(validateBundle(JSON.parse(JSON.stringify(bundle)),bases),bundle);
  const priorBasis=await localBasis('sodan',{mode:'v7'});
  assert.throws(()=>validateSession(state,priorBasis));
});

test('R3 sparse surface is reproducible and protects geometry outside the anterior skin and joined neck normals',()=>{
  const {out,report}=regenerateR3(new Uint8Array(rawAsset));
  assert.equal(sha256(out),R3_DERIVED_HASH);
  assert.deepEqual(Buffer.from(out),asset);
  assert.ok(report.changed>0&&report.maxMm<.46&&report.minAreaRatio>.64);
  assert.ok(report.normalNeighbourEnergyAfter<report.normalNeighbourEnergyBefore);
  const prior=readF03Glb(rawAsset), p=prior.floats(prior.primitive.attributes.POSITION).values,next=original.floats(original.primitive.attributes.POSITION).values;
  for(let i=0;i<p.length;i+=3){assert.equal(p[i],next[i]);assert.equal(p[i+1],next[i+1]);}
  const allowed=new Uint8Array(prior.bin.length);
  for(const pi of [1,2,3])for(const semantic of pi===2?['POSITION','NORMAL']:['NORMAL']){const {a,offset,stride}=prior.floats(prior.document.meshes[4].primitives[pi].attributes[semantic]);for(let i=0;i<a.count;i++)allowed.fill(1,offset+i*stride,offset+i*stride+12);}
  assert.equal(report.neck.positionChanges,0);
  assert.ok(report.neck.faceAfter.max<report.neck.faceBefore.max*.45&&report.neck.patchAfter.max<30);
  for(const pi of [1,3]){const a=prior.floats(prior.document.meshes[4].primitives[pi].attributes.POSITION).values;const b=original.floats(original.document.meshes[4].primitives[pi].attributes.POSITION).values;assert.deepEqual(a,b);}
  for(let i=0;i<allowed.length;i++)if(!allowed[i])assert.equal(prior.bin[i],original.bin[i]);
});


test('soft skin tone preserves all geometry, images, joints, clips and non-skin materials',()=>{
  const toned=softenSodanSkin(asset),next=readF03Glb(toned);
  assert.equal(sha256(toned),SOFT_TONE_HASH);
  assert.equal(candidate.softToneSha256,SOFT_TONE_HASH);
  assert.deepEqual(next.bin,original.bin);
  for(const key of Object.keys(original.document))if(key!=='materials')assert.deepEqual(next.document[key],original.document[key],key);
  for(let i=0;i<original.document.materials.length;i++)if(![2,3,4].includes(i))assert.deepEqual(next.document.materials[i],original.document.materials[i]);
  const face=next.document.materials[3],nape=next.document.materials[4],skin=next.document.materials[2];
  assert.equal(face.normalTexture.scale,.25);
  assert.deepEqual(face.emissiveTexture,face.pbrMetallicRoughness.baseColorTexture);
  assert.deepEqual(nape.emissiveFactor,skin.emissiveFactor);
  assert.deepEqual(nape.pbrMetallicRoughness,skin.pbrMetallicRoughness);
  assert.deepEqual(softenSodanSkin(toned),toned);
  const edited=readF03Glb(bakeF03Glb(toned,profile));
  assert.deepEqual(edited.document.materials,next.document.materials);
});
