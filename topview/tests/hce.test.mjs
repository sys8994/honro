import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {heroes} from '../face-editor/catalog.mjs';
import {characterEditor} from '../face-editor/character-shape.mjs';
import {candidates, chooseCandidate, commitParameters, newSession, validateSession, visitHistory} from '../face-editor/state.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {bakeCharacterGlb} from '../../tools/character-pipeline/hce-glb.mjs';
import {loadGeometry,localBasis,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {readGlb,sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';

const manifest=JSON.parse(await read('topview/assets/characters3d/manifest.json'));
const use=(model,name)=>model.scene.getObjectByName(name);
const v=()=>new THREE.Vector3();

for(const id of Object.keys(heroes))test(`${id} HCE controls, file, GLB and MotionPose round trip`,async()=>{
  const basis=await localBasis(id);
  const bytes=await read('topview/assets/characters3d/'+id+'.glb');
  const model=await loadGeometry(bytes),pose=new MotionPose(model.scene,true);
  const editor=characterEditor(model,basis),buffer=editor.createBuffer();
  const zero=newSession(basis,27);
  assert.equal(basis.baseAssetHash,sha256(bytes));
  assert.equal(new Set(basis.controls.map(c=>c.id)).size,basis.controls.length);
  assert.ok(basis.height>1.5);
  assert.equal(bakeCharacterGlb(bytes,editor,editor.evaluate(buffer,zero.parameters),model),bytes);
  for(const control of basis.controls){
    for(const value of control.discrete?[1]:[-1,1]){
      const changed=editor.evaluate(buffer,{...zero.parameters,[control.id]:value});
      assert.ok(changed.rig||changed.edited.some(m=>m.changedPositions||m.changedColors||m.changedIndices),control.id);
    }
  }
  const profile={...zero.parameters,headWidth:.35,hairHeight:.30,jacketDepth:-.45,lowerWidth:.25,
    legRatio:.38,upperArmLength:.31,forearmLength:-.20,skinColor:.66};
  profile[{seolo:'bowLength',hwigyeom:'swordLength',damheo:'staffLength',sodan:'bellLength'}[id]]=.52;
  const session=commitParameters(zero,profile,'adjust');
  assert.deepEqual(validateSession(JSON.parse(JSON.stringify(session)),basis),session);
  assert.throws(()=>validateSession({...session,schemaVersion:1},basis));
  assert.throws(()=>validateSession({...session,basisHash:'obsolete'},basis));
  const edited=editor.evaluate(buffer,profile);
  const baked=bakeCharacterGlb(bytes,editor,edited,model);
  const original=readGlb(bytes),updated=readGlb(baked);
  assert.deepEqual(updated.bin.subarray(0,original.bin.length),original.bin);
  const reloaded=await loadGeometry(baked),next=new MotionPose(reloaded.scene,true);
  assert.equal(Object.keys(manifest[id].clips).length,model.animations.length);
  assert.equal(model.animations.length,reloaded.animations.length);
  for(const [i,clip] of model.animations.entries()){
    assert.ok(Math.abs(clip.duration-reloaded.animations[i].duration)<1e-7,clip.name);
    assert.equal(clip.name,reloaded.animations[i].name);
    for(const track of clip.tracks.filter(t=>t.name.endsWith('.quaternion'))){
      const match=reloaded.animations[i].tracks.find(t=>t.name===track.name);
      assert.deepEqual(match.values,track.values);
    }
  }
  for(const name of ['Idle','Walk','Run','Hold','Draw','Release','Cast','JumpStart','LandSoft']
    .filter(name=>model.animations.some(c=>c.name===name))){
    const source=model.animations.find(c=>c.name===name),target=reloaded.animations.find(c=>c.name===name);
    for(const ratio of [.05,.42,.80]){
      const time=source.duration*ratio;
      pose.seek(source,time);
      editor.display(edited,pose,source,time);
      next.seek(target,time);
      reloaded.scene.updateMatrixWorld(true);
      for(const [i,{info,mesh}] of editor.meshes.entries()){
        const saved=use(reloaded,info.name);
        for(const key of ['position','normal','color']){
          if(!edited.edited[i][{position:'changedPositions',normal:'changedPositions',color:'changedColors'}[key]])continue;
          assert.deepEqual(mesh.geometry.attributes[key].array,saved.geometry.attributes[key].array);
        }
        for(const vertex of [0,Math.floor(info.count/2),info.count-1]){
          const a=mesh.getVertexPosition(vertex,v()).applyMatrix4(mesh.matrixWorld);
          const b=saved.getVertexPosition(vertex,v()).applyMatrix4(saved.matrixWorld);
          assert.ok(a.distanceTo(b)<.00015,`${id} ${name} ${ratio} ${info.name} ${a.distanceTo(b)}`);
        }
      }
      for(const key of ['head','hand_l','foot_r','SeoloBowUp','SeoloArrowTip','SwordTip','SheathMouth','StaffFoot','GourdMouth','BellLip','PaperCast']){
        const a=use(model,key),b=use(reloaded,key);
        if(a&&b)assert.ok(a.getWorldPosition(v()).distanceTo(b.getWorldPosition(v()))<.00015,`${id} ${name} ${key}`);
      }
    }
  }
});

test('HCE keeps seeded multi-region candidates, locks, history and imports deterministic',async()=>{
  const basis=await localBasis('seolo');
  const zero=newSession(basis,27);
  const lockedIds=['jawWidth'];
  const initial={...zero,comparison:4,activeGroups:['face','upper'],lockedIds,
    history:[{...zero.history[0],lockedIds}]};
  const first=candidates(initial,basis);
  assert.equal(first.length,4);
  assert.ok(first.every(p=>p.jawWidth===0&&p.stature===0&&p.mouthDepth===0));
  const rejected=chooseCandidate(initial,first,0);
  assert.equal(rejected.rejected,1);
  const chosen=chooseCandidate(rejected,candidates(rejected,basis),1);
  assert.equal(chosen.history.length,2);
  const restored=validateSession(JSON.parse(JSON.stringify(chosen)),basis);
  assert.deepEqual(candidates(chosen,basis),candidates(restored,basis));
  const undo=visitHistory(restored,0);
  assert.deepEqual(undo.parameters,zero.parameters);
  assert.deepEqual(visitHistory(undo,1).parameters,restored.parameters);
  assert.equal(commitParameters(undo,{...undo.parameters,stature:.2},'adjust').history.length,2);
  assert.throws(()=>validateSession(restored,{...basis,characterId:'damheo'}));
});
