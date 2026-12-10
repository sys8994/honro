import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {V7_HASH,V7_ID,V7_DIRECT_ID,V7_WIDE_ID,V7_WIDE_CONTROLS,bakeV7WideGlb,resolveWideEdit,directBasis,V7_CONTROLS,V7_R1_CONTROLS,v7R1Basis,v7Basis,makeV7Warp,makeV7DirectWarp,migrateV7Parameters,deformV7,readV7Glb,bakeV7Glb,bakeV7DirectGlb,verifyV7Triangles,V7ShapeRangeError} from '../face-editor/sodan-v7.mjs';
import {v7CharacterEditor} from '../face-editor/sodan-v7-view.mjs';
import {localBasis,localCandidate,loadGeometry,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {newSession,commitParameters,validateSession,bundleOf,validateBundle,zeroParameters,migrateV7Session,migrateV7Bundle} from '../face-editor/state.mjs';
import {heroes} from '../face-editor/catalog.mjs';
import {SODAN_V8_PRESET} from '../face-editor/sodan-v8-preset.mjs';
import {SODAN_V9_PRESET} from '../face-editor/sodan-v9-preset.mjs';
import {SODAN_V10_PRESET} from '../face-editor/sodan-v10-preset.mjs';
import {fitSodanV10} from '../../tools/character-pipeline/fit-sodan-v10.mjs';
import {fitSodanV9} from '../../tools/character-pipeline/fit-sodan-v9.mjs';
import {fitSodanV8} from '../../tools/character-pipeline/fit-sodan-v8.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
// Keep V7 geometry and migration coverage independent of the editor's current default.
const candidate=await localCandidate('sodan',{mode:'v7'});
const asset=await read('topview/face-editor/'+candidate.asset);
const original=readV7Glb(asset);
const profile=SODAN_V8_PRESET;
const areaVector=(p,a,b,c)=>{
  const x=p[b*3]-p[a*3],y=p[b*3+1]-p[a*3+1],z=p[b*3+2]-p[a*3+2];
  const u=p[c*3]-p[a*3],v=p[c*3+1]-p[a*3+1],w=p[c*3+2]-p[a*3+2];
  return [y*w-z*v,z*u-x*w,x*v-y*u];
};
test('V7 source identity, 58 controls at both extremes, representative combinations and preserved binary',async()=>{
  assert.equal(candidate.id,V7_WIDE_ID);
  assert.equal(sha256(asset),V7_HASH);
  assert.deepEqual(asset,await read(candidate.source));
  assert.equal(V7_CONTROLS.length,58);
  assert.equal(V7_R1_CONTROLS.length,37);
  assert.equal(bakeV7Glb(asset,{}),asset);
  const extremes=[-1,1].flatMap(v=>[V7_CONTROLS,V7_CONTROLS.slice(37)].map(controls=>Object.fromEntries(controls.map(c=>[c.id,v]))));
  let seed=48764;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const random=Array.from({length:20},()=>Object.fromEntries(V7_CONTROLS.map(c=>[c.id,(rand()-.5)*2])));
  const profiles=[...V7_CONTROLS.flatMap(({id})=>[-1,1].map(v=>({[id]:v}))),profile,{malarWidth:-.8,chinHeight:.7,browHeight:-.5,parting:.6,fringeVolume:.7,neckVolume:-.3},...extremes,...random];
  for(const parameters of profiles){
    const warp=makeV7Warp(parameters);
    let changes=0;
    for(const [i,p] of original.primitives.entries()){
      const a=original.floats(p.attributes.POSITION).values,n=original.floats(p.attributes.NORMAL).values;
      const d=deformV7(a,n,i,warp);
      changes+=Number(d.changed);
      if(i===0||i===12){assert.deepEqual(d.positions,a);assert.deepEqual(d.normals,n);}
      const acc=original.document.accessors[p.indices],bv=original.document.bufferViews[acc.bufferView];
      assert.equal(acc.componentType,5123);
      const offset=(bv.byteOffset??0)+(acc.byteOffset??0);
      for(let j=0;j<acc.count;j+=3){
        const ids=[0,1,2].map(k=>original.dv.getUint16(offset+2*(j+k),true));
        const x=areaVector(a,...ids),y=areaVector(d.positions,...ids);
        const m=Math.hypot(...x);
        if(m<1e-10)continue;
        assert.ok(x.reduce((s,v,k)=>s+v*y[k],0)>=0,JSON.stringify(parameters)+' triangle flip');
        assert.ok(Math.hypot(...y)/m>=.1,JSON.stringify(parameters)+' triangle collapse');
      }
    }
    assert.ok(changes>0,JSON.stringify(parameters));
  }
  const baked=readV7Glb(bakeV7Glb(asset,profile));
  const allowed=new Uint8Array(original.bin.length);
  for(const [i,p] of original.primitives.entries())if(i!==0&&i!==12){
    for(const k of ['POSITION','NORMAL']){
      const a=original.floats(p.attributes[k]);allowed.fill(1,a.offset,a.offset+a.values.byteLength);
    }
  }
  for(let i=0;i<allowed.length;i++)if(!allowed[i])assert.equal(baked.bin[i],original.bin[i]);
  for(const k of Object.keys(original.document))if(k!=='accessors')assert.deepEqual(baked.document[k],original.document[k],k);
});
test('real loader, preview/baked GLB and MotionPose agree',async()=>{
  const model=await loadGeometry(asset),editor=v7CharacterEditor(model);
  assert.equal(model.animations.length,52);
  for(const clip of model.animations)assert.ok(Math.abs(clip.duration-candidate.clips[clip.name])<1e-4,clip.name);
  assert.ok(model.scene.getObjectByName('head'));
  const buffers=editor.createBuffer(),result=editor.evaluate(buffers,profile);
  const baked=await loadGeometry(Buffer.from(bakeV7Glb(asset,profile))),reload=v7CharacterEditor(baked);
  for(let i=0;i<editor.meshes.length;i++)for(const k of ['position','normal'])
    assert.deepEqual(result.edited[i].geometry.attributes[k].array,reload.meshes[i].base.attributes[k].array);
  const pose=new MotionPose(model.scene,true),nextPose=new MotionPose(baked.scene,true);
  for(const name of ['Idle','BellRite','Spirit']){
    const a=model.animations.find(c=>c.name===name),b=baked.animations.find(c=>c.name===name);
    pose.seek(a,a.duration*.4);nextPose.seek(b,b.duration*.4);editor.display(result,pose);
    nextPose.restore();baked.scene.updateMatrixWorld(true);
    for(let i=0;i<editor.meshes.length;i++){
      const x=editor.meshes[i].mesh,y=reload.meshes[i].mesh;
      for(let j=0;j<x.geometry.attributes.position.count;j+=11){
        const p=x.getVertexPosition(j,new THREE.Vector3()).applyMatrix4(x.matrixWorld);
        const q=y.getVertexPosition(j,new THREE.Vector3()).applyMatrix4(y.matrixWorld);
        assert.ok(p.distanceTo(q)<1e-6,name);
      }
    }
  }
  const zero=editor.evaluate(buffers,{},['hair']);assert.equal(zero.edited[13].visible,false);
  for(const [i,p] of zero.edited.entries())assert.equal(p.geometry,editor.meshes[i].base);
});
test('V7 JSON four-character round-trip and legacy identity isolation',async()=>{
  const bases=new Map(await Promise.all(Object.keys(heroes).map(async id=>[id,await localBasis(id,{mode:'v7'})])));
  const basis=bases.get('sodan'),legacy=await localBasis('sodan',{legacy:true});
  const state=newSession(basis,42),edited=commitParameters(state,{...zeroParameters(basis),...profile},'adjust');
  assert.deepEqual(validateSession(JSON.parse(JSON.stringify(edited)),basis),edited);
  assert.throws(()=>validateSession(edited,legacy));
  assert.throws(()=>validateSession(newSession(legacy,42),basis));
  const sessions=new Map([...bases].map(([id,b])=>[id,id==='sodan'?edited:newSession(b,42)]));
  const bundle=bundleOf(sessions,'sodan',new Set(['sodan']));
  assert.deepEqual(validateBundle(JSON.parse(JSON.stringify(bundle)),bases),bundle);
});


test('V8 constrained fit is reproducible and preserves independent primary response',()=>{
  const fit=fitSodanV8(asset);
  assert.deepEqual(fit.parameters,SODAN_V8_PRESET);
  assert.ok(fit.finalLoss<fit.baseLoss*.02);
  const p=[0,.9422,.1058];
  const a=makeV7Warp({foreheadProjection:-1}),b=makeV7Warp({noseBridge:0,eyeSpan:.8,eyeAperture:.8,tipProjection:.9,radixProjection:.9,lipProjection:.8,lipSpan:.8,foreheadProjection:-1}),q=makeV7Warp({eyeSpan:.8,eyeAperture:.8,tipProjection:.9,radixProjection:.9,lipProjection:.8,lipSpan:.8});
  const f=a.map(...p,8)[2]-p[2],g=b.map(...p,8)[2]-q.map(...p,8)[2];
  assert.ok(Math.abs(f-g)<1e-12);
  assert.ok(Math.abs(f)>.005);
});

test('R1 saved session/bundle migrates with identical baked geometry and full history',async()=>{
  const bases=new Map(await Promise.all(Object.keys(heroes).map(async id=>[id,await localBasis(id,{mode:'v7'})])));
  const current=bases.get('sodan'),prior=v7R1Basis(current.r1BasisHash);
  const base=newSession(prior,99),old=commitParameters(base,{...zeroParameters(prior),headWidth:.4,eyeOpeningHeight:.5,noseTipDepth:-.6,mouthWidth:.3,hairWidth:.5,browHeight:.8,chinHeight:.9},'adjust');
  const next=migrateV7Session(old,current);
  assert.deepEqual(validateSession(next,current),next);
  assert.equal(next.history.length,old.history.length);
  assert.deepEqual(next.parameters,migrateV7Parameters(old.parameters));
  for(const c of V7_CONTROLS.slice(37))assert.equal(next.parameters[c.id],0);
  assertSameShape(bakeV7Glb(asset,old.parameters),bakeV7DirectGlb(asset,next.parameters));
  assert.throws(()=>migrateV7Session({...old,basisHash:'wrong'},current));
  const sessions=new Map([...bases].map(([id,b])=>[id,id==='sodan'?old:newSession(b,42)]));
  const bundle=bundleOf(sessions,'sodan',new Set(['sodan']));
  assert.deepEqual(migrateV7Bundle(bundle,bases).sessions.sodan,next);
});

function assertSameShape(a,b){
  const x=readV7Glb(a),y=readV7Glb(b);
  for(let i=0;i<x.primitives.length;i++){
    for(const key of ['POSITION','NORMAL']){
      const p=x.floats(x.primitives[i].attributes[key]).values,q=y.floats(y.primitives[i].attributes[key]).values;
      assert.equal(p.length,q.length);
      for(let j=0;j<p.length;j++)assert.ok(Math.abs(p[j]-q[j])<1e-6,key+' '+i+' '+j);
    }
  }
}
const originalPositions=original.primitives.map(p=>original.floats(p.attributes.POSITION).values);
const originalNormals=original.primitives.map(p=>original.floats(p.attributes.NORMAL).values);
const originalIndices=original.primitives.map(p=>{
  const a=original.document.accessors[p.indices],b=original.document.bufferViews[a.bufferView],off=(b.byteOffset??0)+(a.byteOffset??0);
  return Uint16Array.from({length:a.count},(_,j)=>original.dv.getUint16(off+2*j,true));
});
function directMeasure(parameters){
  const warp=makeV7DirectWarp(parameters);let maxMm=0,minRatio=1;
  const results=originalPositions.map((p,i)=>deformV7(p,originalNormals[i],i,warp));
  for(const [i,d] of results.entries()){
    const p=originalPositions[i];
    if(i===0||i===12){assert.deepEqual(d.positions,p);assert.deepEqual(d.normals,originalNormals[i]);}
    if(!d.changed)continue;
    minRatio=Math.min(minRatio,verifyV7Triangles(p,d.positions,originalIndices[i]));
    for(let j=0;j<p.length;j+=3)maxMm=Math.max(maxMm,1000*Math.hypot(d.positions[j]-p[j],d.positions[j+1]-p[j+1],d.positions[j+2]-p[j+2]));
  }
  return {maxMm,minRatio,results};
}
test('R3: all 116 endpoints visibly move real geometry; no inter-slider normalization',()=>{
  for(const c of V7_CONTROLS)for(const sign of [-1,1]){
    const r=directMeasure({[c.id]:sign});
    assert.ok(r.maxMm>=2.4,c.id+' insufficient deformation '+r.maxMm);
    assert.ok(r.minRatio>.1,c.id);
  }
  const pt=[.04,.884,.097],base={...SODAN_V9_PRESET,eyeSpacing:.2},change={...base,eyeSpacing:.7};
  const a=makeV7DirectWarp(base).map(...pt,8),b=makeV7DirectWarp(change).map(...pt,8),c=makeV7DirectWarp({eyeSpacing:.5}).map(...pt,8);
  for(let i=0;i<3;i++)assert.ok(Math.abs((b[i]-a[i])-(c[i]-pt[i]))<1e-12);
  assert.ok(Math.hypot(...b.map((x,i)=>x-a[i]))>.001);
  assert.throws(()=>directMeasure(Object.fromEntries(V7_CONTROLS.map(c=>[c.id,1]))),V7ShapeRangeError);
  let seed=48764;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<40;i++){
    const p={...SODAN_V9_PRESET};
    for(let j=0;j<3;j++){const id=V7_CONTROLS[Math.floor(rand()*58)].id;p[id]=Math.max(-1,Math.min(1,p[id]+(rand()-.5)*.4));}
    directMeasure(p);
  }
});
test('R3 preview and bake agree, rejected edit is transactional, V9 fit is reproducible',async()=>{
  assert.equal(bakeV7DirectGlb(asset,{}),asset);
  const fit=fitSodanV9(asset);assert.deepEqual(fit.parameters,SODAN_V9_PRESET);
  assert.ok(fit.candidate.rmsPx<fit.baseline.rmsPx*.92);
  const model=await loadGeometry(asset),editor=v7CharacterEditor(model,{direct:true});
  const buffers=editor.createBuffer(),r=editor.evaluate(buffers,SODAN_V9_PRESET);
  const before=buffers.map(g=>g.attributes.position.array.slice());
  const unsafe=Object.fromEntries(V7_CONTROLS.map(c=>[c.id,1]));
  assert.throws(()=>editor.evaluate(buffers,unsafe),V7ShapeRangeError);
  for(let i=0;i<buffers.length;i++)assert.deepEqual(buffers[i].attributes.position.array,before[i]);
  const baked=await loadGeometry(Buffer.from(bakeV7DirectGlb(asset,SODAN_V9_PRESET))),reload=v7CharacterEditor(baked);
  for(let i=0;i<editor.meshes.length;i++)for(const k of ['position','normal'])
    assert.deepEqual(r.edited[i].geometry.attributes[k].array,reload.meshes[i].base.attributes[k].array);
  const originalR2=bakeV7Glb(asset,profile);
  assertSameShape(originalR2,bakeV7DirectGlb(asset,migrateV7Parameters(profile)));
});
test('R2 saved session, locks, history migrate without changing geometry',async()=>{
  const basis=await localBasis('sodan',{mode:'v7'}),old=v7Basis(basis.r2BasisHash);
  let prior=newSession(old,42);
  prior=commitParameters(prior,{...zeroParameters(old),...profile,headWidth:.6,eyeSpacing:.4,eyeSize:.7},'adjust');
  prior=commitParameters(prior,{...prior.parameters,lipSpan:.5,noseBridge:.3},'adjust');
  const next=migrateV7Session(prior,basis);
  assert.equal(next.candidateId,V7_WIDE_ID);assert.equal(next.history.length,prior.history.length);
  for(let i=0;i<prior.history.length;i++)assertSameShape(bakeV7Glb(asset,prior.history[i].parameters),bakeV7DirectGlb(asset,next.history[i].parameters));
  assert.throws(()=>migrateV7Session({...prior,basisHash:'wrong'},basis));
});

