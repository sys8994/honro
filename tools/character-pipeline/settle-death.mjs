// The dead lay as stiff as they fell: held off the ground by the tip of a
// scabbard, an elbow or a lock of hair, legs and arms in the air. Here every
// limb and whatever is carried gives way, joint by joint from the trunk out,
// until it lies on the ground the trunk lies on.
//   HONRO_GLTF_TOOLS=<folder with node_modules> node tools/character-pipeline/settle-death.mjs <in.glb> <out.glb>
// Afterwards: topview/tools/sample-actor-geometry.mjs --settled <IDs...>
import {createRequire} from 'node:module';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {THREE as T} from '../../topview/characters/world-api.mjs';
import {parseModel} from './face-lite-glb.mjs';

const trunk=/^(hips|core|chest)$/;
// What yields, how far (degrees), in the order it is laid down.
const yields=[[/^head$/,28],[/^thigh/,70],[/^shin/,80],[/^boot/,24],[/^arm/,85],[/^fore/,75],[/^hand/,40],[/^(tool|grip|blade|shield|pick|chisel|draw|sheath)$/,175]];
// Cloth that hangs where it falls and only makes way for the ground.
const drapes=[[/^bag/,70]];
export const carried=/^(hem|cord|bag|curl|tool|grip|blade|shield|pick|chisel|draw|follow|Bow|Held|Gourd|Quiver|Arrow|Skirt|Bell|Sword|[Ss]heath)/;

// Vertices of a rig by the joint that mostly holds each.
export function fleshOf(scene){
  const groups=new Map();
  scene.traverse(part=>{
    if(!part.isSkinnedMesh)return;
    const {skinIndex,skinWeight,position}=part.geometry.attributes;
    for(let i=0;i<position.count;i++){
      let best=0;for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,best))best=j;
      const name=part.skeleton.bones[skinIndex.getComponent(i,best)].name;
      (groups.get(name)??groups.set(name,[]).get(name)).push([part,i]);
    }
  });
  return groups;
}
// A cape hangs on the chest's own joint: whoever wears one lies on their back, not on its folds.
export const caped=/^taerok$/;
const point=new T.Vector3();
export const heights=list=>list.map(([part,i])=>part.getVertexPosition(i,point).applyMatrix4(part.matrixWorld).y).sort((a,b)=>a-b);
export const low=(sorted,share)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*share))];

// A skirt is hung on the hips, beside the thighs: what turns a thigh carries
// the cloth over it about the same joint, a piece in front half with each.
const turn=new T.Quaternion(),pivot=new T.Vector3();
function carry(place,facing,side,legs){
  const share=T.MathUtils.clamp(.5+side/2,0,1);
  turn.copy(legs[1].turn).slerp(legs[0].turn,share);pivot.lerpVectors(legs[1].hip,legs[0].hip,share);
  return [place.clone().sub(pivot).applyQuaternion(turn).add(pivot),turn.clone().multiply(facing)];
}
const sideOf=(place,legs)=>(place.x-(legs[0].hip.x+legs[1].hip.x)/2)/((legs[0].hip.x-legs[1].hip.x)/2);

