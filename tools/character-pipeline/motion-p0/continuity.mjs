// Joins between clips the game plays back to back. A caster holds the end
// of a preparation clip while charging and the release cuts to the cast
// clip at its contact phase; a sword stroke starts from the drawn pose and
// its recovery from the stroke's last pose. After clips are re-authored
// each such pair is met again here, on the final keys.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {limbs} from './solve.mjs';
import {poser} from './compose.mjs';

const q=new THREE.Quaternion(),r=new THREE.Quaternion();
const sameSide=clip=>{
  for(const item of clip.tracks)if(/quaternion$/.test(item.name))
    for(let k=1;k<item.times.length;k++){
      const v=item.values,o=k*4,p=o-4;
      if(v[o]*v[p]+v[o+1]*v[p+1]+v[o+2]*v[p+2]+v[o+3]*v[p+3]<0)for(let c=0;c<4;c++)v[o+c]=-v[o+c];
    }
};
const comparable=(item,other)=>other&&item.ValueTypeName===other.ValueTypeName&&!/scale$/.test(item.name);


// Arms and legs are joined at the hand and foot, not bone by bone: two
// clips can hold one pose with the upper arm rolled differently in its
// sleeve, and blending those bone turns swings the hand (and a sword's
// tip, a metre out) through poses neither clip has. The wrist's or ankle's
// place and turn in the world are blended and the two bones follow it; the
// limb is solved again afterwards (produce.mjs).
function limbJoin(rig,clip,goalClip,goalTime){
  const chains=limbs(rig).map(limb=>{
    const tracks=limb.bones.map(bone=>clip.tracks.find(item=>item.name===bone.name+'.quaternion'));
    const same=tracks.every(item=>item&&item.times.length===tracks[0].times.length&&item.times.every((t,i)=>Math.abs(t-tracks[0].times[i])<1e-6));
    return same&&tracks[0].times.length>1?{limb,tracks}:null;
  }).filter(Boolean);
  const world=bone=>({p:bone.getWorldPosition(new THREE.Vector3()),q:bone.getWorldQuaternion(new THREE.Quaternion())});
  let pose=poser(rig,goalClip);
  pose.at(goalTime);
  for(const chain of chains)chain.goal=world(chain.limb.bones[2]);
  pose.done();
  pose=poser(rig,clip);
  for(const chain of chains)chain.was=Array.from(chain.tracks[0].times,time=>{pose.at(time);return world(chain.limb.bones[2]);});
  pose.done();
  const names=new Set(chains.flatMap(chain=>chain.tracks.map(item=>item.name)));
  // want(chain,k) → {p,q} or null: the wrist's place at key k.
  const place=want=>{
    const pose=poser(rig,clip),P=bone=>bone.getWorldPosition(new THREE.Vector3()),R=bone=>bone.getWorldQuaternion(new THREE.Quaternion());
    for(const chain of chains){
      const {limb:{bones:[a,b,c],lengths:[l1,l2]},tracks}=chain;
      tracks[0].times.forEach((time,k)=>{
        const goal=want(chain,k);
        if(!goal)return;
        pose.at(time);
        const root=P(a),line=goal.p.clone().sub(root),d=THREE.MathUtils.clamp(line.length(),Math.abs(l1-l2)+1e-4,(l1+l2)*.9995),w=line.normalize();
        const e=P(b).sub(root);e.addScaledVector(w,-e.dot(w));
        if(e.lengthSq()<1e-10)e.set(0,1,0).addScaledVector(w,-w.y);
        const along=(l1*l1-l2*l2+d*d)/(2*d),mid=root.clone().addScaledVector(w,along).addScaledVector(e.normalize(),Math.sqrt(Math.max(0,l1*l1-along*along)));
        const end=root.clone().addScaledVector(w,d);
        const swing=(bone,from,to)=>{
          const turned=new THREE.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()).multiply(R(bone));
          bone.quaternion.copy(R(bone.parent).invert().multiply(turned));bone.updateWorldMatrix(false,true);
        };
        swing(a,P(b).sub(root),mid.clone().sub(root));
        swing(b,P(c).sub(P(b)),end.clone().sub(P(b)));
        c.quaternion.copy(R(b).invert().multiply(goal.q));
        [a,b,c].forEach((bone,i)=>bone.quaternion.toArray(tracks[i].values,k*4));
      });
    }
    pose.done();
  };
  return {names,place};
}