test('R4 widened endpoints, R3 migration, V10 fit and safe drag',async()=>{
  assert.equal(V7_WIDE_CONTROLS.filter(c=>c.min < -1 || c.max > 1).length,57);
  for(const {id,min,max} of V7_WIDE_CONTROLS)for(const value of [min,max]){
    const result=bakeV7WideGlb(asset,{[id]:value});
    assert.notDeepEqual(result,asset);
  }
  const current=await localBasis('sodan',{mode:'v7'}),prior=directBasis(current.r3BasisHash);
  const old=commitParameters(newSession(prior,42),SODAN_V9_PRESET,'adjust');
  const next=migrateV7Session(old,current);
  assert.deepEqual(next.parameters,old.parameters);
  assert.deepEqual(next.history,old.history);
  assertSameShape(bakeV7DirectGlb(asset,old.parameters),bakeV7WideGlb(asset,next.parameters));
  const fit=fitSodanV10(asset);
  assert.deepEqual(fit.parameters,SODAN_V10_PRESET);
  assert.ok(fit.candidate.rmsPx < fit.baseline.rmsPx*.90);
  const model=await loadGeometry(asset),editor=v7CharacterEditor(model,{direct:true,wide:true});
  const buffers=editor.createBuffer(),result=editor.evaluate(buffers,SODAN_V10_PRESET);
  const baked=await loadGeometry(Buffer.from(bakeV7WideGlb(asset,SODAN_V10_PRESET))),reload=v7CharacterEditor(baked);
  for(let i=0;i<reload.meshes.length;i++){
    const actual=result.edited[i].geometry.attributes.position.array,expected=reload.meshes[i].positions;
    for(let j=0;j<actual.length;j++)assert.ok(Math.abs(actual[j]-expected[j])<1e-7);
  }
  const previous={...SODAN_V10_PRESET},requested={...previous,eyeSpacing:2.5};
  const safe=resolveWideEdit(previous,requested,p=>editor.check(p));
  editor.check(safe.parameters);
  for(const id of Object.keys(previous))if(id!=='eyeSpacing')assert.equal(safe.parameters[id],previous[id]);
  assert.ok(safe.parameters.eyeSpacing>=previous.eyeSpacing&&safe.parameters.eyeSpacing<=requested.eyeSpacing);
  const synthetic=resolveWideEdit({eyeSpacing:0,browArch:.2},{eyeSpacing:2.5,browArch:.2},p=>{if(p.eyeSpacing>1.1)throw new V7ShapeRangeError('limit');});
  assert.equal(synthetic.limited,true);assert.ok(synthetic.parameters.eyeSpacing>1.08&&synthetic.parameters.eyeSpacing<=1.1);assert.equal(synthetic.parameters.browArch,.2);
});