export function settle(scene,cape=false){
  const straight=hinges(scene);
  const flesh=fleshOf(scene),bone=name=>scene.getObjectByName(name),up=new T.Vector3(0,1,0);
  scene.updateWorldMatrix(true,true);
  const floor=low(heights([...flesh].filter(([name])=>(cape?/^hips$/:trunk).test(name)).flatMap(([,list])=>list)),.03);
  const settled=new Map(),poles=new Set(),shifted=new Map();
  const thighs=['thighL','thighR'].map(bone),before=thighs.map(thigh=>thigh.quaternion.clone());
  for(const [kind,most,drape] of [...yields,...drapes.map(row=>[...row,true])])for(const name of [...flesh.keys()].filter(name=>kind.test(name)).sort()){
    const joint=bone(name),at=joint.getWorldPosition(new T.Vector3()),list=[...flesh.get(name)];
    // A straight leg comes down as one: a thigh laid alone left the shin
    // nothing but to break the knee.
    if(/^(thigh|arm)/.test(name))for(const [part,own] of flesh)if(part.endsWith(name.at(-1))&&(name.startsWith('thigh')?/^(shin|boot)[LR]$/:/^(fore|hand)[LR]$/).test(part))list.push(...own);
    const spots=list.map(([part,i])=>part.getVertexPosition(i,new T.Vector3()).applyMatrix4(part.matrixWorld).sub(at));
    const middle=spots.reduce((sum,p)=>sum.add(p),new T.Vector3()).divideScalar(spots.length);
    // A child joint gives a limb its true line; an end part has only its own mass.
    const next=joint.children.find(child=>child.isBone&&/^(shin|boot|fore|hand)/.test(child.name));
    const line=next?next.getWorldPosition(new T.Vector3()).sub(at):middle,length=Math.max(...spots.map(p=>p.length()));
    const axis=new T.Vector3().crossVectors(line,up);
    // What points straight down falls outward, whichever way that is.
    if(axis.lengthSq()<.04*line.lengthSq())axis.crossVectors(at.clone().sub(bone('core').getWorldPosition(new T.Vector3())).setY(0),up);
    if(axis.lengthSq()<1e-6)continue;
    axis.normalize();
    // A weapon falls beside its owner, not across the neck; a shield slides
    // off the arm and lies face up beyond it.
    if(name==='blade'||name==='shield'){
      const middle=bone('core').getWorldPosition(new T.Vector3()),along=bone('head').getWorldPosition(new T.Vector3()).sub(bone('hips').getWorldPosition(new T.Vector3())).setY(0).normalize();
      along.addScaledVector(at.clone().sub(middle).setY(0).projectOnPlane(along).normalize(),.16).normalize();
      const frame=joint.getWorldQuaternion(new T.Quaternion());
      if(name==='shield'){
        const out=at.clone().sub(middle).setY(0).projectOnPlane(along).normalize(),across=new T.Vector3().crossVectors(along,up);
        joint.quaternion.copy(joint.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(across,along,up))));
        joint.position.copy(joint.parent.worldToLocal(at.clone().addScaledVector(out,.42).setY(floor)));
        joint.updateWorldMatrix(false,true);
        joint.position.copy(joint.parent.worldToLocal(joint.getWorldPosition(new T.Vector3()).setY(2*floor-heights(list)[0])));
        shifted.set(name,joint.position.clone());
      }else{
        const lay=new T.Quaternion().setFromUnitVectors(line.clone().normalize(),along);
        joint.quaternion.multiply(frame.clone().invert().multiply(lay).multiply(frame)).normalize();
      }
      settled.set(name,joint.quaternion.clone());poles.add(name);
      continue;
    }
    const loose=spots.filter(p=>p.length()>.35*length);
    let best=null;
    const frame=joint.getWorldQuaternion(new T.Quaternion()),back=frame.clone().invert(),limit=straight.get(name);
    for(let a=-most;a<=most;a++){
      const turn=new T.Quaternion().setFromAxisAngle(axis,a*Math.PI/180);
      if(limit){
        const bent=joint.quaternion.clone().multiply(back.clone().multiply(turn).multiply(frame)),held=limit(bent);
        if(held!==bent)turn.copy(frame).multiply(joint.quaternion.clone().invert()).multiply(held).multiply(back).normalize();
      }
      const ys=loose.map(p=>p.clone().applyQuaternion(turn).y+at.y).sort((x,y)=>x-y),under=Math.max(0,floor-low(ys,.04));
      // Hangs as low as it can, but on the ground, and turns no more than it must.
      const cost=drape?Math.max(0,floor-ys[0]):ys[ys.length>>1]-floor+under*6+Math.abs(a)*.0002;
      if(!best||cost<best.cost)best={cost,turn};
    }
    if(drape&&best.turn.w>.99999)continue;
    joint.quaternion.multiply(back.clone().multiply(best.turn).multiply(frame)).normalize();
    joint.updateWorldMatrix(false,true);
    settled.set(name,joint.quaternion.clone());
  }
  const legs=thighs.map((thigh,i)=>({hip:thigh.position,turn:thigh.quaternion.clone().multiply(before[i].invert())})),sides=new Map();
  for(const name of flesh.keys())if(/^hem/.test(name)){
    const hem=bone(name),side=sideOf(hem.position,legs),[place,facing]=carry(hem.position,hem.quaternion,side,legs);
    sides.set(name,side);hem.position.copy(place);hem.quaternion.copy(facing);hem.updateWorldMatrix(false,true);
  }
  // Knots of a cord and pieces of a hem stand each on their own: one below
  // ground is raised.
  const raised=new Map();
  for(const [name,list] of flesh)if(/^(cord|hem)/.test(name)){
    const lift=floor+.01-heights(list)[0],joint=bone(name);
    if(lift>0)raised.set(name,up.clone().multiplyScalar(lift).applyMatrix3(new T.Matrix3().setFromMatrix4(joint.parent.matrixWorld.clone().invert())));
  }
  return {settled,raised,sides,poles,shifted};
}

