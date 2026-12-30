// Independent of the Blender authoring curves. Measure the exported skin,
// bind-relative segments and the same interpolation used for live actors.
import {THREE as T} from '../../topview/characters/world-api.mjs';
import {MotionPose} from '../../topview/src/motion-pose.mjs';
import {loadActor,manifest,loopClips} from './clips.mjs';
import {displayRate} from './detect.mjs';

// What is meant to move apart from its bone, leave the ground or lie in it.
const habits={
  minecart:{loose:{load:.06},apart:true},haul_cart:{loose:{load:.06},apart:true},
  stoneLantern:{loose:{lid:.06,crown:.06},apart:true,hops:.16},
  // It rests on a paddle, then on the rim between two.
  waterwheel:{rests:.04,buried:.036,trunkless:true},
  seaLamp:{loose:{bell:.09},apart:true,hovers:true},
  resonance:{loose:{arc:Infinity},apart:true,buried:.045,trunkless:true},
  mudCrab:{apart:.05},
  // Its sinkers and the heap it stands in are half in the mud; thrown, the net's foot digs in.
  netGhost:{apart:true,buried:.2,sunk:{Attack:.52},trunkless:true},
};
export const creatureKinds=Object.keys(manifest).filter(k=>manifest[k].creatureFamily);
const v=()=>new T.Vector3();
const origin=m=>v().setFromMatrixPosition(m);

