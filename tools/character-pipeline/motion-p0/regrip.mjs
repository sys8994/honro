// A tool that changes its hold between clips by spinning in a closed fist.
//
// Seolo's bow is keyed on its own bone. Carried, it sat in her hand half a
// turn about the arrow's line from how she holds it to shoot, and the draw,
// the let-down and the recovery made up that half turn by spinning the bow
// like a propeller through her fingers. A bow's limbs mirror each other, so
// the carried bow turned exactly half a turn about that line looks the
// same and is in the shooting hold. Clips that carry it take that half
// turn; clips that pass between the two holds lose the spin: the bow's
// turn about the line, against the hand, is taken out frame by frame (it
// is the full half turn where they meet a carrying clip, none at the aim).
import {THREE} from '../../../topview/characters/world-api.mjs';
import {channels,poser,sampleTimes,setTrack} from './compose.mjs';
import {fist} from './grip.mjs';

const Q=()=>new THREE.Quaternion();

// rule: {tool, hand, axis:[x,y,z] in the tool's frame, as:{clip, phase}} — the clip pose whose hold is kept.
export function regrip(rig,clips,rule){
  const tool=rig.getObjectByName(rule.tool),hand=rig.getObjectByName(rule.hand),axis=new THREE.Vector3(...rule.axis).normalize();
  const hold=()=>tool.getWorldQuaternion(Q()).invert().multiply(hand.getWorldQuaternion(Q()));
  const like=clips.get(rule.as.clip),reference=poser(rig,like);
  reference.at(like.duration*rule.as.phase);
  const kept=hold().invert();
  reference.done();
  const changed=[];
  for(const clip of clips.values()){
    if(!clip.tracks.length)continue;
    const times=sampleTimes(clip,1/60),pose=poser(rig,clip);
    const turns=[],local=[];
    let last=null;
    for(const time of times){
      pose.at(time);
      const d=hold().multiply(kept);
      let turn=2*Math.atan2(d.x*axis.x+d.y*axis.y+d.z*axis.z,d.w);
      if(last!==null){while(turn-last>Math.PI)turn-=2*Math.PI;while(turn-last<-Math.PI)turn+=2*Math.PI;}
      last=turn;turns.push(turn);local.push(tool.quaternion.clone());
    }
    pose.done();
    const low=Math.min(...turns),high=Math.max(...turns),mean=turns.reduce((a,b)=>a+b,0)/turns.length;
    // One hold throughout: the mirror half turn, or nothing.
    const fixed=high-low<Math.PI/3?(Math.abs(mean)>Math.PI/2?Math.PI:0):null;
    if(fixed===0)continue;
    let was=null;
    const values=local.flatMap((rest,i)=>{
      const q=rest.multiply(Q().setFromAxisAngle(axis,fixed??turns[i]));
      if(was&&was.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);
      was=q;return [q.x,q.y,q.z,q.w];
    });
    setTrack(clip,tool.name,'quaternion',times,values);
    changed.push(clip.name);
  }
  return changed;
}