// A dead knee or elbow may go a hair past straight, no more. Returns what takes
// a joint that bent past it back to its limit, in its parent's frame.
const PAST=.08;
export function hinges(scene){
  let skeleton;scene.traverse(o=>{if(o.isSkinnedMesh)skeleton??=o.skeleton;});
  const bind=new Map(skeleton.bones.map((bone,i)=>[bone.name,skeleton.boneInverses[i].clone().invert()]));
  const at=name=>new T.Vector3().setFromMatrixPosition(bind.get(name)),facing=name=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(bind.get(name)));
  const front=at('thighL').sub(at('thighR')).cross(at('armL').lerp(at('armR'),.5).sub(at('hips'))).normalize();
  return new Map(['shinL','shinR','foreL','foreR'].filter(name=>bind.has(name)&&scene.getObjectByName(name)).flatMap(name=>{
    const joint=scene.getObjectByName(name),next=joint.children.find(child=>/^(boot|hand)/.test(child.name)&&bind.has(child.name));
    if(!next)return [];
    const long=at(next.name).sub(at(name)).normalize(),own=facing(name),parent=facing(joint.parent.name),back=parent.clone().invert();
    const hinge=long.clone().cross(front).normalize().multiplyScalar(/^shin/.test(name)?-1:1);
    const line=long.clone().applyQuaternion(own.clone().invert());
    return [[name,q=>{
      const moved=line.clone().applyQuaternion(q).applyQuaternion(parent),flex=Math.atan2(long.clone().cross(moved).dot(hinge),long.dot(moved));
      return flex<-PAST?back.clone().multiply(new T.Quaternion().setFromAxisAngle(hinge,-PAST-flex)).multiply(parent).multiply(q).normalize():q;
    }]];
  }));
}

