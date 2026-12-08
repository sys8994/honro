import {THREE} from '../characters/world-api.mjs';
import {actorGeometryMetadata} from '../src/actor-geometry-data.mjs';
import {placeWrist} from '../src/cutscene-poses.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {hwigyeomWeaponOwner} from '../src/hwigyeom-motion.mjs';

const groups = {
  seolo: [['Bow','SeoloBowGrip','SeoloGripContact'],
    ['Nock','SeoloStringNock','SeoloGripContact'],['Arrow','SeoloArrowNock','SeoloGripContact']],
  hwigyeom: [['Sheath','SheathHold','SheathPalm'],['Sword','SwordGrip','SwordStow']],
  damheo: [['Held','StaffGrip','hand_l'],['Gourd','GourdMouth','pelvis']],
  sodan: [['Held','BellGrip','hand_l']]
};
const smooth=THREE.MathUtils.smoothstep;
const vector=()=>new THREE.Vector3();
const quaternion=()=>new THREE.Quaternion();
const leftArm=['upperarm_l','lowerarm_l','hand_l'];
// The authored spell family from retarget_damheo.py keeps its staff planted.
const staffSpells=new Set(['Cast','WaveCast','Plant','GourdThrow','Draw','WaveDraw','GourdDraw','PlantDraw','Cancel','Recover']);

