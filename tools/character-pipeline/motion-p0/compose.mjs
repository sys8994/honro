// Rebuilds a clip from what it means: where the hips, chest, head, hands
// and feet are over time. With no score it only re-solves the arms and
// legs of the shipped clip inside the body's joint ranges (see solve.mjs).
// A score re-authors parts of the clip on top of its shipped keys:
//
//   {
//     pelvis:[[phase,{drop,fwd,side,pitch,yaw,roll}]],    added to the shipped hips (lengths in arm lengths, angles in degrees)
//                                                          height with level 1: the hips' own height instead, against standing
//     feet:{l:[[phase,{add}]]}                             added to the shipped ankle (arm lengths), or
//                                                          at:[out,up,fwd] from the hips over the ground in leg lengths with
//                                                          pitch (toe down) and w: the ankle itself, in the body's heading
//     spine: [[phase,{lean,twist,side,w}]],                chest against hips, absolute; w 0 keeps the shipped chest
//     head:  [[phase,{pitch,yaw,roll,w}]],                 head against chest, absolute
//     arms:{l:[[phase,{at:[out,up,fwd],point,palm,w,add,elbow,space,world}]],r:[…]},
//                                                          bend (1) how far the elbow leaves its rest for `elbow`;
//                                                          lead 1 lets the elbow go to `elbow` where w leaves the hand shipped;
//                                                          world 1 pins the shipped wrist in the world while the chest is re-authored;
//                                                          free 1 lets the hand settle on its forearm instead of its shipped turn;
//                                                          rest 1 turns it as it hung at the clip's first key
//     travel:{l:{of:[from,to],keys:[[phase,share]]}},      the shipped arm keeps its path over that stretch of the clip but covers it on this timing
//     steps:{l:[from,to,lift]},                            the foot goes to where the clip ends in one step, `lift` (arm lengths) off the ground
//     staff:{pivot,keys:[[phase,{at:[left,up,fwd],pitch,roll,w}]]},
//                                                          Damheo's staff from where it stands in Idle: its foot or fork (`pivot`)
//                                                          moved by `at` metres, the top tipped forward and outward; the hand follows
//     carry:{Held:'l'},                                    props (children of Root) that ride a hand
//     grip:{side:'r',tool:'Sword',point:'SwordGrip',toward:'SwordTip',from,to,ramp}
//                                                          the hand closes on a tool that keeps its shipped path;
//                                                          a list gives each hand its own (sword, scabbard). `depth`: how
//                                                          far the handle's axis lies off the palm; `resting`: the hand
//                                                          takes the turn that lets the elbow hang; `at`: a point in the
//                                                          tool's own frame instead of `point`; `close`: how far the
//                                                          fingers close (a hand resting on the tool, .5); `turn`: the
//                                                          side of the tool the fingers go down, in its own frame
//   }
//
// `at` is the wrist from the shoulder in the chest's own axes, in arm
// lengths (out: away from the midline, up, fwd); `point` and `palm` are
// where the fingers point and the palm faces, in the same axes. `w` blends
// from the shipped hand (0) to the authored one (1); `add` shifts the
// shipped wrist. Keys are joined with a monotone spline, so a pose held
// between two equal keys stays still and a peak eases in and out.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {limbs,restingElbow,solveLimb} from './solve.mjs';
import {fist,fistPose,gripHand} from './grip.mjs';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const rad=Math.PI/180;
export const loopClips=new Set(['Idle','Walk','Run','AirLoop','RestIdle','Sit','Hold','Talk']);

export function sampleTimes(clip,step=1/24){
  const set=new Set([0,clip.duration]);
  for(const track of clip.tracks)for(const time of track.times)set.add(Math.round(time*1e5)/1e5);
  const keys=[...set].filter(time=>time<=clip.duration+1e-6).sort((a,b)=>a-b),times=[];
  keys.forEach((time,i)=>{
    if(i){
      const gap=time-keys[i-1],parts=Math.max(1,Math.ceil(gap/step-1e-6));
      for(let k=1;k<parts;k++)times.push(keys[i-1]+gap*k/parts);
    }
    times.push(time);
  });
  return times;
}

// Sets every animated property of the clip on each call. (A mixer only
// writes a property whose value changed since its last write, so a bone
// moved by hand between two samples of a held key would stay moved.)
export function poser(rig,clip){
  const rows=[];
  for(const track of clip.tracks){
    const dot=track.name.lastIndexOf('.'),target=rig.getObjectByName(track.name.slice(0,dot)),property=track.name.slice(dot+1);
    if(target&&target[property]?.fromArray)rows.push({target,property,sample:track.createInterpolant()});
  }
  const before=rows.map(({target,property})=>target[property].clone());
  return {at(time){
    const t=Math.min(time,clip.duration*.999999);
    for(const {target,property,sample} of rows)target[property].fromArray(sample.evaluate(t));
    rig.updateWorldMatrix(true,true);
  },done(){
    // Back to the pose the rig was in (its bind pose): limbs are described from it.
    rows.forEach(({target,property},i)=>target[property].copy(before[i]));
    rig.updateWorldMatrix(true,true);
  }};
}