export async function auditCreature(kind,inject){
  const own=habits[kind]??{};
  const {scene,clips}=await loadActor(kind),pose=new MotionPose(scene,true);
  const {creatureFamily:family,strideM,geometry:{downed}}=manifest[kind];
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
  const {bones,boneInverses}=mesh.skeleton;
  const bind=boneInverses.map(m=>m.clone().invert());
  const rest=bones.map((b,i)=>b.parent.isBone?boneInverses[bones.indexOf(b.parent)].clone().multiply(bind[i]):null);
  const parts=Object.fromEntries(bones.map(b=>[b.name,b]));
  const {attributes:{position,skinIndex,skinWeight},index}=mesh.geometry;
  const names=Array.from({length:position.count},(_,i)=>bones[skinIndex.getX(i)].name);
  const points=names.map(v),edges=[];
  for(let i=0;i<index.count;i++){
    const a=index.getX(i),b=index.getX(i%3===2?i-2:i+1);
    if(names[a]===names[b]&&skinWeight.getX(a)===1&&skinWeight.getX(b)===1)continue;
    const len=v().fromBufferAttribute(position,a).distanceTo(v().fromBufferAttribute(position,b));
    edges.push([a,b,len]);
  }
  // Find the leading edge in the actual weighted mandible. Test its
  // displacement in the skull frame, independent of world pitch or roll.
  const jaw=names.reduce((best,n,i)=>n==='jaw'&&(best<0||position.getZ(i)>position.getZ(best))?i:best,-1);
  const errors=new Map(),prev=new Map(),paws=new Map();
  let clip,phase,frames=0;
  function fail(reason,bone,value){
    const key=[clip,reason,bone].join('/');
    if(!errors.has(key))errors.set(key,{kind,clip,phase:+phase.toFixed(3),reason,bone,value});
  }
  function inspect(blend){
    inject?.(parts,clip,phase);
    scene.updateMatrixWorld(true);
    for(const [i,b] of bones.entries()){
      const q=b.quaternion,last=prev.get(b);
      if(!Number.isFinite(b.matrixWorld.determinant())||Math.abs(q.lengthSq()-1)>.001||
         b.scale.distanceTo(new T.Vector3(1,1,1))>.005)fail('invalid transform',b.name);
      if(last&&q.angleTo(last)>.6)fail('flip',b.name,q.angleTo(last));
      prev.set(b,q.clone());
      if(!rest[i])continue;
      const drift=b.position.distanceTo(origin(rest[i]));
      const slack=clip.endsWith('Death')&&own.apart?own.apart===true?Infinity:own.apart:Object.entries(own.loose??{}).find(([n])=>b.name.startsWith(n))?.[1]??.004;
      if(drift>slack)fail('detached',b.name,drift);
      if(q.angleTo(new T.Quaternion().setFromRotationMatrix(rest[i]))>2.65)fail('joint turn',b.name);
    }
    let floor=Infinity,body=Infinity;
    const soles={};
    for(let i=0;i<points.length;i++){
      const y=mesh.getVertexPosition(i,points[i]).applyMatrix4(mesh.matrixWorld).y;
      floor=Math.min(floor,y);
      const n=names[i];
      if(n==='core'||kind==='empty_bier'&&n==='crown')body=Math.min(body,y);
      if(n.endsWith('paw'))soles[n]=Math.min(soles[n]??Infinity,y);
    }
    if(family==='quadruped'){
      if(jaw<0)fail('missing mandible','jaw');
      else{
        const muzzle=points[jaw].clone().applyMatrix4(parts.head.matrixWorld.clone().invert())
          .applyMatrix4(bind[bones.indexOf(parts.head)]);
        const lift=muzzle.y-position.getY(jaw);
        if(lift>.004)fail('jaw through snout','jaw',lift);
      }
    }
    if(!Number.isFinite(floor))fail('invalid skin');
    for(const [a,b,len] of edges){
      const next=points[a].distanceTo(points[b]);
      // A sleeve may span most of a forearm in a single edge. Check both
      // stretch and collapse on long spans, without amplifying tiny folds.
      if(next>len*2.6+.045||len>.09&&(next>2*len||next<len*.12))fail('skin seam',names[a],next);
    }
    // Aerial actors may fly below their origin. Ground is meaningful on
    // touchdown, after HPX's airborne hold, and for loaded legs or bases.
    const death=clip.endsWith('Death');
    if(death&&!blend){
      const s=downed.groundOffsets,t=phase*(s.length-1),j=Math.min(s.length-2,Math.floor(t));
      const gap=floor+s[j]+(t-j)*(s[j+1]-s[j]);
      if(Math.abs(gap)>.032)fail('fallen contact','skin',gap);
      // A folded wing/garment can lie beneath the trunk, but one extended
      // tip cannot suspend the mass. The bier has a load-bearing roof.
      if(phase===1&&!own.trunkless&&body-floor>.08)fail('unsupported trunk','core',body-floor);
    }
    if(!death&&!blend&&(family==='quadruped'||family==='frame'&&kind!=='empty_bier'&&!own.hovers)&&(floor<-(own.sunk?.[clip]??own.buried??.024)||floor>(clip==='Walk'&&own.hops||own.rests||.024)))
      fail('support','skin',floor);
    if(!death&&!blend&&['spirit','lamp','apparition'].includes(family)&&floor<-(own.sunk?.[clip]??own.buried??.02))fail('buried cloth','skin',floor);
    const pos=n=>origin(parts[n].matrixWorld);
    for(const side of ['L','R']){
      if(family==='wing'){
        const shoulder=parts['wing'+side],tip=parts['tip'+side];
        const offset=parts.core.worldToLocal(pos(tip.name)).sub(parts.core.worldToLocal(pos(shoulder.name)));
        const direction=tip.position.clone().applyQuaternion(new T.Quaternion().setFromRotationMatrix(rest[bones.indexOf(shoulder)]));
        if(offset.dot(direction)<=0)fail('wing inversion',tip.name);
      }
      if(family!=='quadruped'||death)continue;
      for(const end of ['front','rear']){
        const limb=end+side,paw=limb+'paw',knee=pos(limb+1),foot=pos(paw);
        const hinge=knee.clone().sub(pos(limb+0)).cross(foot.clone().sub(knee));
        if(hinge.x*(end==='front'?-1:1)<=0)fail('reversed bend',limb,hinge.x);
        if(clip!=='Walk')continue;
        // Infer stance from the sole rather than the producer's gait clock.
        // Ignore the contact margins at touchdown and lift-off.
        if(soles[paw]>.006){paws.delete(paw);continue;}
        foot.z+=strideM*phase;
        if(!paws.has(paw))paws.set(paw,foot);
        const slip=foot.distanceTo(paws.get(paw));
        if(slip>.029)fail('planted slide',paw,slip);
      }
    }
    frames++;
  }
  for(const [name,action] of clips){
    clip=name;prev.clear();
    const count=Math.ceil(action.duration*displayRate);
    for(let i=0;i<=count;i++){
      phase=i/count;
      pose.applyClip(action,phase*action.duration);
      inspect(false);
    }
  }
  for(const pair of ['Idle Walk','Walk Prepare','Prepare Attack','Attack Recover','Recover Idle','Walk Hurt','Hurt Death']){
    const [from,to]=pair.split(' '),a=clips.get(from),b=clips.get(to);
    clip=from+'→'+to;prev.clear();
    const transition=['Hurt','Death'].includes(to)?.08:.13;
    pose.composeBase(a,loopClips.has(from)?.33:1,0,{transition,reset:true});
    for(let i=0;i<=Math.ceil(transition*displayRate);i++){
      const t=i/displayRate;
      phase=t/b.duration;
      pose.composeBase(b,phase,t,{transition,loop:loopClips.has(to)});
      inspect(true);
    }
  }
  return {clips:clips.size,frames,failures:[...errors.values()]};
}