// Keep Damheo's authored closed hand. StaffGrip is the shaft origin,
// not where the fingers are: his thumb is above it in the idle pose.
// While kneeling he slides his hand down to brace against the shaft.
// Ground contacts and cast origins are independent of the hand.
export function staffReference(rig,clips){
  const staff=rig.getObjectByName('Held'),hand=rig.getObjectByName('hand_l');
  const idle=poser(rig,clips.get('Idle'));
  idle.at(0);
  const grasp=staff.getWorldQuaternion(Q()).invert().multiply(hand.getWorldQuaternion(Q()));
  // Bring the outstretched thumb back around the shaft. Swing just its
  // base toward the opposite side of the index, preserving segment lengths.
  const thumb=hand.getObjectByName('thumb_01_l'),tip=hand.getObjectByName('thumb_03_l');
  const local=bone=>staff.worldToLocal(bone.getWorldPosition(new THREE.Vector3()));
  const into=thumb.parent.getWorldQuaternion(Q()).invert().multiply(staff.getWorldQuaternion(Q()));
  const from=local(tip).sub(local(thumb)).normalize().applyQuaternion(into);
  const to=new THREE.Vector3(-.46,.04,.89).normalize().applyQuaternion(into);
  const closed=Q().setFromUnitVectors(from,to).multiply(thumb.quaternion);
  const fingers=hand.getObjectsByProperty('isBone',true).filter(b=>b!==hand).map(b=>[b.name,(b===thumb?closed:b.quaternion).toArray()]);
  const stands=staff.getWorldQuaternion(Q()),footing=Object.fromEntries(['StaffFoot','StaffFork'].map(name=>{
    const node=rig.getObjectByName(name);
    return [name,{at:node.getWorldPosition(new THREE.Vector3()),local:node.position.clone()}];
  }));
  idle.done();
  const V=(x,y,z)=>new THREE.Vector3(x,y,z),rad=Math.PI/180;
  const tipped=(pitch,roll=0)=>Q().setFromAxisAngle(V(1,0,0),pitch*rad).multiply(Q().setFromAxisAngle(V(0,0,1),-roll*rad)).multiply(stands);
  const smooth=THREE.MathUtils.smoothstep;
  return (clip,times,frames,score)=>{
    const keyed=score&&channels(score.keys,[['at',3,[0,0,0]],['pitch',1,0],['roll',1,0],['w',1,1]]),pivot=footing[score?.pivot??'StaffFoot'];
    const pose=poser(rig,clip),positions=[],rotations=[];
    const run=clip.name==='Run',stop=clip.name.startsWith('RunStop');
    const walk=clip.name==='Walk',lower=clip.name==='PlantDraw',plant=clip.name==='Plant',death=clip.name==='Death';
    for(const [i,time] of times.entries()){
      pose.at(time);
      const t=time/clip.duration,arm=frames[i];
      const at=staff.getWorldPosition(V()),rot=staff.getWorldQuaternion(Q());
      if(run||stop){
        // Carried at the trail: off the ground and slanted back outside the
        // running legs, swinging a little with the arm.
        const w=run?1:1-smooth(t,0,.9),swing=at.z-.27;
        at.lerp(V(.385,at.y-.20,.045-.32*swing),w);
        rot.slerp(tipped(38-18*swing,-1),w);
      }
      if(keyed){
        const w=keyed.w(t),want=tipped(keyed.pitch(t),keyed.roll(t));
        at.lerp(V(...keyed.at(t)).add(pivot.at).sub(pivot.local.clone().applyQuaternion(want)),w);
        rot.slerp(want,w);
      }
      // The game sets the staff down from .94 of the walk (staffContacts):
      // the swing has brought it to the ground by then.
      if(walk){
        const tip=V(0,0,0).copy(footing.StaffFoot.local).applyQuaternion(rot).add(at);
        at.y-=Math.max(0,tip.y-footing.StaffFoot.at.y)*smooth(t,.76,.94);
      }
      const down=plant?smooth(t,0,.24)*(1-smooth(t,.70,1)):lower?smooth(t,.2,.84):0;
      if(plant||lower){
        at.z+=(.568-at.z)*down;
        const tip=rig.getObjectByName('StaffFoot').getWorldPosition(V());
        at.y+=Math.max(0,.012-tip.y);
      }
      if(death){
        // The hand opens and the staff he leaned on topples about its foot,
        // out to his left and ahead, clear of the way he falls.
        const over=Math.min(1,Math.max(0,(t-.05)/.5)),away=V(.62,0,.78);
        rot.copy(Q().setFromAxisAngle(V(away.z,0,-away.x),over*over*Math.PI/2)).multiply(stands);
        at.copy(footing.StaffFoot.at).sub(footing.StaffFoot.local.clone().applyQuaternion(rot));
        const held=1-smooth(t,.05,.2);
        arm.end.lerp(V(-.020,.127,-.095).applyQuaternion(rot).add(at),held);
        arm.endRot.slerp(rot.clone().multiply(grasp),held);
      }else{
        const offset=V(-.020-.024*down,.127-.32*down,-.095);
        arm.end.copy(offset.applyQuaternion(rot).add(at));
        arm.endRot.copy(rot).multiply(grasp);
        arm.hold=.05;
        if(/^(Walk|Start|Run|Stop)/.test(clip.name)){
          // The original running elbow pointed through his jacket as
          // the staff swung behind him. Share the bend pole through
          // start, swing and braking so crossfades retain the grip.
          arm.mid.copy(arm.root).add(V(.138,-.15,-.108));
          arm.hold=.65;
          // Carried at the trail the hand is low and near the ribs, where two
          // elbow sides cost alike: name one, so the loop closes on itself.
          if(run||stop)arm.elbow=V(.10,-.75,-.65).normalize();
        }
      }
      positions.push(...staff.parent.worldToLocal(at).toArray());
      rotations.push(...staff.parent.getWorldQuaternion(Q()).invert().multiply(rot).toArray());
    }
    pose.done();
    if(plant||lower||run||stop||death||walk||keyed){
      setTrack(clip,staff.name,'position',times,positions);
      setTrack(clip,staff.name,'quaternion',times,rotations);
    }
    if(!death)for(const [name,q] of fingers)setTrack(clip,name,'quaternion',[0,clip.duration],[...q,...q]);
  };
}