// A scabbard modelled as part of the trunk stood in the ground under whoever
// fell on it. It gets a joint of its own at the belt.
function hangScabbard(doc){
  const root=doc.getRoot(),skin=root.listSkins()[0],joints=skin.listJoints(),core=joints.findIndex(j=>j.getName()==='core');
  const inverse=skin.getInverseBindMatrices(),coreInverse=new T.Matrix4().fromArray(inverse.getElement(core,[]));
  for(const mesh of root.listMeshes())for(const prim of mesh.listPrimitives()){
    const at=prim.getAttribute('POSITION'),index=prim.getIndices().getArray(),set=prim.getAttribute('JOINTS_0'),weight=prim.getAttribute('WEIGHTS_0');
    const spots=Array.from({length:at.getCount()},(_,i)=>new T.Vector3(...at.getElement(i,[])));
    // Pieces: vertices joined by faces, or sharing a place across a seam.
    const parent=spots.map((_,i)=>i),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;},places=new Map();
    spots.forEach((p,i)=>{const key=p.toArray().map(v=>v.toFixed(4)).join();places.has(key)?parent[find(i)]=find(places.get(key)):places.set(key,i);});
    for(let i=0;i<index.length;i+=3){parent[find(index[i])]=find(index[i+1]);parent[find(index[i+1])]=find(index[i+2]);}
    const pieces=new Map();spots.forEach((_,i)=>{const r=find(i);(pieces.get(r)??pieces.set(r,[]).get(r)).push(i);});
    const rigid=i=>{const j=set.getElement(i,[]),w=weight.getElement(i,[]);return j.every((joint,k)=>w[k]<.01||joint===core);};
    const long=[...pieces.values()].filter(list=>list.every(rigid)).map(list=>({list,box:new T.Box3().setFromPoints(list.map(i=>spots[i]))}))
      .filter(({box})=>box.getSize(new T.Vector3()).length()>.5);
    if(!long.length)continue;
    const {box}=long.sort((a,b)=>b.box.getSize(new T.Vector3()).length()-a.box.getSize(new T.Vector3()).length())[0],near=box.clone().expandByScalar(.02);
    const own=[...pieces.values()].filter(list=>list.every(i=>rigid(i)&&near.containsPoint(spots[i]))).flat();
    // It hangs from its upper end.
    const top=own.map(i=>spots[i]).sort((a,b)=>b.y-a.y).slice(0,Math.ceil(own.length*.15)),pivot=top.reduce((sum,p)=>sum.add(p),new T.Vector3()).divideScalar(top.length);
    const joint=doc.createNode('sheath').setTranslation(pivot.clone().applyMatrix4(coreInverse).toArray());
    joints[core].addChild(joint);skin.addJoint(joint);
    const all=[...inverse.getArray(),...new T.Matrix4().makeTranslation(...joint.getTranslation()).invert().multiply(coreInverse).toArray()];
    inverse.setArray(new Float32Array(all));
    for(const i of own){set.setElement(i,[joints.length,0,0,0]);weight.setElement(i,[1,0,0,0]);}
  }
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const need=createRequire(path.join(process.env.HONRO_GLTF_TOOLS??process.cwd(),'x.js'));
  const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions'),{MeshoptEncoder,MeshoptDecoder}=need('meshoptimizer');
  await MeshoptEncoder.ready;await MeshoptDecoder.ready;
  const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
  const [source,output]=process.argv.slice(2),doc=await io.read(source);
  if(/npc_(soldier|gwakjin)/.test(source))hangScabbard(doc);
  const gltf=await parseModel(Buffer.from(await io.writeBinary(doc)));
  const mixer=new T.AnimationMixer(gltf.scene),death=gltf.animations.find(clip=>clip.name==='Death'),action=mixer.clipAction(death).play();
  action.time=death.duration*.999;mixer.update(0);
  const {settled,raised,sides,poles,shifted}=settle(gltf.scene,caped.test(path.basename(source,'.glb'))),straight=hinges(gltf.scene),clip=doc.getRoot().listAnimations().find(a=>a.getName()==='Death');
  const tracks=path=>new Map(clip.listChannels().filter(c=>c.getTargetPath()===path).map(c=>[c.getTargetNode().getName(),c])),rows=tracks('rotation'),places=tracks('translation');
  const times=[...rows.get('core').getSampler().getInput().getArray()],end=times.at(-1),buffer=doc.getRoot().listBuffers()[0];
  const input=doc.createAccessor().setType('SCALAR').setArray(new Float32Array(times)).setBuffer(buffer);
  // A sheathed blade turns with its scabbard.
  const blade=settled.has('sheath')&&doc.getRoot().listNodes().find(n=>n.getName()==='tool');
  if(blade)settled.delete('tool');
  const write=(node,target,type,array)=>{
    const sampler=doc.createAnimationSampler().setInput(input).setInterpolation('LINEAR').setOutput(doc.createAccessor().setType(type).setNormalized(type==='VEC4').setArray(array).setBuffer(buffer));
    const channel=clip.listChannels().find(c=>c.getTargetNode()===node&&c.getTargetPath()===target);
    if(channel)channel.setSampler(sampler);
    else clip.addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(target).setSampler(sampler));
    clip.addSampler(sampler);
  };
  // What hangs lowest meets the ground first.
  const fallen=(time,first)=>first?T.MathUtils.smoothstep(time/end,.42,.8):T.MathUtils.smoothstep(time/end,.56,.9);
  const dropped=time=>T.MathUtils.smoothstep(time/end,.08,.72);
  const packed=values=>Int16Array.from(values,v=>Math.round(v*32767));
  const named=name=>doc.getRoot().listNodes().find(n=>n.getName()===name);
  const read=(channel,size,still)=>{
    if(!channel)return ()=>still;
    const sampler=channel.getSampler(),Track=size===4?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
    const at=new Track('x.y',[...sampler.getInput().getArray()],Array.from({length:sampler.getOutput().getCount()},(_,k)=>sampler.getOutput().getElement(k,[])).flat()).createInterpolant(new Float32Array(size));
    return time=>[...at.evaluate(time)];
  };
  const turned=['thighL','thighR'].map(name=>{
    const node=named(name),was=read(rows.get(name),4,node.getRotation()),want=settled.get(name);
    return {hip:new T.Vector3(...node.getTranslation()),at(time){const from=new T.Quaternion(...was(time)).normalize();return from.clone().slerp(want,fallen(time)).multiply(from.invert());}};
  });
  for(const name of new Set([...sides.keys(),...raised.keys()])){
    const node=named(name),place=read(places.get(name),3,node.getTranslation()),facing=read(rows.get(name),4,node.getRotation()),spots=[],turns=[];
    let last=null;
    for(const time of times){
      let spot=new T.Vector3(...place(time)),q=new T.Quaternion(...facing(time)).normalize();
      if(sides.has(name))[spot,q]=carry(spot,q,sides.get(name),turned.map(leg=>({hip:leg.hip,turn:leg.at(time)})));
      if(raised.has(name))spot.addScaledVector(raised.get(name),fallen(time,/^cord/.test(name)));
      if(last&&last.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);
      last=q;spots.push(...spot.toArray());turns.push(...q.toArray());
    }
    write(node,'translation','VEC3',new Float32Array(spots));
    if(sides.has(name))write(node,'rotation','VEC4',packed(turns));
  }
  for(const [name,want] of settled){
    const node=doc.getRoot().listNodes().find(n=>n.getName()===name),old=rows.get(name)?.getSampler();
    const track=old&&new T.QuaternionKeyframeTrack('x.quaternion',[...old.getInput().getArray()],Array.from({length:old.getOutput().getCount()},(_,k)=>old.getOutput().getElement(k,[])).flat()).createInterpolant(new Float32Array(4));
    const values=[];let last=null;
    for(const time of times){
      const from=new T.Quaternion(...(track?track.evaluate(poles.has(name)?0:time):node.getRotation())).normalize();
      let q=from.slerp(want,poles.has(name)?dropped(time):fallen(time,carried.test(name))).normalize();
      q=straight.get(name)?.(q)??q;
      if(last&&last.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);
      last=q;values.push(...q.toArray());
    }
    write(node,'rotation','VEC4',packed(values));
    if(shifted.has(name)){
      const from=new T.Vector3(...(read(places.get(name),3,node.getTranslation())(0)));
      write(node,'translation','VEC3',new Float32Array(times.flatMap(time=>from.clone().lerp(shifted.get(name),dropped(time)).toArray())));
    }
    if(name==='sheath'&&blade){
      const hilt=new T.Vector3(...node.getTranslation()),reach=new T.Vector3(...blade.getTranslation()).sub(hilt),rest=new T.Quaternion(...blade.getRotation()),turns=times.map((_,k)=>new T.Quaternion(...values.slice(k*4,k*4+4)));
      write(blade,'translation','VEC3',new Float32Array(turns.flatMap(q=>reach.clone().applyQuaternion(q).add(hilt).toArray())));
      write(blade,'rotation','VEC4',packed(turns.flatMap(q=>q.clone().multiply(rest).toArray())));
    }
  }
  // What only the old fall used.
  for(const sampler of clip.listSamplers())if(!clip.listChannels().some(c=>c.getSampler()===sampler))sampler.dispose();
  for(const accessor of doc.getRoot().listAccessors())if(accessor.listParents().every(parent=>parent===doc.getRoot()))accessor.dispose();
  await io.write(output,doc);
}