// Monotone cubic through [x,y] keys (Fritsch–Carlson): no overshoot.
export function spline(keys){
  const n=keys.length;
  if(!n)return ()=>0;
  if(n===1)return ()=>keys[0][1];
  const x=keys.map(k=>k[0]),y=keys.map(k=>k[1]),d=[],m=new Array(n).fill(0);
  for(let i=0;i<n-1;i++)d.push((y[i+1]-y[i])/Math.max(1e-9,x[i+1]-x[i]));
  for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:(d[i-1]+d[i])/2;
  for(let i=0;i<n-1;i++){
    if(Math.abs(d[i])<1e-12){m[i]=0;m[i+1]=0;continue;}
    const a=m[i]/d[i],b=m[i+1]/d[i],s=a*a+b*b;
    if(s>9){const t=3/Math.sqrt(s);m[i]=t*a*d[i];m[i+1]=t*b*d[i];}
  }
  return t=>{
    if(t<=x[0])return y[0];
    if(t>=x[n-1])return y[n-1];
    let i=0;while(t>x[i+1])i++;
    const h=x[i+1]-x[i],u=(t-x[i])/h,u2=u*u,u3=u2*u;
    return (2*u3-3*u2+1)*y[i]+(u3-2*u2+u)*h*m[i]+(-2*u3+3*u2)*y[i+1]+(u3-u2)*h*m[i+1];
  };
}
// One spline per field over keys [[phase,{field:value|[..]}]]; a field
// missing from a key is simply not keyed there.
export function channels(keys,fields){
  const out={};
  for(const [field,size,initial] of fields){
    const rows=keys.filter(([,value])=>value[field]!==undefined);
    if(!rows.length){out[field]=initial===undefined?null:()=>initial;continue;}
    if(size===1){out[field]=spline(rows.map(([phase,value])=>[phase,value[field]]));continue;}
    const parts=Array.from({length:size},(_,k)=>spline(rows.map(([phase,value])=>[phase,value[field][k]])));
    out[field]=t=>parts.map(part=>part(t));
  }
  return out;
}
function frameTo(a0,b0,a1,b1){
  const basis=(a,b)=>{const x=a.clone().normalize(),z=V().crossVectors(x,b).normalize(),y=V().crossVectors(z,x);return new THREE.Matrix4().makeBasis(x,y,z);};
  return Q().setFromRotationMatrix(basis(a1,b1).multiply(basis(a0,b0).transpose()));
}

function describe(rig){
  const node=name=>rig.getObjectByName(name);
  rig.updateWorldMatrix(true,true);
  const P=name=>node(name).getWorldPosition(V()),R=name=>node(name).getWorldQuaternion(Q());
  const chains=limbs(rig),arm=chains.find(l=>l.kind==='arm'),unit=arm.lengths[0]+arm.lengths[1];
  const chestInv=R('spine_03').invert(),pelvisInv=R('pelvis').invert();
  const axes=inv=>({x:V(1,0,0).applyQuaternion(inv),y:V(0,1,0).applyQuaternion(inv),z:V(0,0,1).applyQuaternion(inv)});
  const hands={};
  for(const s of ['l','r']){
    const H=`hand_${s}`,along=P(`middle_01_${s}`).sub(P(H)).normalize(),across=P(`pinky_01_${s}`).sub(P(`index_01_${s}`)).normalize();
    const palm=V().crossVectors(along,across).normalize().multiplyScalar(s==='l'?-1:1),inv=R(H).invert();
    hands[s]={along:along.applyQuaternion(inv),palm:palm.applyQuaternion(inv)};
  }
  const spine=['spine_01','spine_02','spine_03'].map(node),share=[.3,.6,1];
  return {node,chains,unit,chest:axes(chestInv),hips:axes(pelvisInv),hands,spine,share,
    spineRest:spine.map(bone=>pelvisInv.clone().multiply(bone.getWorldQuaternion(Q()))),
    headRest:chestInv.clone().multiply(R('head')),neckRest:chestInv.clone().multiply(R('neck_01')),
    standing:{pelvis:P('pelvis').y-P('Root').y,foot:Object.fromEntries(['l','r'].map(s=>[s,{up:P(`foot_${s}`).y-P('Root').y,rot:R(`foot_${s}`)}]))},
    rootRest:R('Root'),props:node('Root').children.filter(child=>child.name!=='pelvis')};
}