// The draw hand on the string. The contact its launch position is measured
// from lay 4 cm above the first knuckle, so the bow was drawn by a string
// passing over an open hand. The contact becomes the crease of the hooked
// fingers and the hand moves until that crease is where the contact was: the
// nock, the arrow and the recorded launch stay where they are.
export function stringHand(rig,clips){
  const hand=rig.getObjectByName('hand_r'),contact=rig.getObjectByName('SeoloDrawContact');
  const grip=fist(rig,'r'),share={index:[.52,.95,.75],middle:[.55,.98,.8],ring:[.6,1,.8],pinky:[.7,1,.8],thumb:[.5,.4,.5]};
  const hooked=grip.curl.map(({bone,axis,rest,angle})=>{
    const [,finger,n]=/^(\w+)_0(\d)_r$/.exec(bone.name);
    return [bone,rest.clone().multiply(Q().setFromAxisAngle(axis,angle*share[finger][n-1]*Math.PI/180))];
  });
  const held=poser(rig,clips.get('Hold'));
  held.at(0);
  const was=hand.worldToLocal(contact.getWorldPosition(new THREE.Vector3()));
  // It hangs from a finger, so it is placed with the fingers hooked.
  hooked.forEach(([bone,q])=>bone.quaternion.copy(q));
  rig.updateWorldMatrix(true,true);
  const crease=new THREE.Vector3();
  for(const name of ['index_02_r','index_03_r','middle_02_r','middle_03_r'])crease.addScaledVector(rig.getObjectByName(name).getWorldPosition(new THREE.Vector3()),.25);
  crease.copy(hand.worldToLocal(crease)).addScaledVector(grip.forward,-.011);
  const shift=was.sub(crease);
  contact.position.copy(contact.parent.worldToLocal(hand.localToWorld(crease)));
  held.done();
  const scale=hand.getWorldScale(new THREE.Vector3()).x;
  for(const clip of clips.values())if(clip.tracks.length)setTrack(clip,contact.name,'position',[0],contact.position.toArray());
  // How far the hand has hold of the string, by clip phase.
  const on={Draw:t=>THREE.MathUtils.smoothstep(t,.30,.52),Hold:()=>1,Cancel:t=>1-THREE.MathUtils.smoothstep(t,.52,.62),Release:t=>1-THREE.MathUtils.smoothstep(t,.2,.6)};
  return {hooked,on:(name,t)=>on[name]?.(t)??0,place(clip,times,frames){
    const weight=on[clip.name];
    if(weight)frames.forEach((f,i)=>f.end.add(shift.clone().multiplyScalar(scale*weight(times[i]/clip.duration)).applyQuaternion(f.endRot)));
  }};
}

