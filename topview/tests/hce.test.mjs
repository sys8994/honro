import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {EVALUATOR_VERSION,heroes,roleOf} from '../face-editor/catalog.mjs';
import {changeVertex,prepareShape,characterEditor} from '../face-editor/character-shape.mjs';
import {candidates, chooseCandidate, commitParameters, newSession, validateSession, visitHistory, bundleOf, bundleText, validateBundle} from '../face-editor/state.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {bakeCharacterGlb} from '../../tools/character-pipeline/hce-glb.mjs';
import {loadGeometry,localBasis as activeLocalBasis,read} from '../../tools/character-pipeline/hce-assets.mjs';
import {readGlb,sha256} from '../../tools/character-pipeline/face-lite-glb.mjs';

// These historical R3 geometry/contact regressions intentionally retain the original Sodan candidate.
const localBasis=id=>activeLocalBasis(id,{legacy:id==='sodan',seoloLegacy:id==='seolo',hwigyeomLegacy:id==='hwigyeom',damheoLegacy:id==='damheo'});
const manifest=JSON.parse(await read('topview/assets/characters3d/manifest.json'));
const use=(model,name)=>model.scene.getObjectByName(name);
const v=()=>new THREE.Vector3();

for(const id of Object.keys(heroes))test(`${id} HCE controls, file, GLB and MotionPose round trip`,async()=>{
  const basis=await localBasis(id);
  const bytes=await read('topview/face-editor/candidates/'+id+'.glb');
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
  assert.throws(()=>validateSession({...session,candidateId:'shipping'},basis));
  assert.equal(session.evaluatorVersion,EVALUATOR_VERSION);
  const legacy=structuredClone(session);
  delete legacy.evaluatorVersion;
  assert.throws(()=>validateSession(legacy,basis),/이전 HCE 형상 평가기/);
  assert.deepEqual(validateSession(session,basis),session);
  const edited=editor.evaluate(buffer,profile);
  const baked=bakeCharacterGlb(bytes,editor,edited,model);
  const original=readGlb(bytes),updated=readGlb(baked);
  assert.deepEqual(updated.bin.subarray(0,original.bin.length),original.bin);
  const {images,textures,materials}=original.document;
  assert.equal(images.length,1);
  assert.deepEqual(updated.document.images,images);
  assert.deepEqual(updated.document.textures,textures);
  const hair=materials.findIndex(({name})=>name==='HCE | Hair fibre');
  const texCoord=materials[hair].pbrMetallicRoughness.baseColorTexture.texCoord??0;
  for(const [i,mesh] of original.document.meshes.entries())for(const [j,part] of mesh.primitives.entries()){
    if(part.material!==hair)continue;
    assert.ok(Number.isInteger(part.attributes['TEXCOORD_'+texCoord]));
    assert.ok(Number.isInteger(part.attributes.COLOR_0));
    assert.equal(updated.document.meshes[i].primitives[j].attributes['TEXCOORD_'+texCoord],part.attributes['TEXCOORD_'+texCoord]);
  }
  const reloaded=await loadGeometry(baked),next=new MotionPose(reloaded.scene,true);
  reloaded.scene.updateMatrixWorld(true);
  for(const {info} of editor.meshes){
    const mesh=use(reloaded,info.name), bind=new THREE.Matrix4().fromArray(info.transform);
    for(const vertex of [0,Math.floor(info.count/2),info.count-1]){
      const actual=mesh.getVertexPosition(vertex,v()).applyMatrix4(mesh.matrixWorld);
      const intended=v().fromBufferAttribute(mesh.geometry.attributes.position,vertex).applyMatrix4(bind);
      assert.ok(actual.distanceTo(intended)<.00015,id+' '+info.name+' bind space');
    }
  }
  // 편집기의 원본 GLB는 외형의 기준이다. 뒤에 만든 동작은 motion.bin에만 있다.
  const packed=new Set(Object.keys(manifest[id].motion?.clips??manifest[id].clips));
  assert.deepEqual(model.animations.map(c=>c.name).filter(name=>!packed.has(name)),[]);
  assert.deepEqual(Object.keys(manifest[id].clips).filter(name=>!packed.has(name)),[]);
  assert.equal(model.animations.length,reloaded.animations.length);
  for(const [i,clip] of model.animations.entries()){
    assert.ok(Math.abs(clip.duration-reloaded.animations[i].duration)<1e-7,clip.name);
    assert.equal(clip.name,reloaded.animations[i].name);
    const expectedTurns=editor.contacts.curves(clip,edited).absolute;
    for(const track of clip.tracks.filter(t=>t.name.endsWith('.quaternion'))){
      const match=reloaded.animations[i].tracks.find(t=>t.name===track.name);
      const node=editor.objects.findIndex(o=>track.name===o?.name+'.quaternion');
      const replacement=expectedTurns.get(node);
      if(replacement){
        assert.ok((id==='damheo'||id==='hwigyeom')&&/^(upperarm|lowerarm|hand)_l\./.test(track.name)||id==='seolo'&&track.name==='Arrow.quaternion');
        assert.deepEqual(match.values,replacement);
      }else assert.deepEqual(match.values,track.values);
    }
  }
  for(const name of ['Idle','Walk','Run','Hold','Draw','Release','Cast','GourdThrow','BellRite','JumpStart','LandSoft']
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
  assert.ok(first.every(p=>basis.controls.filter(c=>c.detail).every(({id})=>p[id]===0)));
  const detail={...initial,exploration:'all'};
  assert.ok(Array.from({length:8},(_,generation)=>candidates({...detail,generation},basis))
    .flat().some(p=>basis.controls.some(c=>c.detail&&p[c.id]!==0)));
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

test('HCE-R3 four-character JSON validates all candidates and preserves untouched sessions',async()=>{
  const ids=Object.keys(heroes);
  const bases=new Map(await Promise.all(ids.map(async id=>[id,await localBasis(id)])));
  const sessions=new Map(ids.map((id,i)=>[id,newSession(bases.get(id),i+31)]));
  for(const [i,id] of ids.entries()){
    if(id==='sodan')continue;
    const base=sessions.get(id);
    sessions.set(id,commitParameters(base,{...base.parameters,glabellaTension:(i+1)*.23},'adjust'));
  }
  const snapshot=bundleOf(sessions,'damheo',new Set(ids.slice(0,3)));
  assert.deepEqual(JSON.parse(bundleText(snapshot,bases)),snapshot);
  const invalid=structuredClone(snapshot);
  invalid.sessions.hwigyeom.baseAssetHash=invalid.sessions.damheo.baseAssetHash;
  assert.throws(()=>validateBundle(invalid,bases));
  const falseInitial=structuredClone(snapshot);
  falseInitial.visited=['damheo'];
  assert.throws(()=>validateBundle(falseInitial,bases),/미방문/);
  assert.throws(()=>validateBundle(snapshot.sessions.damheo,bases),/4인 통합/);
  assert.throws(()=>validateBundle({...snapshot,sessions:{...snapshot.sessions,unregistered:{}}},bases));
  assert.deepEqual(validateBundle(snapshot,bases),snapshot);
});

function vertices(editor,basis,role){
  const result=[];
  for(const mesh of editor.meshes)for(let i=0;i<mesh.info.count;i++){
    const index=basis.owners[mesh.info.offset+i];
    if(basis.parts[index].role!==role)continue;
    result.push({index,point:v().fromArray(mesh.coord,3*i).toArray(),
      rgb:mesh.colors?Array.from(mesh.colors.slice(i*mesh.colorSize,i*mesh.colorSize+3)):[1,1,1]});
  }
  return result;
}

test('HCE-R1 confines hand, costume and facial edits to their authored regions',async()=>{
  assert.equal(roleOf('Q3 | Joined shoulder and wrap shell'),'jacket');
  assert.equal(roleOf('Q3 | Rear ivory return'),'panel');
  assert.equal(roleOf('Q3 | Fitted quiver cross-strap'),'strap');
  assert.equal(roleOf('Robe | inner chest beneath the wrap'),'jacket');
  assert.equal(roleOf('unclassified piece'),null);
  for(const id of Object.keys(heroes)){
    const basis=await localBasis(id);
    const model=await loadGeometry(await read('topview/face-editor/candidates/'+id+'.glb'));
    const editor=characterEditor(model,basis);
    const zero=newSession(basis,1).parameters;
    const sample=values=>{
      const parameters={...zero,...values};
      const {active,order}=prepareShape(basis,parameters);
      return ({index,point,rgb})=>{
        const next=rgb.slice();
        const d=changeVertex(basis,active,parameters,point,index,next,[0,0,0]);
        order?.edit(point,basis.parts[index],d,next);
        return [Math.hypot(...d),Math.hypot(...next.map((x,i)=>x-rgb[i]))];
      };
    };
    const hands=vertices(editor,basis,'hands');
    for(const value of [-1,1])for(const [side,s] of [['l',1],['r',-1]]){
      const wrist=basis.nodeByName['hand_'+side].point;
      const local=hands.filter(({point})=>point[0]*s>0);
      for(const values of [{handSize:value},{handDepth:value},{handDepth:value,handSize:-value}]){
        const edit=sample(values);
        assert.ok(local.some(row=>edit(row)[0]>.003),id+' '+side);
        const seam=local.filter(({point})=>v().fromArray(point).distanceTo(v().fromArray(wrist))<.025);
        assert.ok(seam.length>0,id+' '+side+' cuff sample');
        assert.ok(seam.every(row=>edit(row)[0]===0),id+' '+side+' cuff drift');
      }
    }
    for(const value of [-1,1]){
      const lower=sample({lowerWidth:value,coatLength:value,panelleft:value});
      assert.ok(vertices(editor,basis,'jacket').every(row=>lower(row)[0]===0),id+' upper/lower');
      for(const [control,role] of [['sleeveSide2','sleeve'],['panelleft','panel']]){
        const rows=vertices(editor,basis,role), edit=sample({[control]:value});
        assert.ok(rows.some(row=>row.point[0]>0&&edit(row)[0]>.001),id+' '+control+' left');
        assert.ok(rows.filter(row=>row.point[0]<0).every(row=>edit(row)[0]===0),id+' '+control+' right');
      }
      const brow=sample({browLength:value,browHeight:value});
      const face=vertices(editor,basis,'face');
      assert.ok(face.every(row=>brow(row)[0]===0),id+' eyebrow moved skin');
      assert.ok(face.every(row=>brow(row)[1]===0),id+' eyebrow recolored skin');
      assert.ok(vertices(editor,basis,'brow').some(row=>brow(row)[0]>.001));
      if(id==='damheo'){
        const beard=sample({mustache0:value,mustache1:value,mustache2:value});
        assert.ok(vertices(editor,basis,'mustache').some(row=>beard(row)[0]>.002));
        assert.ok(vertices(editor,basis,'mustache').some(row=>beard(row)[1]>.014));
        for(const other of ['face','iris','brow','beard','sideburn'])
          assert.ok(vertices(editor,basis,other).every(row=>beard(row).every(x=>x===0)));
      }
      if(id==='hwigyeom'){
        const mustache=sample({mustache0:value,mustache1:value,mustache2:value,side0:value});
        assert.ok(face.some(row=>mustache(row)[1]>.017),id+' pigment');
        assert.ok(face.every(row=>mustache(row)[0]===0),id+' beard moved skin');
        assert.ok(vertices(editor,basis,'iris').every(row=>mustache(row).every(x=>x===0)));
        const lip=basis.eye.min[2]+(basis.eye.max[2]-basis.eye.min[2])*.5-.066;
        const lips=face.filter(({point:[x,y,z]})=>Math.abs(x)<.016&&Math.abs(z-lip)<.002&&y<-.08);
        assert.ok(lips.length>0&&lips.every(row=>mustache(row)[1]===0),id+' lip paint');
      }
    }
    if(id==='hwigyeom'){
      const rows=vertices(editor,basis,'sword');
      for(const [control,part] of [['swordGrip','hwando'],['swordGuard','hwando'],['sheathWidth','scabbard'],
        ['sheathDepth','scabbard'],['sheathMouth','scabbard']]){
        const edit=sample({[control]:.8});
        assert.ok(rows.some(row=>basis.parts[row.index].name.includes(part)&&edit(row)[0]>.0007),control);
        assert.ok(rows.filter(row=>!basis.parts[row.index].name.includes(part)).every(row=>edit(row)[0]===0),control);
      }
    }
    if(id==='damheo'){
      const rows=vertices(editor,basis,'gourd');
      for(const [control,target,other] of [['gourdUpper',z=>z>.80,z=>z<.78],['gourdLower',z=>z<.78,z=>z>.81]]){
        const edit=sample({[control]:1});
        assert.ok(rows.some(row=>target(row.point[2])&&edit(row)[0]>.004),control);
        assert.ok(rows.filter(row=>other(row.point[2])||basis.parts[row.index].name.includes('tie')).every(row=>edit(row)[0]===0),control);
      }
    }
  }
});

test('HCE-R1 keeps authored caster grip ownership and staff support with rig, gear and combined changes',async()=>{
  for(const id of ['damheo','sodan']){
    const basis=await localBasis(id), model=await loadGeometry(await read('topview/face-editor/candidates/'+id+'.glb'));
    const editor=characterEditor(model,basis), buffers=editor.createBuffer();
    const zero=newSession(basis,1).parameters, motion=new MotionPose(model.scene,true);
    const anchor=id==='damheo'?'StaffGrip':'BellGrip';
    const pos=n=>use(model,n).getWorldPosition(v());
    const grip=()=>pos(anchor).sub(pos('hand_l')).applyQuaternion(use(model,'hand_l').getWorldQuaternion(new THREE.Quaternion()).invert());
    const gear=id==='damheo'?'staffLength':'bellLength';
    const rig={shoulderSpan:1,upperArmLength:-1,forearmLength:-1,stature:.75};
    for(const values of [rig,{[gear]:1},{[gear]:-1},{...rig,[gear]:-1}]){
      const result=editor.evaluate(buffers,{...zero,...values});
      assert.ok(result.retarget);
      const samples=id==='damheo'?[['Idle',.41],['Walk',.24],['Draw',.39],['Cast',.52],['GourdThrow',.38]]:
        [['Idle',.41],['Walk',.24],['Draw',.39],['BellRite',.52]];
      for(const [name,phase] of samples){
        const clip=model.animations.find(a=>a.name===name), time=clip.duration*phase;
        motion.seek(clip,time);model.scene.updateMatrixWorld(true);
        assert.ok(pos(anchor).distanceTo(pos('hand_l'))<pos(anchor).distanceTo(pos('hand_r')));
        const authored=grip(), height=id==='damheo'?pos('StaffFoot').y:0;
        const hold=use(model,'Held').getWorldQuaternion(new THREE.Quaternion());
        const gourd=id==='damheo'&&name==='GourdThrow'?pos('GourdMouth').sub(pos('hand_r')):null;
        editor.display(result,motion,clip,time);
        assert.ok(grip().distanceTo(authored)<.0025,id+' '+name+' grip');
        assert.ok(use(model,'Held').getWorldQuaternion(new THREE.Quaternion()).angleTo(hold)<.001);
        if(id==='damheo')assert.ok(Math.abs(pos('StaffFoot').y-height)<.003,name+' support');
        if(gourd)assert.ok(pos('GourdMouth').sub(pos('hand_r')).distanceTo(gourd)<.001);
        const first=pos(anchor);
        editor.display(result,motion,clip,time);
        assert.ok(pos(anchor).distanceTo(first)<1e-8);
      }
    }
    const clip=model.animations.find(a=>a.name==='Idle');
    const before=editor.contacts.buildCount;
    for(const skinColor of [-1,-.5,0,.5,1]){
      const result=editor.evaluate(buffers,{...zero,[gear]:.63,skinColor});
      editor.contacts.curves(clip,result);
    }
    assert.equal(editor.contacts.buildCount-before,1);
    editor.contacts.curves(clip,editor.evaluate(buffers,{...zero,[gear]:.60}));
    assert.equal(editor.contacts.buildCount-before,2);
    if(id==='damheo'){
      const death=model.animations.find(a=>a.name==='Death'),time=death.duration*.99;
      motion.seek(death,time);model.scene.updateMatrixWorld(true);
      const released=pos(anchor),wrist=pos('hand_l');
      editor.display(editor.evaluate(buffers,{...zero,...rig}),motion,death,time);
      assert.ok(pos(anchor).distanceTo(released)<.001);
      assert.ok(pos('hand_l').distanceTo(wrist)>.01);
    }
  }
});

test('HCE-R1 retains the live sword palm and mouth during extraction and return',async()=>{
  const id='hwigyeom',basis=await localBasis(id);
  const model=await loadGeometry(await read('topview/face-editor/candidates/'+id+'.glb'));
  const editor=characterEditor(model,basis), motion=new MotionPose(model.scene,true);
  const zero=newSession(basis,1).parameters;
  const pos=n=>use(model,n).getWorldPosition(v());
  const mouthOffset=()=>{
    const heel=pos('SwordHeel'),ray=pos('SwordTip').sub(heel).normalize(), offset=pos('SheathMouth').sub(heel);
    return offset.addScaledVector(ray,-offset.dot(ray)).length();
  };
  const buffer=editor.createBuffer();
  for(const values of [{swordLength:.7,swordCurve:.6},
    {swordLength:-.75,swordCurve:.6,shoulderSpan:1,upperArmLength:-.7,forearmLength:-.7}]){
    const edit=editor.evaluate(buffer,{...zero,...values});
    for(const [name,phase] of [['Draw',.35],['Draw',.50],['Recover',.72]]){
      const clip=model.animations.find(a=>a.name===name), time=clip.duration*phase;
      motion.seek(clip,time);
      editor.display(editor.evaluate(buffer,zero),motion,clip,time);
      const authored=mouthOffset();
      assert.ok(pos('SwordGrip').distanceTo(pos('SwordPalm'))<.001);
      editor.display(edit,motion,clip,time);
      assert.ok(pos('SwordGrip').distanceTo(pos('SwordPalm'))<.0015,name+' right palm');
      assert.ok(pos('SheathHold').distanceTo(pos('SheathPalm'))<.002,name+' left palm');
      assert.ok(Math.abs(mouthOffset()-authored)<.003,name+' mouth passage');
    }
  }
});

function bindParts(editor,basis,result,posed=false){
  const points=new Map(),triangles=new Map();
  const add=(map,role,value)=>{
    if(!map.has(role))map.set(role,[]);
    map.get(role).push(value);
  };
  for(const [meshId,mesh] of editor.meshes.entries()){
    const position=result.edited[meshId].geometry.attributes.position;
    const matrix=new THREE.Matrix4().fromArray(mesh.info.transform);
    const owner=i=>basis.parts[basis.owners[mesh.info.offset+i]].role;
    const local=Array.from({length:position.count},(_,i)=>{
      const {x,y,z}=posed ? mesh.mesh.getVertexPosition(i,v()).applyMatrix4(mesh.mesh.matrixWorld) :
        v().fromBufferAttribute(position,i).applyMatrix4(matrix);
      const point=v().set(x,-z,y);
      add(points,owner(i),point);
      return point;
    });
    const index=mesh.base.index;
    for(let i=0;i<index.count;i+=3){
      const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)];
      if(ids.every(j=>owner(j)===owner(ids[0])))
        add(triangles,owner(ids[0]),ids.map(j=>local[j]));
    }
  }
  return {points,triangles};
}

function hitDepth(triangles,origin,dir){
  let nearest=Infinity;
  const ray=new THREE.Ray(origin,dir), at=v();
  for(const triangle of triangles)
    if(ray.intersectTriangle(...triangle,false,at))nearest=Math.min(nearest,origin.distanceTo(at));
  return nearest;
}

test('HCE-R3 impression edits affect the glabella, brow and throat while preserving the globes',async()=>{
  for(const id of Object.keys(heroes)){
    const basis=await localBasis(id),model=await loadGeometry(await read('topview/face-editor/candidates/'+id+'.glb'));
    const editor=characterEditor(model,basis),zero=newSession(basis,7).parameters;
    const shape=parameters=>bindParts(editor,basis,editor.evaluate(editor.createBuffer(),{...zero,...parameters})).points;
    const neutral=shape({});
    const a=shape({glabellaTension:-1,submentalVolume:-1});
    const b=shape({glabellaTension:1,submentalVolume:1});
    assert.deepEqual(a.get('iris'),b.get('iris'));
    const brow=neutral.get('brow');
    const medial=brow.flatMap((p,i)=>Math.abs(p.x)<.028?[i]:[]);
    assert.ok(medial.length>0,id+' has inner-brow samples');
    assert.ok(Math.max(...medial.map(i=>a.get('brow')[i].z-b.get('brow')[i].z))>.004,id+' medial brow drop');
    const face=neutral.get('face');
    const browHeight=(basis.eye.min[2]+basis.eye.max[2])*.5+.024;
    const glabella=face.flatMap((p,i)=>Math.abs(p.x)<.022&&Math.abs(p.z-browHeight)<.017&&p.y<-.08?[i]:[]);
    assert.ok(Math.max(...glabella.map(i=>a.get('face')[i].y-b.get('face')[i].y))>.005,id+' glabella depth');
    const underneath=face.flatMap((p,i)=>Math.abs(p.x)<.048&&p.z<basis.eye.min[2]-.096&&p.y<-.043?[i]:[]);
    assert.ok(Math.max(...underneath.map(i=>a.get('face')[i].y-b.get('face')[i].y))>.009,id+' submental depth');
    for(const role of ['boots','sleeve','panel'])assert.deepEqual(a.get(role),b.get(role));
  }
});

test('HCE-R2 keeps the cropped cap and low, reshaped eyebrows on their live surface',async()=>{
  for(const id of Object.keys(heroes)){
    const basis=await localBasis(id),model=await loadGeometry(await read('topview/face-editor/candidates/'+id+'.glb'));
    const editor=characterEditor(model,basis), zero=newSession(basis,1).parameters;
    const edited=editor.evaluate(editor.createBuffer(),{...zero,headWidth:.55,headHeight:.45,
      hairHeight:-1,hairWidth:-.62,hairline:-.40,browHeight:-.8,browAngle:.37,browLength:.44,eyeOpeningHeight:.54});
    const {points,triangles}=bindParts(editor,basis,edited), skin=triangles.get('face');
    const center=v().fromArray(basis.surface.scalp.center);
    const scalp=[];
    for(const p of points.get('hair').filter(p=>p.z>basis.eye.max[2]).filter((_,i)=>i%3===0)){
      const d=p.clone().sub(center),radius=d.length();
      if(radius<.025)continue;
      const gap=radius-hitDepth(skin,center,d.normalize());
      if(Number.isFinite(gap))scalp.push(gap);
    }
    assert.ok(scalp.length>=35,id+' scalp coverage');
    assert.ok(Math.min(...scalp)>.001,id+' scalp thickness');
    for(const p of points.get('brow')??[]){
      const depth=hitDepth(skin,v().set(p.x,-.30,p.z),v().set(0,1,0));
      assert.ok(Number.isFinite(depth)&&depth-.30-p.y>.0001,id+' brow projects to skin');
      assert.ok(depth-.30-p.y<.012,id+' brow remains seated');
    }
  }
});

test('HCE-R3 keeps both caster neck surfaces connected beneath the collar in motion',async()=>{
  for(const [id,cut] of [['damheo',1.396],['sodan',1.347]]){
    const basis=await localBasis(id),model=await loadGeometry(await read('topview/face-editor/candidates/'+id+'.glb'));
    const editor=characterEditor(model,basis), pose=new MotionPose(model.scene,true);
    const zero=newSession(basis,7).parameters;
    model.scene.updateMatrixWorld(true);
    const neck=use(model,'neck_01'), rest=neck.matrixWorld.clone().invert();
    const walk=model.animations.find(clip=>clip.name==='Walk'), time=.33*walk.duration;
    const edit=editor.evaluate(editor.createBuffer(),{...zero,neckVolume:-1,neckAngle:1,neckBack:-.65,collarWidth:1});
    pose.seek(walk,time);
    editor.display(edit,pose,walk,time);
    const transform=neck.matrixWorld.clone().multiply(rest);
    const {triangles}=bindParts(editor,basis,edit,true);
    const axis=v().set(0,0,1).transformDirection(transform);
    for(const x of [-.022,0,.022])for(const z of [cut-.029,cut-.006,cut+.009]){
      const point=v().set(x,z,-.32).applyMatrix4(transform);
      const origin=v().set(point.x,-point.z,point.y), view=v().set(axis.x,-axis.z,axis.y);
      assert.ok(hitDepth(triangles.get('face'),origin,view)<.42,id+' skin reaches beneath the collar');
    }
  }
});

test('HCE-R2 fits the upper skirt independently of the waist and opens Sodan’s eyelids',async()=>{
  for(const [id,station] of [['seolo',.963],['sodan',.797]]){
    const basis=await localBasis(id), model=await loadGeometry(await read('topview/face-editor/candidates/'+id+'.glb'));
    const editor=characterEditor(model,basis),zero=newSession(basis,3).parameters;
    const buffer=editor.createBuffer();
    const settings=value=>id==='seolo'?{lowerDepth:value}:{upperSkirtDepth:value,upperSkirtWidth:value};
    const parts=value=>bindParts(editor,basis,editor.evaluate(buffer,{...zero,...settings(value)}));
    const a=parts(-.80),b=parts(.80);
    const dimension=(sample,role,at,axis)=>{
      const positions=sample.points.get(role).filter(p=>Math.abs(p.z-at)<.023).map(p=>p[axis]);
      assert.ok(positions.length>3);
      return Math.max(...positions)-Math.min(...positions);
    };
    assert.ok(dimension(b,'panel',station,'y')-dimension(a,'panel',station,'y')>.11,id+' sectional depth');
    if(id==='sodan'){
      assert.ok(dimension(b,'panel',station,'x')-dimension(a,'panel',station,'x')>.10);
      assert.deepEqual(a.points.get('belt'),b.points.get('belt'));
      const aperture=(value)=>{
        const model=bindParts(editor,basis,editor.evaluate(buffer,{...zero,eyeOpeningHeight:value,eyeOpeningWidth:value*.7}));
        const eye=basis.eye.min.map((x,i)=>(x+basis.eye.max[i])*.5), hits=[];
        for(let y=-11;y<=11;y++){
          const origin=v().set(eye[0],-.27,eye[2]+y*.001);
          if(hitDepth(model.triangles.get('iris'),origin,v().set(0,1,0))+.0001<
            hitDepth(model.triangles.get('face'),origin,v().set(0,1,0)))hits.push(y);
        }
        return Math.max(...hits)-Math.min(...hits);
      };
      assert.ok(aperture(.60)-aperture(-.60)>=4);
    }
  }
});
