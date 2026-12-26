// Local finger channels and the point in the palm that owns the bell.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {poser,sampleTimes,setTrack} from './compose.mjs';

// Held is a child of Root. Interpolating the arm and the bell separately
// slid the handle up to 17 cm out of the palm before reaching the cast.
// Keep its authored swing and match the two existing ways she holds it.
function bell(rig,clips){
  const hand=rig.getObjectByName('hand_l'),grip=rig.getObjectByName('BellGrip'),held=grip.parent;
  const reference=name=>{
    const pose=poser(rig,clips.find(c=>c.name===name));
    pose.at(0);
    const local=hand.worldToLocal(grip.getWorldPosition(new THREE.Vector3()));
    const turn=hand.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(held.getWorldQuaternion(new THREE.Quaternion()));
    pose.done();
    return {local,turn};
  };
  const standing=reference('Idle'),low=reference('RestIdle');
  for(const clip of clips){
    // The bell lip is itself a launch socket on these two casts.
    if(['BellRite','Ward'].includes(clip.name))continue;
    const {local,turn}=/^(Rest|Jump|Air|Fall|Land)/.test(clip.name)?low:standing;
    const times=sampleTimes(clip,1/60),pose=poser(rig,clip),out=[],turns=[];
    for(const time of times){
      pose.at(time);
      // During Death the bell used to swivel through the back of the hand.
      if(clip.name==='Death'){
        held.quaternion.copy(held.parent.getWorldQuaternion(new THREE.Quaternion()).invert())
          .multiply(hand.getWorldQuaternion(new THREE.Quaternion())).multiply(turn);
        held.updateWorldMatrix(false,true);
        turns.push(...held.quaternion.toArray());
      }
      const point=hand.localToWorld(local.clone());
      const shift=held.parent.worldToLocal(point).sub(held.parent.worldToLocal(grip.getWorldPosition(new THREE.Vector3())));
      out.push(...held.position.clone().add(shift).toArray());
    }
    pose.done();
    setTrack(clip,'Held','position',times,out);
    if(turns.length)setTrack(clip,'Held','quaternion',times,turns);
  }
}

// The fingers that hold the string also hold the arrow on its way to and
// from it: closed from the frame it is in the hand to the quiver. Loosed,
// they open into the hand the release was keyed with.
function arrowHand(clips,hooked){
  const find=name=>clips.find(c=>c.name===name),idle=find('Idle'),smooth=THREE.MathUtils.smoothstep;
  const closed={Hold:()=>1,Draw:t=>smooth(t,.02,.14),Cancel:t=>1-smooth(t,.93,1),Release:t=>1-smooth(t,0,.14)};
  const a=new THREE.Quaternion();
  for(const [name,weight] of Object.entries(closed)){
    const clip=find(name),times=name==='Hold'?[0]:sampleTimes(clip,1/60);
    for(const [bone,q] of hooked){
      const channel=`${bone.name}.quaternion`,own=name==='Release'&&clip.tracks.find(t=>t.name===channel);
      const open=(own||idle.tracks.find(t=>t.name===channel)).createInterpolant();
      const values=times.flatMap(time=>a.fromArray(open.evaluate(own?time:0)).slerp(q,weight(time/clip.duration)).toArray());
      setTrack(clip,bone.name,'quaternion',times,values);
    }
  }
}

export function fingers(kind,model,hooked){
  if(kind==='seolo')arrowHand(model.animations,hooked);
  if(kind==='sodan'){
    bell(model.scene,model.animations);
    // The bell stays in her left hand. Some source keys close the four
    // fingers through the back of it. Retain the same curl as her Idle.
    const idle=model.animations.find(c=>c.name==='Idle');
    for(const clip of model.animations){
      if(!/^(Cancel|Recover|Stagger|Brace|Talk|BellRite|Spirit|Curse|Ward|Draw|SpiritDraw|CurseDraw|WardDraw)$/.test(clip.name))continue;
      for(const t of clip.tracks)if(/^(index|middle|ring|pinky)_0[123]_l\.quaternion$/.test(t.name)){
        const donor=idle.tracks.find(track=>track.name===t.name);
        t.times=new Float32Array([0]);
        t.values=donor.values.slice(0,4);
      }
    }
  }
  if(kind==='damheo'){
    // Thumb tip hyperextends in the old staff grasp. Carry the relaxed
    // bind joint into that grasp without changing the thumb base.
    const thumb='thumb_03_l.quaternion',find=c=>c.tracks.find(t=>t.name===thumb);
    const source=model.scene.getObjectByName('thumb_03_l').quaternion;
    const q=new THREE.Quaternion();
    for(const clip of model.animations){
      const track=find(clip);
      if(!track)continue;
      track.values=track.values.slice();
      for(let i=0;i<track.values.length;i+=4){
        q.fromArray(track.values,i);
        const curl=2*(q.w*q.x+q.y*q.z);
        if(curl<0)q.slerp(source,Math.min(1,-curl/.6)).toArray(track.values,i);
      }
    }
  }
}