// Full weight within .2 of the release phase (the recorded trace spans ±.16), gone by .3;
// a score may narrow it with pin:[full,gone] where the hand is re-authored nearer the release.
const smoothPin=(away,[full,gone]=[.2,.3])=>{const t=Math.max(0,Math.min(1,(gone-away)/(gone-full)));return t*t*(3-2*t);};
// Damheo's staff stands on the ground: it keeps its own keys and the hand turns on it.
const defaults={seolo:{Bow:'l'},damheo:{},sodan:{Held:'l'},hwigyeom:{}};

// options.hang: {side, prop, point, free, drop, local, plumb}: a prop on a cord
// (Sodan's bell; hang.mjs swings it afterwards). It hangs from `point`, which
// lies at `local` in the hand, its socket at rest `plumb` below. The hand settles on its forearm by `free` instead of being bent at
// the wrist to hold the prop upright. `drop` lowers a hanging hand (arm lengths).
//
// options.release: {socket, phase} from the manifest's cast table. The game
// launches from the recorded socket position, so around that phase the wrist
// is placed where the socket (on the hand or on a prop the hand carries)
// stays on its shipped path whatever the hand's final turn.
// The shipped arm in its chest's frame at each output time, on the score's own
// timing. Travel is measured along the path, so a stretch the source rushed
// between two keys and one it dwelt on come out as one eased movement.
function travelled(rig,clip,limb,times,{of:[from,to]=[0,1],keys}){
  const chest=rig.getObjectByName('spine_03'),[a,b,c]=limb.bones,pose=poser(rig,clip),share=spline(keys);
  const read=time=>{
    pose.at(time);
    const inv=chest.getWorldQuaternion(Q()).invert(),root=a.getWorldPosition(V());
    const local=bone=>bone.getWorldPosition(V()).sub(root).applyQuaternion(inv);
    return {end:local(c),mid:local(b),rot:inv.clone().multiply(c.getWorldQuaternion(Q()))};
  };
  const count=120,at=k=>(from+(to-from)*k/count)*clip.duration,path=[0];
  let last=read(at(0));
  for(let k=1;k<=count;k++){
    const next=read(at(k));
    path.push(path[k-1]+next.end.distanceTo(last.end)+.05*next.rot.angleTo(last.rot));
    last=next;
  }
  let rows=times.map(time=>{
    if(time<from*clip.duration)return read(time);
    const want=share(time/clip.duration)*path[count];
    let k=1;while(k<count&&path[k]<want)k++;
    return read(at(k-1+Math.min(1,Math.max(0,(want-path[k-1])/Math.max(1e-9,path[k]-path[k-1])))));
  });
  pose.done();
  // Slowed down, the straight stretches between the source's keys show as
  // corners. Rounded off, except where the stretch begins and ends.
  const first=times.findIndex(time=>time>=from*clip.duration-1e-6);
  for(let pass=0;pass<4;pass++)rows=rows.map((row,i)=>{
    if(i<=first||i===rows.length-1)return row;
    const p=rows[i-1],n=rows[i+1];
    return {end:row.end.clone().lerp(p.end.clone().lerp(n.end,.5),.5),mid:row.mid.clone().lerp(p.mid.clone().lerp(n.mid,.5),.5),
      rot:row.rot.clone().slerp(p.rot.clone().slerp(n.rot,.5),.5)};
  });
  return rows;
}