// Give the bow hand the short path from the carried pose to its aim.
// The retarget first rolled the wrist away from the target, then caught
// up by spinning through it. Keep the original reach and the actual
// nocked frames; use the same palm-relative hold throughout the turn.
//
// Carried, the source had the wrist rolled a quarter turn in: the bow lay
// across her, through the skirt and the near thigh, in every clip but the
// shot. A rod in the fist of a hanging arm lies fore and aft. The carried bow
// does too, outside the leg, its upper limb leading and a little raised.
const carriedClips=/^(Idle|Walk|Run|Start|(?:Run)?Stop\d*|Turn\w*|JumpStart|AirLoop|Fall|LandSoft|LandHard|Brace|Stagger|Hurt)$/;
const ease=THREE.MathUtils.smoothstep;
// How far the bow is in that hold, by clip phase.
export function carriesBow(name,t){
  if(carriedClips.test(name))return 1;
  if(name==='Recover')return ease(t,.2,.85);
  if(name==='Death')return 1-ease(t,.35,.6);
  return 0;
}
export function bowReference(rig,clips){
  const bow=rig.getObjectByName('Bow'),hand=rig.getObjectByName('hand_l');
  const contact=rig.getObjectByName('SeoloGripContact'),nock=rig.getObjectByName('Nock');
  const held=poser(rig,clips.get('Hold'));
  held.at(0);
  const aim=hand.getWorldQuaternion(Q()),grip=aim.clone().invert().multiply(bow.getWorldQuaternion(Q()));
  held.done();
  const cancel=clips.get('Cancel'),lowered=poser(rig,cancel);
  lowered.at(cancel.duration);
  const low=hand.getWorldQuaternion(Q()).invert().multiply(bow.getWorldQuaternion(Q()));
  lowered.done();
  const slackAt=poser(rig,clips.get('Recover'));
  slackAt.at(clips.get('Recover').duration);
  const slack=bow.worldToLocal(nock.getWorldPosition(new THREE.Vector3()));
  slackAt.done();
  const limb=new THREE.Vector3(.05,.24,.97).normalize(),shot=new THREE.Vector3(.06,-1,.1).addScaledVector(limb,.147).normalize();
  shot.addScaledVector(limb,-shot.dot(limb)).normalize();
  const rest=Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(limb,shot),limb,shot)).multiply(low.clone().invert());
  const shaft=arrowReference(rig),string=stringHand(rig,clips);
  const target=(name,t)=>name==='Draw'?THREE.MathUtils.smoothstep(t,.04,.68):1-THREE.MathUtils.smoothstep(t,.25,.83);
  return {
    hooked:string.hooked,
    draw:string.place,
    guide(clip,times,frames){
      if(clip.name!=='Draw'&&clip.name!=='Cancel'){
        frames.forEach((f,i)=>f.endRot.slerp(rest,carriesBow(clip.name,times[i]/clip.duration)));
        return;
      }
      frames.forEach((f,i)=>{
        const u=target(clip.name,times[i]/clip.duration);
        f.endRot.copy(rest).slerp(aim,u);
      });
    },
    attach(clip){
      const sweep=clip.name==='Cancel'||clip.name==='Draw';
      if(!sweep&&!carriesBow(clip.name,.5)&&clip.name!=='Death')return;
      const times=sampleTimes(clip,1/60),pose=poser(rig,clip),positions=[],rotations=[],strings=[];
      for(const time of times){
        pose.at(time);
        const t=time/clip.duration,carry=carriesBow(clip.name,t),drawn=sweep?string.on(clip.name,t):1-carry;
        const at=bow.getWorldPosition(new THREE.Vector3()).lerp(contact.getWorldPosition(new THREE.Vector3()),sweep?1:carry);
        // Let go, the string runs straight between the tips.
        const slot=bow.worldToLocal(nock.getWorldPosition(new THREE.Vector3())).lerp(slack,1-drawn);
        const q=sweep?hand.getWorldQuaternion(Q()).multiply(low.clone().slerp(grip,target(clip.name,t))):
          bow.getWorldQuaternion(Q()).slerp(hand.getWorldQuaternion(Q()).multiply(low),carry);
        strings.push(...nock.parent.worldToLocal(slot.applyQuaternion(q).add(at)).toArray());
        positions.push(...bow.parent.worldToLocal(at).toArray());
        rotations.push(...bow.parent.getWorldQuaternion(Q()).invert().multiply(q).toArray());
      }
      pose.done();
      setTrack(clip,bow.name,'position',times,positions);
      setTrack(clip,bow.name,'quaternion',times,rotations);
      setTrack(clip,nock.name,'position',times,strings);
      if(sweep)shaft(clip,times);
    }
  };
}