// The last `span` of `clip` converges on `target` at `time`.
export function joinEnd(clip,target,time,span=.3,rig=null){
  const start=clip.duration*(1-span),ends=rig&&limbJoin(rig,clip,target,time);
  const weightAt=at=>at<start?0:THREE.MathUtils.smoothstep((at-start)/(clip.duration-start),0,1);
  for(const item of clip.tracks){
    if(ends?.names.has(item.name))continue;
    const other=target.tracks.find(candidate=>candidate.name===item.name);
    if(!comparable(item,other))continue;
    const goal=Array.from(other.createInterpolant().evaluate(time)),width=goal.length,rotation=/quaternion$/.test(item.name);
    for(let k=0;k<item.times.length;k++){
      if(item.times[k]<start)continue;
      const weight=THREE.MathUtils.smoothstep((item.times[k]-start)/(clip.duration-start),0,1);
      if(rotation)q.fromArray(item.values,k*4).slerp(r.fromArray(goal,0),weight).normalize().toArray(item.values,k*4);
      else for(let c=0;c<width;c++)item.values[k*width+c]+=(goal[c]-item.values[k*width+c])*weight;
    }
  }
  ends?.place((chain,k)=>{
    const weight=weightAt(chain.tracks[0].times[k]),was=chain.was[k];
    return weight>0?{p:was.p.clone().lerp(chain.goal.p,weight),q:was.q.clone().slerp(chain.goal.q,weight)}:null;
  });
  sameSide(clip);
}

// The first `span` of `clip` leaves from the last pose of `from`.
export function joinStart(clip,from,span=.25,rig=null){
  const until=clip.duration*span,ends=rig&&limbJoin(rig,clip,from,from.duration);
  for(const item of clip.tracks){
    if(ends?.names.has(item.name))continue;
    const source=from.tracks.find(candidate=>candidate.name===item.name);
    if(!comparable(item,source)||item.times.length===1)continue;
    const end=Array.from(source.createInterpolant().evaluate(from.duration)),start=Array.from(item.createInterpolant().evaluate(0));
    const rotation=/quaternion$/.test(item.name),width=start.length;
    const delta=rotation&&new THREE.Quaternion().fromArray(end).normalize().multiply(new THREE.Quaternion().fromArray(start).normalize().invert());
    for(let k=0;k<item.times.length&&item.times[k]<until;k++){
      const weight=1-THREE.MathUtils.smoothstep(item.times[k]/until,0,1);
      if(rotation)q.identity().slerp(delta,weight).multiply(r.fromArray(item.values,k*4)).normalize().toArray(item.values,k*4);
      else for(let c=0;c<width;c++)item.values[k*width+c]+=(end[c]-start[c])*weight;
    }
  }
  ends?.place((chain,k)=>{
    const time=chain.tracks[0].times[k];
    if(time>=until)return null;
    const weight=1-THREE.MathUtils.smoothstep(time/until,0,1),first=chain.was[0],was=chain.was[k];
    const turn=new THREE.Quaternion().slerp(chain.goal.q.clone().multiply(first.q.clone().invert()),weight);
    return {p:was.p.clone().addScaledVector(chain.goal.p.clone().sub(first.p),weight),q:turn.multiply(was.q)};
  });
  sameSide(clip);
}

// From `phase` on, `clip` is `other` run backwards at `rate` (other's phase = (1 - phase) * rate).
export function tailFrom(clip,other,phase,rate){
  for(const item of clip.tracks){
    const source=other.tracks.find(candidate=>candidate.name===item.name);
    if(!comparable(item,source))continue;
    const sample=source.createInterpolant(),width=item.getValueSize();
    for(let k=0;k<item.times.length;k++){
      const at=item.times[k]/clip.duration;
      if(at<phase-1e-6)continue;
      const value=sample.evaluate(Math.min(1,Math.max(0,(1-at)*rate))*other.duration);
      for(let c=0;c<width;c++)item.values[k*width+c]=value[c];
    }
  }
  sameSide(clip);
}