export function rigContacts(model,basis,objects){
  const sample=new MotionPose(model.scene,true);
  const indices=new Map(basis.nodes.map((n,i)=>[n.name,i]));
  const id=basis.characterId, plans=groups[id];
  const root='Root';
  const cache=new Map();
  let buildCount=0;
  const current=new Map();
  const inverse=new THREE.Matrix3();
  const activeBones=new Set([root,...plans.map(([owner])=>owner)]);
  const names=new Set(['foot_l','foot_r','ball_l','ball_r','toe_l','toe_r','SwordPalm','SwordHeel','SwordTip','SheathMouth',
    'SeoloDrawContact','SeoloBowShelf','SeoloQuiverSocket','StaffFoot','hand_r',
    ...plans.flatMap(([,grip,hand])=>[grip,hand])]);
  const get=name=>objects[indices.get(name)];
  const read=name=>get(name).getWorldPosition(vector());
  const present=[...names].filter(name=>get(name));
  const feet=present.filter(name=>/^(foot|toe|ball)_/.test(name));
  const frameOffsets=new Map();
  const frameRotations=new Map();
  const follow=name=>read(name).sub(current.get(name));
  const adjust=(name,world)=>{
    const index=indices.get(name),object=objects[index];
    if(!object||world.lengthSq()<1e-20)return;
    object.parent.updateWorldMatrix(true,false);
    inverse.setFromMatrix4(object.parent.matrixWorld).invert();
    const value=world.applyMatrix3(inverse);
    if(frameOffsets.has(index))frameOffsets.get(index).add(value);
    else frameOffsets.set(index,value);
    object.position.add(value);
    object.updateWorldMatrix(false,true);
  };
  function rotate(name,from,to){
    const index=indices.get(name), object=objects[index];
    const before=object.quaternion.clone();
    const parentRotation=object.parent.getWorldQuaternion(quaternion());
    const delta=quaternion().setFromUnitVectors(from.normalize(),to.normalize());
    object.quaternion.premultiply(parentRotation.clone().invert().multiply(delta).multiply(parentRotation)).normalize();
    object.updateWorldMatrix(false,true);
    frameRotations.set(index,before.invert().multiply(object.quaternion));
  }

  function bowContact(clip,phase,owner){
    if(owner==='Bow')return null;
    const nocked=clip==='Hold'?1:clip==='Draw'?smooth(phase,.55,1):
      clip==='Release'?1-smooth(phase,0,.23):clip==='Cancel'?smooth(Math.max(0,1-phase/.81),.55,1):0;
    let carry=nocked, quiver=0;
    // The carried arrow is still in the right hand before nocking and
    // during return to the quiver. Nock stays on the string.
    if(owner==='Arrow'){
      if(clip==='Draw'){
        carry=Math.max(carry,smooth(phase,0,.12)*(1-smooth(phase,.52,.55)));
        quiver=(1-smooth(phase,.16,.39))*carry;
      }
      if(clip==='Cancel'){
        carry=Math.max(carry,smooth(phase,.45,.58)*(1-smooth(phase,.91,1)));
        quiver=smooth(phase,.65,.86)*carry;
      }
    }
    return {nocked,carry,quiver};
  }

  function plantStaff(clip,phase){
    const windows=actorGeometryMetadata.damheo.sockets.staffContacts[clip]??[];
    const pin=staffSpells.has(clip)?1:windows.reduce((w,[a,b])=>Math.max(w,
      (a===0?1:smooth(phase,a,a+.06))*(b===1?1:1-smooth(phase,b-.06,b))),0);
    const baseline=current.get('StaffFoot').y;
    const actual=read('StaffFoot').y;
    const groundTravel=/^(?:Walk|Start|Stop|Run|TurnLeft|TurnRight)$/.test(clip);
    if(!pin&&!groundTravel)return;
    const desired=THREE.MathUtils.lerp(actual,baseline,pin);
    const correction=(groundTravel?Math.max(desired,Math.min(baseline,.006)):desired)-actual;
    moveLeftGrip('Held',vector().set(0,correction,0));
  }

  const shaftOffset=(heel,tip,mouth)=>{
    const ray=tip.clone().sub(heel).normalize();
    const offset=mouth.clone().sub(heel);
    const distance=offset.dot(ray);
    return {offset:offset.addScaledVector(ray,-distance),ray,distance};
  };

  function fitSheath(){
    const grip=current.get('SwordGrip');
    const held=1-smooth(grip.distanceTo(current.get('SwordPalm')),.003,.029);
    const carrying=1-smooth(current.get('SheathHold').distanceTo(current.get('SheathPalm')),.031,.074);
    if(!held||!carrying)return;
    const old=shaftOffset(current.get('SwordHeel'),current.get('SwordTip'),current.get('SheathMouth'));
    const length=current.get('SwordHeel').distanceTo(current.get('SwordTip'));
    const edited=shaftOffset(read('SwordHeel'),read('SwordTip'),read('SheathMouth'));
    const contact=held*carrying*smooth(old.distance,-.019,.020)*
      (1-smooth(old.distance,length-.014,length+.040))*(1-smooth(old.offset.length(),.049,.092));
    if(!contact)return;
    // The blade moves with the right palm. Bring the supporting wrist and
    // the sheath slot along the authored path across the blade.
    const target=old.offset.applyQuaternion(quaternion().setFromUnitVectors(old.ray,edited.ray));
    moveLeftGrip('Sheath',target.sub(edited.offset).multiplyScalar(contact));
  }

  function moveLeftGrip(owner,correction){
    if(correction.lengthSq()<1e-12)return;
    const [arm,elbow,hand]=leftArm.map(get);
    const wrist=read('hand_l');
    const shoulder=arm.getWorldPosition(vector());
    const hinge=elbow.getWorldPosition(vector());
    const pole=hinge.clone().sub(shoulder);
    const want=wrist.clone().add(correction);
    if(owner==='Held'){
      const reach=wrist.distanceTo(hinge)+hinge.distanceTo(shoulder)-.004;
      const ray=want.clone().sub(shoulder);
      ray.y=0;
      const vertical=want.y-shoulder.y;
      const horizontal=Math.sqrt(Math.max(0,reach*reach-vertical*vertical));
      // Preserve the staff height if a vertical-only edit exceeds reach.
      if(ray.length()>horizontal){
        want.x=shoulder.x+ray.setLength(horizontal).x;
        want.z=shoulder.z+ray.z;
      }
    }
    const joints=[arm,elbow,hand], base=joints.map(o=>o.quaternion.clone());
    placeWrist(arm,elbow,hand,want,pole);
    for(const [i,joint] of joints.entries())
      frameRotations.set(indices.get(leftArm[i]),base[i].invert().multiply(joint.quaternion));
    adjust(owner,read('hand_l').sub(wrist));
  }

  function build(clip,{offsets,grounded,parameters}){
    buildCount++;
    const times=new Set([0,Math.fround(clip.duration)]);
    for(let i=1;i<clip.duration*24;i++)times.add(Math.fround(i/24));
    for(const track of clip.tracks)if(
      track.name.endsWith('.position')&&activeBones.has(track.name.slice(0,-9))||
      (id==='seolo'?['Arrow']:id==='damheo'||id==='hwigyeom'?leftArm:[]).some(name=>track.name===name+'.quaternion'))
      for(const time of track.times)times.add(time);
    const drawing=clip.name.endsWith('Draw'), returning=clip.name.endsWith('Recover')||clip.name==='RecoverLeft';
    const sheathAction=id==='hwigyeom'&&(drawing||returning);
    const sorted=Float32Array.from([...times].sort((a,b)=>a-b));
    const rows=new Map(), rotations=new Map();
    const holdRotation=(index,delta,frame)=>{
      if(!rotations.has(index)){
        const row=new Float32Array(sorted.length*4);
        for(let k=3;k<row.length;k+=4)row[k]=1;
        rotations.set(index,row);
      }
      delta.toArray(rotations.get(index),frame*4);
    };
    for(const [frame,time] of sorted.entries()){
      sample.seek(clip,time);
      model.scene.updateMatrixWorld(true);
      for(const name of present)current.set(name,read(name));
      for(const [i,object] of objects.entries())if(object)object.position.add(offsets.local[i]);
      model.scene.updateMatrixWorld(true);
      frameOffsets.clear(); frameRotations.clear();
      const freeFall=/^(AirLoop|Fall|Jump|Death)/.test(clip.name);
      if(grounded&&!freeFall&&feet.length){
        const baseline=Math.min(...feet.map(name=>current.get(name).y));
        const shaped=Math.min(...feet.map(name=>read(name).y));
        adjust(root,vector().set(0,baseline-shaped,0));
      }
      const phase=time/clip.duration;
      for(const [owner,grip,hand] of plans){
        if(!current.has(grip)||!current.has(hand))continue;
        let delta=follow(hand);
        if(id==='seolo'){
          const state=bowContact(clip.name,phase,owner);
          if(state){
            const shelf=follow('SeoloBowShelf');
            delta=shelf.lerp(follow('SeoloDrawContact'),state.carry).lerp(follow('SeoloQuiverSocket'),state.quiver);
            if(owner==='Arrow'&&state.nocked>.001&&get(owner).getWorldScale(vector()).lengthSq()>.01){
              const point=current.get(grip).clone().add(delta);
              const old=current.get('SeoloBowShelf').clone().sub(current.get(grip));
              const line=read('SeoloBowShelf').sub(point);
              if(old.lengthSq()>.0025&&line.lengthSq()>.0025)rotate(owner,old,line);
            }
          }
        }
        if(id==='hwigyeom'){
          if(owner==='Sheath'){
            const distance=current.get(grip).distanceTo(current.get(hand));
            delta=follow(grip).lerp(delta,1-smooth(distance,.049,.083));
          }else{
            const holder=hwigyeomWeaponOwner(clip.name,phase);
            if(sheathAction){
              const right=current.get(grip).distanceTo(current.get('SwordPalm'));
              delta.lerp(follow('SwordPalm'),1-smooth(right,.002,.043));
            }else if(holder==='hand_r')delta=follow('SwordPalm');
          }
        }
        if(id==='damheo'){
          if(owner==='Held'&&clip.name==='Death'){
            delta=follow(grip).lerp(delta,1-smooth(phase,.47,.95));
          }
          if(owner==='Gourd'){
            const throwPhase=clip.name==='GourdDraw'?.24*phase:clip.name==='GourdThrow'?phase:0;
            const pull=smooth(throwPhase,.02,.15)*(1-smooth(throwPhase,.49,.57));
            if(get(owner).getWorldScale(vector()).lengthSq()<.01)continue;
            const stow=vector().set(0,.014,-.023).multiplyScalar(parameters.gourdPosition??0)
              .applyQuaternion(get('pelvis').getWorldQuaternion(quaternion()));
            delta.add(stow).lerp(follow('hand_r'),pull);
          }
        }
        const target=current.get(grip).clone().add(delta);
        adjust(owner,target.sub(read(grip)));
      }
      if(sheathAction)fitSheath();
      if(id==='damheo')plantStaff(clip.name,phase);
      for(const [i,delta] of frameOffsets){
        if(!rows.has(i))rows.set(i,new Float32Array(sorted.length*3));
        delta.toArray(rows.get(i),frame*3);
      }
      for(const [i,delta] of frameRotations)holdRotation(i,delta,frame);
    }
    const absolute=new Map();
    for(const [i,row] of rotations){
      const object=objects[i];
      const track=clip.tracks.find(t=>t.name===object.name+'.quaternion');
      const interpolant=track?.createInterpolant();
      // A missing track has no animated base. MotionPose resets it to bind.
      const base=quaternion(), delta=quaternion();
      if(!interpolant){sample.seek(clip,0);base.copy(object.quaternion);}
      const values=new Float32Array(row.length);
      for(const [frame,time] of sorted.entries()){
        if(interpolant)base.fromArray(interpolant.evaluate(time));
        base.clone().multiply(delta.fromArray(row,frame*4)).normalize().toArray(values,frame*4);
      }
      absolute.set(i,values);
    }
    return {times:sorted,rows,rotations,absolute};
  }

  function curves(clip,{retarget}){
    // One editor owns one immutable asset/clip set. Bound cached variations
    // across all clips to avoid retaining every intermediate slider value.
    const key=clip.name+'|'+retarget.key;
    const value=cache.get(key)??build(clip,retarget);
    cache.delete(key);
    cache.set(key,value);
    if(cache.size>32)cache.delete(cache.keys().next().value);
    return value;
  }

  function apply(clip,time,result){
    const {times,rows,absolute}=curves(clip,result);
    let next=times.findIndex(t=>t>=time);
    if(next<0)next=times.length-1;
    const previous=Math.max(0,next-1);
    const t=next===previous?0:THREE.MathUtils.clamp((time-times[previous])/(times[next]-times[previous]),0,1);
    const shift=vector();
    for(const [i,row] of rows){
      const a=3*previous,b=3*next;
      shift.set(THREE.MathUtils.lerp(row[a],row[b],t),THREE.MathUtils.lerp(row[a+1],row[b+1],t),
        THREE.MathUtils.lerp(row[a+2],row[b+2],t));
      objects[i].position.add(shift);
    }
    const a=quaternion(),b=quaternion();
    for(const [i,row] of absolute)
      objects[i].quaternion.copy(a.fromArray(row,previous*4).slerp(b.fromArray(row,next*4),t));
  }
  return {curves,apply,get buildCount(){return buildCount;}};
}