// The arrow while the runtime is not holding it on the string: its nock in
// the drawing fingers from where the clip shows it. The source left it on
// the bow, half a metre from the hand that was bringing it. `ways` are the
// directions its point takes, [left, up, forward] of the chest; 'bow' is
// the line from the fingers to the arrow shelf, where the string has it.
const carried={
  Draw:{from:0,to:1,ways:[[0,[-.10,-.55,.85]],[.24,[-.10,-.45,.90]],[.50,'bow'],[1,'bow']]},
  Cancel:{from:.5,to:1,ways:[[0,'bow'],[.53,'bow'],[.68,[-.50,-.15,.85]],[.78,[-.80,-.55,.20]],[.88,[-.05,-1,-.10]],[.94,[.46,-.89,.05]],[1,[.46,-.89,.05]]]}
};
function arrowReference(rig){
  const V=()=>new THREE.Vector3(),node=name=>rig.getObjectByName(name);
  const arrow=node('Arrow'),tail=node('SeoloArrowNock'),tip=node('SeoloArrowTip'),pinch=node('SeoloDrawContact'),shelf=node('SeoloBowShelf'),chest=node('spine_03');
  rig.updateWorldMatrix(true,true);
  const along=tip.position.clone().sub(tail.position).normalize(),upright=chest.getWorldQuaternion(Q()).invert();
  return (clip,times)=>{
    const {from,to,ways}=carried[clip.name],pose=poser(rig,clip),positions=[],rotations=[];
    let last=null;
    for(const time of times){
      pose.at(time);
      const t=time/clip.duration;
      if(t<from||t>to){
        positions.push(...arrow.position.toArray());last=arrow.quaternion.clone();rotations.push(...last.toArray());continue;
      }
      const at=pinch.getWorldPosition(V()),turn=chest.getWorldQuaternion(Q()).multiply(upright);
      const way=value=>value==='bow'?shelf.getWorldPosition(V()).sub(at).normalize():V().fromArray(value).normalize().applyQuaternion(turn);
      let k=0;while(k<ways.length-2&&t>ways[k+1][0])k++;
      const a=way(ways[k][1]),b=way(ways[k+1][1]),u=THREE.MathUtils.smoothstep(t,ways[k][0],ways[k+1][0]);
      const direction=a.clone().applyQuaternion(Q().slerp(Q().setFromUnitVectors(a,b),u));
      const now=arrow.getWorldQuaternion(Q()),shaft=along.clone().applyQuaternion(last?arrow.parent.getWorldQuaternion(Q()).multiply(last):now);
      // Least turn from the frame before, so the vanes do not spin.
      const world=Q().setFromUnitVectors(shaft,direction).multiply(last?arrow.parent.getWorldQuaternion(Q()).multiply(last):now);
      const local=arrow.parent.getWorldQuaternion(Q()).invert().multiply(world).normalize();
      if(last&&last.dot(local)<0)local.set(-local.x,-local.y,-local.z,-local.w);
      last=local;rotations.push(...local.toArray());
      // Drawn at full size by the runtime; the clip's own scale is not used.
      positions.push(...arrow.parent.worldToLocal(at.clone().sub(tail.position.clone().applyQuaternion(world))).toArray());
    }
    pose.done();
    setTrack(clip,arrow.name,'position',times,positions);
    setTrack(clip,arrow.name,'quaternion',times,rotations);
  };
}
