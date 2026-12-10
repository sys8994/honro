import assert from 'node:assert/strict';
import {test} from 'node:test';
import {F03_ID,F03_HASH,F03_FACE,F03_CONTROLS,makeF03Warp,deformF03,verifyF03Triangles,readF03Glb,bakeF03Glb} from '../face-editor/sodan-f03.mjs';
import {f03CharacterEditor} from '../face-editor/sodan-f03-view.mjs';
import {localBasis,localCandidate,loadGeometry,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {newSession,zeroParameters,commitParameters,validateSession,bundleOf,validateBundle} from '../face-editor/state.mjs';
import {THREE} from '../characters/world-api.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {heroes} from '../face-editor/catalog.mjs';

const candidate=await localCandidate('sodan');
const asset=await read('topview/face-editor/'+candidate.asset);
const original=readF03Glb(asset);
const basis=await localBasis('sodan');
const profile={faceWidth:-.5,browAngle:.25,mouthDepth:-.4};

test('default is the exact restored R6 face/R7 body asset, with no implicit preset',async()=>{
  assert.equal(candidate.id,F03_ID);
  assert.equal(sha256(asset),F03_HASH);
  assert.deepEqual(asset,await read(candidate.source));
  assert.equal(basis.f03,true);
  assert.equal(basis.v7,false);
  assert.equal(basis.controls.length,31);
  assert.ok(Object.values(newSession(basis,1).parameters).every(v=>v===0));
  assert.equal(bakeF03Glb(asset,zeroParameters(basis)),asset);
  assert.equal(original.document.animations.length,52);
  assert.equal(original.document.skins[0].joints.length,67);
  assert.equal(original.document.meshes.length,30);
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

test('R6 JSON round trip uses its own basis and rejects old face coefficients',async()=>{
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