export function compose(kind,rig,clip,score={},{step=1/60,stay=1,only=null,staff=null,bow=null,release=null,marks=[],lead=null,meet=null,hang=null}={}){
  const body=describe(rig),{node,chains,unit}=body;
  const authored=Object.keys(score).length>0;
  const duration=clip.duration,times=sampleTimes(clip,step);
  // A key exactly on each phase the game reads a socket at.
  for(const phase of [release?.phase,...marks].filter(Number.isFinite)){
    const time=phase*duration;
    if(!times.some(t=>Math.abs(t-time)<1e-5)){times.push(time);times.sort((a,b)=>a-b);}
  }
  const meetIndex=meet?times.findIndex(time=>time>=meet.phase*duration-1e-6):-1;
  const travel=chains.map(limb=>limb.kind==='arm'&&score.travel?.[limb.side]?travelled(rig,clip,limb,times,score.travel[limb.side]):null);
  const pose=poser(rig,clip);
  const foot=(limb,phase)=>{pose.at(phase*duration);return {p:limb.bones[2].getWorldPosition(V()),q:limb.bones[2].getWorldQuaternion(Q())};};
  const steps=chains.map(limb=>{
    const row=limb.kind==='leg'&&score.steps?.[limb.side];
    return row?{from:row[0],to:row[1],lift:row[2],a:foot(limb,row[0]),b:foot(limb,1)}:null;
  });
  const pelvis=node('pelvis'),chest=node('spine_03'),head=node('head'),neck=node('neck_01'),root=node('Root');
  const pelvisKeys=score.pelvis&&channels(score.pelvis,[['drop',1,0],['fwd',1,0],['side',1,0],['pitch',1,0],['yaw',1,0],['roll',1,0],['height',1,1],['level',1,0]]);
  const spineKeys=score.spine&&channels(score.spine,[['lean',1,0],['twist',1,0],['side',1,0],['w',1,1]]);
  const headKeys=score.head&&channels(score.head,[['pitch',1,0],['yaw',1,0],['roll',1,0],['w',1,1]]);
  const footKeys={};
  for(const s of ['l','r'])if(score.feet?.[s])footKeys[s]=channels(score.feet[s],[['add',3],['at',3],['pitch',1,0],['w',1,1]]);
  const armKeys={};
  for(const s of ['l','r'])if(score.arms?.[s]){
    const keys=score.arms[s];
    armKeys[s]={...channels(keys,[['at',3],['point',3],['palm',3],['w',1,keys.some(([,v])=>v.at)?1:0],['add',3],['elbow',3],['bend',1,1],['lead',1,0],['world',1,0],['free',1,0],['rest',1,0]]),
      space:keys.find(([,v])=>v.space)?.[1].space??'chest'};
  }
  const carry={...defaults[kind],...score.carry};
  const grips=[score.grip??[]].flat().map(grip=>({...grip,fist:fist(rig,grip.side,grip.depth?{depth:grip.depth}:{}),tool:node(grip.tool),handles:[],tools:[],fingers:[],weights:[]}));
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const frames=chains.map(()=>[]),parents=chains.map(()=>[]),ends=chains.map(()=>[]);
  const record={pelvis:[],spine:[[],[],[]],neck:[],head:[],props:body.props.map(()=>[])};
  const propBase=[],restRot={};
  // Which arm moves the release socket: its own hand, or the hand carrying its prop.
  let pin=null;
  if(release&&node(release.socket)){
    const socket=node(release.socket);
    let side=null;
    for(let up=socket;up&&!side;up=up.parent){
      const hand=/^hand_([lr])$/.exec(up.name);
      if(hand)side=hand[1];
      else if(carry[up.name])side=[carry[up.name]].flat()[0];
    }
    // What hangs is plumb there, so placing its cord places the socket.
    const hung=hang&&side===hang.side&&!!node(hang.prop).getObjectById(socket.id);
    if(side)pin={socket,side,hung,limb:chains.findIndex(l=>l.kind==='arm'&&l.side===side),frames:[]};
  }
  times.forEach((time,index)=>{
    const phase=duration?time/duration:0;
    pose.at(time);
    // Shipped hands, feet and props before anything moves.
    const base=chains.map(limb=>({end:limb.bones[2].getWorldPosition(V()),endRot:limb.bones[2].getWorldQuaternion(Q()),
      mid:limb.bones[1].getWorldPosition(V()),root:limb.bones[0].getWorldPosition(V())}));
    if(!index)chains.forEach((limb,i)=>{if(limb.kind==='arm')restRot[limb.side]=base[i].endRot.clone();});
    if(pin){
      const hand=base[pin.limb],at=pin.socket.getWorldPosition(V()),away=Math.abs(phase-release.phase);
      if(pin.hung)pin.frames.push({at:at.sub(hang.plumb),offset:hang.local.clone(),weight:smoothPin(away,score.pin??[.05,.4])});
      else pin.frames.push({at,offset:at.clone().sub(hand.end).applyQuaternion(hand.endRot.clone().invert()),weight:smoothPin(away,score.pin)});
    }
    const baseChest={p:chest.getWorldPosition(V()),q:chest.getWorldQuaternion(Q())};
    const baseShoulder={l:node('upperarm_l').getWorldPosition(V()),r:node('upperarm_r').getWorldPosition(V())};
    const props=body.props.map(prop=>({p:prop.getWorldPosition(V()),q:prop.getWorldQuaternion(Q())}));
    const rootQ=root.getWorldQuaternion(Q());
    const handle=grip=>{
      const point=grip.at?grip.tool.localToWorld(V(...grip.at)):node(grip.point).getWorldPosition(V());
      return {point,axis:node(grip.toward).getWorldPosition(V()).sub(point).normalize(),rot:grip.tool.getWorldQuaternion(Q())};
    };
    for(const grip of grips){
      const {from,to,ramp=.12}=grip;
      grip.handles.push(handle(grip));
      grip.tools.push({p:grip.tool.getWorldPosition(V()),q:grip.tool.getWorldQuaternion(Q())});
      grip.fingers.push(grip.fist.curl.map(({bone})=>bone.quaternion.clone()));
      grip.weights.push((from===undefined?1:smooth((phase-from)/ramp))*(to===undefined?1:smooth((to-phase)/ramp)));
    }
    if(pelvisKeys){
      const k=name=>pelvisKeys[name](phase);
      // Root may carry an axis change; the score speaks in the body's own up and forward.
      const facing=rootQ.clone().multiply(body.rootRest.clone().invert());
      const shift=V(k('side'),-k('drop'),k('fwd')).multiplyScalar(unit).applyQuaternion(facing);
      const turn=Q().setFromEuler(new THREE.Euler(k('pitch')*rad,k('yaw')*rad,k('roll')*rad,'YXZ'));
      const world=pelvis.getWorldPosition(V());
      world.y+=(root.getWorldPosition(V()).y+body.standing.pelvis*k('height')-world.y)*k('level');
      world.add(shift);
      const worldQ=facing.clone().multiply(turn).multiply(facing.clone().invert()).multiply(pelvis.getWorldQuaternion(Q()));
      pelvis.position.copy(pelvis.parent.worldToLocal(world));
      pelvis.quaternion.copy(pelvis.parent.getWorldQuaternion(Q()).invert().multiply(worldQ));
      rig.updateWorldMatrix(true,true);
    }
    if(spineKeys){
      const w=spineKeys.w(phase),pelvisQ=pelvis.getWorldQuaternion(Q()),{x,y,z}=body.hips;
      const want=Q().setFromAxisAngle(y,spineKeys.twist(phase)*rad).multiply(Q().setFromAxisAngle(z,-spineKeys.side(phase)*rad))
        .multiply(Q().setFromAxisAngle(x,spineKeys.lean(phase)*rad));
      const shipped=pelvisQ.clone().invert().multiply(chest.getWorldQuaternion(Q())).multiply(body.spineRest[2].clone().invert());
      const delta=shipped.clone().slerp(want,w);
      body.spine.forEach((bone,i)=>{
        const world=pelvisQ.clone().multiply(Q().slerp(delta,body.share[i])).multiply(body.spineRest[i]);
        bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(world));
        bone.updateWorldMatrix(false,false);
      });
      rig.updateWorldMatrix(true,true);
    }
    if(headKeys){
      const w=headKeys.w(phase),chestQ=chest.getWorldQuaternion(Q()),{x,y,z}=body.chest;
      const want=Q().setFromAxisAngle(y,headKeys.yaw(phase)*rad).multiply(Q().setFromAxisAngle(z,-headKeys.roll(phase)*rad))
        .multiply(Q().setFromAxisAngle(x,headKeys.pitch(phase)*rad));
      const shipped=chestQ.clone().invert().multiply(head.getWorldQuaternion(Q())).multiply(body.headRest.clone().invert());
      const delta=shipped.clone().slerp(want,w);
      const neckWorld=chestQ.clone().multiply(Q().slerp(delta,.45)).multiply(body.neckRest);
      neck.quaternion.copy(neck.parent.getWorldQuaternion(Q()).invert().multiply(neckWorld));
      neck.updateWorldMatrix(false,false);
      const headWorld=chestQ.clone().multiply(delta).multiply(body.headRest);
      head.quaternion.copy(neckWorld.clone().invert().multiply(headWorld));
      rig.updateWorldMatrix(true,true);
    }
    // A tool worn at the hips goes where the score turned them.
    if(pelvisKeys)for(const grip of grips)if(grip.tool.parent===pelvis)grip.handles[index]=handle(grip);
    record.pelvis.push({p:pelvis.position.clone(),q:pelvis.quaternion.clone()});
    body.spine.forEach((bone,i)=>record.spine[i].push(bone.quaternion.clone()));
    record.neck.push(neck.quaternion.clone());record.head.push(head.quaternion.clone());
    const chestQ=chest.getWorldQuaternion(Q()),handNow={};
    chains.forEach((limb,i)=>{
      const [a]=limb.bones,origin=a.getWorldPosition(V());
      let end=base[i].end.clone(),endRot=base[i].endRot.clone(),mid=base[i].mid.clone(),hold=stay,elbow=null,free=0;
      if(limb.kind==='arm'){
        // The shipped hand rides the chest it was keyed against.
        const turn=chestQ.clone().multiply(baseChest.q.clone().invert());
        const ride=point=>point.clone().sub(baseShoulder[limb.side]).applyQuaternion(turn).add(origin);
        end=ride(base[i].end);mid=ride(base[i].mid);endRot=turn.clone().multiply(base[i].endRot);
        const row=travel[i]?.[index];
        if(row){
          end=row.end.clone().applyQuaternion(chestQ).add(origin);mid=row.mid.clone().applyQuaternion(chestQ).add(origin);
          endRot=chestQ.clone().multiply(row.rot);
        }
        const keys=armKeys[limb.side];
        if(keys){
          // `world` keeps the shipped wrist where it was in the world (a release point).
          free=Math.max(0,Math.min(1,keys.free(phase)));
          const held=Math.max(0,Math.min(1,keys.world(phase)));
          if(held>0){end.lerp(base[i].end,held);endRot.slerp(base[i].endRot,held);hold=stay*(1-held);}
        }
        const side=limb.side==='l'?1:-1,{x,y,z}=body.chest;
        const toWorld=([out,up,fwd])=>V().addScaledVector(x,out*side).addScaledVector(y,up).addScaledVector(z,fwd).applyQuaternion(chestQ);
        if(keys){
          const w=Math.max(0,Math.min(1,keys.w(phase)));
          if(keys.add)end.add(toWorld(keys.add(phase)).multiplyScalar(unit));
          if(keys.at&&w>0){
            let anchor=origin,frame=chestQ,axes=body.chest;
            if(keys.space==='pelvis'){anchor=pelvis.getWorldPosition(V());frame=pelvis.getWorldQuaternion(Q());axes=body.hips;}
            const local=([out,up,fwd])=>V().addScaledVector(axes.x,out*side).addScaledVector(axes.y,up).addScaledVector(axes.z,fwd).applyQuaternion(frame);
            const target=anchor.clone().add(local(keys.at(phase)).multiplyScalar(unit));
            end.lerp(target,w);
            if(keys.point&&keys.palm){
              const point=local(keys.point(phase)).normalize(),palm=local(keys.palm(phase));
              palm.addScaledVector(point,-palm.dot(point)).normalize();
              const {along,palm:palmLocal}=body.hands[limb.side],flat=palmLocal.clone().addScaledVector(along,-palmLocal.dot(along)).normalize();
              endRot.slerp(frameTo(along,flat,point,palm),w);
            }
            hold=Math.min(hold,stay*(1-w));
          }
          // `rest` turns the hand as it hung when the clip began (a bell or gourd hangs plumb again).
          const rest=Math.max(0,Math.min(1,keys.rest(phase)));
          if(rest>0)endRot.slerp(restRot[limb.side],rest);
          // `elbow` names the side the elbow is held to while the hand is authored.
          if(keys.elbow){
            const line=end.clone().sub(origin).normalize();
            elbow=restingElbow(limb,chestQ,line).lerp(toWorld(keys.elbow(phase)).normalize(),(keys.at?Math.max(w,keys.lead(phase)):1)*Math.max(0,Math.min(1,keys.bend(phase))));
          }
        }
        if(hang?.side===limb.side){
          free=Math.max(free,hang.free);
          // Its weight draws the arm down, as far as the hand is not raised.
          const low=smooth(-end.clone().sub(origin).normalize().dot(body.chest.y.clone().applyQuaternion(chestQ)));
          end.y-=(hang.drop??0)*unit*low;
        }
        handNow[limb.side]={end,endRot,was:base[i]};
      }
      if(steps[i]&&phase>=steps[i].from){
        const {from,to,lift,a,b}=steps[i],w=smooth((phase-from)/(to-from));
        end=a.p.clone().lerp(b.p,w);end.y+=lift*unit*Math.sin(Math.PI*w);endRot=a.q.clone().slerp(b.q,w);
      }
      if(limb.kind==='leg'&&footKeys[limb.side]){
        const keys=footKeys[limb.side];
        if(keys.add)end.add(V(...keys.add(phase)).multiplyScalar(unit));
        const w=keys.at?keys.w(phase):0;
        if(w>0){
          const facing=rootQ.clone().multiply(body.rootRest.clone().invert()),length=limb.lengths[0]+limb.lengths[1];
          const [out,up,fwd]=keys.at(phase),{up:sole,rot}=body.standing.foot[limb.side],under=pelvis.getWorldPosition(V());
          under.y=root.getWorldPosition(V()).y+sole;
          end.lerp(V(out*(limb.side==='l'?1:-1),up,fwd).multiplyScalar(length).applyQuaternion(facing).add(under),w);
          endRot.slerp(facing.clone().multiply(Q().setFromAxisAngle(V(1,0,0),keys.pitch(phase)*rad)).multiply(rot),w);
          // The knee leads: the shipped one belongs to another step.
          mid.lerp(origin.clone().add(end).multiplyScalar(.5).add(V(0,0,.5*length).applyQuaternion(facing)),w);
        }
      }
      frames[i].push({base:limb.base.getWorldQuaternion(Q()),root:origin,mid,end,endRot,dt:index?time-times[index-1]:1/30,hold,elbow,free});
      parents[i].push(a.parent.getWorldQuaternion(Q()));
    });
    propBase.push({props,rootQ,rootP:root.getWorldPosition(V()),hands:{l:base[chains.findIndex(l=>l.kind==='arm'&&l.side==='l')],r:base[chains.findIndex(l=>l.kind==='arm'&&l.side==='r')]},phase});
  });
  pose.done();
  if(bow){
    bow.guide(clip,times,frames[chains.findIndex(l=>l.kind==='arm'&&l.side==='l')]);
    // Once: the pass after a join reads hands that are already in place.
    if(authored)bow.draw(clip,times,frames[chains.findIndex(l=>l.kind==='arm'&&l.side==='r')]);
  }
  if(staff)staff(clip,times,frames[chains.findIndex(l=>l.kind==='arm'&&l.side==='l')],score.staff);
  for(const grip of grips){
    const index=chains.findIndex(l=>l.kind==='arm'&&l.side===grip.side),hands=gripHand(chains[index],grip.fist,frames[index],grip.handles,grip.weights[0]>.5?lead?.hands?.[grip.side]??null:null,
      meet?.hands?.[grip.side]?{index:meetIndex,rot:meet.hands[grip.side]}:null,grip.resting,grip.turn);
    frames[index].forEach((frame,f)=>{
      const w=grip.weights[f];
      frame.end.lerp(hands[f].end,w);frame.endRot.slerp(hands[f].endRot,w);
    });
  }
  const report=[],solvedBy={};
  chains.forEach((limb,i)=>{
    if(only&&!only.includes(`${limb.kind}_${limb.side}`))return;
    const key=`${limb.kind}_${limb.side}`,start={lead:lead?.normals?.[key]??null,meet:meet?.normals?.[key]?{index:meetIndex,normal:meet.normals[key]}:null};
    let solved=solveLimb(limb,frames[i],start);
    if(pin&&pin.limb===i){
      // Where the wrist must be for the socket to sit on its recorded path,
      // found with the hand turn the solve gives; the asked wrist then
      // blends to it by the pin's weight, so the pin comes on gradually.
      const asked=frames[i].map(frame=>frame.end.clone()),fixed=asked.map(end=>end.clone());
      // What hangs swings on its way there and rings after it, so only the
      // launch itself is recorded: the frames round it take the same shift.
      const mark=times.reduce((best,t,f)=>Math.abs(t-release.phase*duration)<Math.abs(times[best]-release.phase*duration)?f:best,0);
      for(let pass=0;pin.hung&&pass<12;pass++){
        const {at,offset}=pin.frames[mark],state=solved[mark];
        const shift=at.clone().sub(offset.clone().applyQuaternion(state.endRot??frames[i][mark].endRot).add(state.end));
        if(shift.length()<1e-4)break;
        frames[i].forEach((frame,f)=>frame.end.addScaledVector(shift,pin.frames[f].weight));
        solved=solveLimb(limb,frames[i],start);
      }
      for(let pass=0;!pin.hung&&pass<8;pass++){
        let worst=0;
        solved.forEach((state,f)=>{
          const {at,offset,weight}=pin.frames[f];
          if(weight<=0)return;
          const now=offset.clone().applyQuaternion(state.endRot??frames[i][f].endRot).add(state.end),shift=at.clone().sub(now);
          if(weight>=.999)worst=Math.max(worst,shift.length());
          fixed[f].add(shift);
          frames[i][f].end.copy(fixed[f]);
        });
        if(worst<2e-4)break;
        solved=solveLimb(limb,frames[i],start);
      }
      let blended=false;
      if(!pin.hung)frames[i].forEach((frame,f)=>{
        const {weight}=pin.frames[f];
        if(weight>0&&weight<.999){frame.end.lerpVectors(asked[f],fixed[f],weight);blended=true;}
      });
      if(blended)solved=solveLimb(limb,frames[i],start);
    }
    solvedBy[`${limb.kind}_${limb.side}`]=solved;
    const values=[[],[],[]],last=[null,null,null];
    solved.forEach((s,f)=>{
      const locals=[parents[i][f].clone().invert().multiply(s.rots[0]),s.rots[0].clone().invert().multiply(s.rots[1]),
        s.rots[1].clone().invert().multiply(s.endRot??frames[i][f].endRot)];
      locals.forEach((q,k)=>{
        q.normalize();
        if(last[k]&&last[k].dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);
        last[k]=q;values[k].push(q.x,q.y,q.z,q.w);
      });
    });
    limb.bones.forEach((bone,k)=>setTrack(clip,bone.name,'quaternion',times,values[k]));
    const final=solved[solved.length-1];
    report.push({limb:`${limb.kind}_${limb.side}`,side:limb.side,kind:limb.kind,endNormal:final.normal.clone(),endRot:(final.endRot??frames[i][solved.length-1].endRot).clone(),
      shift:Math.max(...solved.map(s=>s.shift)),moved:Math.max(...solved.map(s=>s.moved)),
      strain:solved.map(s=>s.strain)});
  });
  const quats=list=>{const out=[];let last=null;for(const q of list){if(last&&last.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);last=q;out.push(q.x,q.y,q.z,q.w);}return out;};
  if(pelvisKeys){
    setTrack(clip,'pelvis','position',times,record.pelvis.flatMap(({p})=>[p.x,p.y,p.z]));
    setTrack(clip,'pelvis','quaternion',times,quats(record.pelvis.map(({q})=>q)));
  }
  if(spineKeys)body.spine.forEach((bone,i)=>setTrack(clip,bone.name,'quaternion',times,quats(record.spine[i])));
  if(headKeys){setTrack(clip,'neck_01','quaternion',times,quats(record.neck));setTrack(clip,'head','quaternion',times,quats(record.head));}
  for(const grip of grips){
    const index=chains.findIndex(l=>l.kind==='arm'&&l.side===grip.side),solved=solvedBy[`arm_${grip.side}`];
    if(solved){
      const positions=[],rotations=[];
      solved.forEach((s,f)=>{
        const inv=(s.endRot??frames[index][f].endRot).clone().invert(),tool=grip.tools[f];
        // Where the elbow could not fold far enough the wrist stopped short; the tool stays in the hand.
        const short=s.end.clone().sub(frames[index][f].end);
        positions.push(tool.p.clone().add(short).sub(s.end).applyQuaternion(inv));rotations.push(inv.multiply(tool.q));
      });
      // A tool that is the hand's child is keyed in the hand; one that stands
      // on its own (a staff on the ground) keeps its keys and the hand turns on it.
      if(grip.tool.parent===chains[index].bones[2]){
        setTrack(clip,grip.tool.name,'position',times,positions.flatMap(v=>[v.x,v.y,v.z]));
        setTrack(clip,grip.tool.name,'quaternion',times,quats(rotations));
      }
      const closed=fistPose(grip.fist);
      closed.forEach(({bone,q},b)=>setTrack(clip,bone.name,'quaternion',times,quats(grip.fingers.map((list,f)=>list[b].clone().slerp(q,grip.weights[f]*(grip.close??1))))));
    }
  }
  // Props in a hand go where the hand went.
  body.props.forEach((prop,p)=>{
    const rule=carry[prop.name];
    if(!rule)return;
    const [side,from=0,to=1]=Array.isArray(rule)?rule:[rule];
    const solved=solvedBy[`arm_${side}`],index=chains.findIndex(l=>l.kind==='arm'&&l.side===side);
    if(!solved)return;
    let changed=false;
    const positions=[],rotations=[],cord=hang?.prop===prop.name?prop.worldToLocal(node(hang.point).getWorldPosition(V())):null;
    propBase.forEach((frame,f)=>{
      const was=frame.hands[side],now={p:solved[f].end,q:solved[f].endRot??frames[index][f].endRot},shipped=frame.props[p];
      let world=shipped;
      if(frame.phase>=from-1e-6&&frame.phase<=to+1e-6){
        const rel=was.endRot.clone().invert(),offset=shipped.p.clone().sub(was.end).applyQuaternion(rel);
        world={p:offset.applyQuaternion(now.q).add(now.p),q:now.q.clone().multiply(rel.multiply(shipped.q))};
        if(cord){
          world.p.add(cord.clone().applyQuaternion(world.q)).sub(cord.clone().applyQuaternion(shipped.q));
          world.q=shipped.q.clone();
        }
        if(world.p.distanceTo(shipped.p)>1e-5||Math.abs(world.q.dot(shipped.q))<1-1e-9)changed=true;
      }
      const inv=frame.rootQ.clone().invert();
      positions.push(world.p.clone().sub(frame.rootP).applyQuaternion(inv));rotations.push(inv.multiply(world.q));
    });
    if(!changed)return;
    setTrack(clip,prop.name,'position',times,positions.flatMap(v=>[v.x,v.y,v.z]));
    setTrack(clip,prop.name,'quaternion',times,quats(rotations));
  });
  return report;
}

export function setTrack(clip,name,property,times,values){
  const Track=property==='quaternion'?THREE.QuaternionKeyframeTrack:THREE.VectorKeyframeTrack;
  const track=new Track(`${name}.${property}`,times.slice(),values),index=clip.tracks.findIndex(t=>t.name===track.name);
  if(index<0)clip.tracks.push(track);else clip.tracks[index]=track;
}

// The hinge normals and hand turns a solved clip holds at `time`: what a
// clip that starts from, or cuts to, that pose has to agree with.
export function poseAt(rig,clip,time){
  const {chains}=describe(rig),pose=poser(rig,clip),normals={},hands={};
  pose.at(time);
  for(const limb of chains){
    normals[`${limb.kind}_${limb.side}`]=limb.local[0].hinge.clone().applyQuaternion(limb.bones[0].getWorldQuaternion(Q())).normalize();
    if(limb.kind==='arm')hands[limb.side]=limb.bones[2].getWorldQuaternion(Q());
  }
  pose.done();
  return {normals,hands};
}
