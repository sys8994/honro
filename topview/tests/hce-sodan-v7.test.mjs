import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {V7_HASH,V7_ID,V7_CONTROLS,V7_R1_CONTROLS,v7R1Basis,makeV7Warp,deformV7,readV7Glb,bakeV7Glb} from '../face-editor/sodan-v7.mjs';
import {v7CharacterEditor} from '../face-editor/sodan-v7-view.mjs';
import {localBasis,localCandidate,loadGeometry,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {newSession,commitParameters,validateSession,bundleOf,validateBundle,zeroParameters,migrateV7Session,migrateV7Bundle} from '../face-editor/state.mjs';
import {heroes} from '../face-editor/catalog.mjs';
import {SODAN_V8_PRESET} from '../face-editor/sodan-v8-preset.mjs';
import {fitSodanV8} from '../../tools/character-pipeline/fit-sodan-v8.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
const candidate=await localCandidate('sodan');
const asset=await read('topview/face-editor/'+candidate.asset);
const original=readV7Glb(asset);
const profile=SODAN_V8_PRESET;
const areaVector=(p,a,b,c)=>{
  const x=p[b*3]-p[a*3],y=p[b*3+1]-p[a*3+1],z=p[b*3+2]-p[a*3+2];
  const u=p[c*3]-p[a*3],v=p[c*3+1]-p[a*3+1],w=p[c*3+2]-p[a*3+2];
  return [y*w-z*v,z*u-x*w,x*v-y*u];
};
test('V7 source identity, 58 controls at both extremes, representative combinations and preserved binary',async()=>{
  assert.equal(candidate.id,V7_ID);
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
  const bases=new Map(await Promise.all(Object.keys(heroes).map(async id=>[id,await localBasis(id)])));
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
  const bases=new Map(await Promise.all(Object.keys(heroes).map(async id=>[id,await localBasis(id)])));
  const current=bases.get('sodan'),prior=v7R1Basis(current.r1BasisHash);
  const base=newSession(prior,99),old=commitParameters(base,{...zeroParameters(prior),headWidth:.4,eyeOpeningHeight:.5,noseTipDepth:-.6,mouthWidth:.3,hairWidth:.5,browHeight:.8,chinHeight:.9},'adjust');
  const next=migrateV7Session(old,current);
  assert.deepEqual(validateSession(next,current),next);
  assert.equal(next.history.length,old.history.length);
  for(const c of V7_R1_CONTROLS)assert.equal(next.parameters[c.id],old.parameters[c.id]);
  for(const c of V7_CONTROLS.slice(37))assert.equal(next.parameters[c.id],0);
  assert.deepEqual(bakeV7Glb(asset,old.parameters),bakeV7Glb(asset,next.parameters));
  assert.throws(()=>migrateV7Session({...old,basisHash:'wrong'},current));
  const sessions=new Map([...bases].map(([id,b])=>[id,id==='sodan'?old:newSession(b,42)]));
  const bundle=bundleOf(sessions,'sodan',new Set(['sodan']));
  assert.deepEqual(migrateV7Bundle(bundle,bases).sessions.sodan,next);
});
