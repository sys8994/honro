// Anatomical re-solve of arm and leg chains in a clip.
//
// A retargeted or hand-keyed clip can put a wrist or an ankle where it
// belongs and still reach it with a joint no body has: the elbow hinge
// turned sideways in the upper arm, the humerus wrung past its range, the
// knee pointing away from the foot. This pass keeps what the clip means
// (where each hand and foot is and how it is turned, the torso, the
// timing) and rebuilds the two bones between so that
//   - elbow and knee are hinges: the bone's own hinge axis is the normal
//     of the plane the limb bends in;
//   - the humerus and femur stay inside their axial range, measured from
//     the neutral the arm-down / standing pose carries along the shortest
//     swing;
//   - the wrist stays inside flexion, deviation and forearm turn limits,
//     and the ankle inside the yaw the shin allows.
// The elbow or knee moves on its circle around the shoulder–wrist (hip–
// ankle) line only as far as those limits ask, chosen over the whole clip
// at once so the limb never flips between two frames.
import {THREE} from '../../../topview/characters/world-api.mjs';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const deg=180/Math.PI,rad=Math.PI/180;
const over=(value,lo,hi)=>value<lo?lo-value:value>hi?value-hi:0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const signedAbout=(from,to,axis)=>{
  const a=from.clone().addScaledVector(axis,-from.dot(axis)),b=to.clone().addScaledVector(axis,-to.dot(axis));
  if(a.lengthSq()<1e-10||b.lengthSq()<1e-10)return 0;
  return Math.atan2(V().crossVectors(a,b).dot(axis),a.dot(b))*deg;
};
// Rotation taking the orthonormal pair (a0,b0) to (a1,b1).
function frameTo(a0,b0,a1,b1){
  const basis=(a,b)=>{const x=a.clone().normalize(),z=V().crossVectors(x,b).normalize(),y=V().crossVectors(z,x);return new THREE.Matrix4().makeBasis(x,y,z);};
  return Q().setFromRotationMatrix(basis(a1,b1).multiply(basis(a0,b0).transpose()));
}

export const ranges=Object.freeze({
  // Humeral axial rotation, + inward. [comfortable lo, hi], [hard lo, hi];
  // outward range grows as the arm lifts (a cocked throw).
  shoulder:{soft:[-55,90],hard:[-80,125],lift:[-30,-25]},
  // Upper arm behind the chest's plane, measured against the rib cage (so the
  // shoulder girdle's own tilt is in it): swung back from hanging (60° at
  // the joint plus the girdle), and level with the shoulder.
  shoulderBack:{down:70,level:45},
  hip:{soft:[-35,35],hard:[-60,60]},
  forearmTurn:{soft:75,hard:100},
  wristFlex:{soft:65,hard:90},wristSide:{soft:30,hard:50},
  footYaw:{soft:30,hard:50},
  elbowFold:150,kneeFold:155
});

export function limbs(rig){
  const node=name=>rig.getObjectByName(name);
  rig.updateWorldMatrix(true,true);
  const P=name=>node(name).getWorldPosition(V()),R=name=>node(name).getWorldQuaternion(Q());
  const out=[];
  // The way the body faces at rest (toes ahead of ankles).
  const ahead=node('ball_l')&&node('foot_l')?P('ball_l').sub(P('foot_l')).setY(0).normalize():V(0,0,1);
  for(const s of ['l','r']){
    const sign=s==='l'?1:-1;
    {
      const [A,B,C,base]=[`upperarm_${s}`,`lowerarm_${s}`,`hand_${s}`,'spine_03'];
      const u=P(B).sub(P(A)).normalize(),f=P(C).sub(P(B)).normalize(),hinge=V().crossVectors(u,f).normalize();
      const baseInv=R(base).invert(),down=V(0,-1,0);
      const along=P(`middle_01_${s}`).sub(P(C)).normalize(),across=P(`pinky_01_${s}`).sub(P(`index_01_${s}`)).normalize();
      const palm=V().crossVectors(along,across).normalize(),side=V().crossVectors(palm,along).normalize();
      const endInv=R(C).invert();
      out.push({kind:'arm',side:s,sign,bones:[A,B,C].map(node),base:node(base),
        lengths:[P(A).distanceTo(P(B)),P(B).distanceTo(P(C))],
        local:[{axis:u.clone().applyQuaternion(R(A).invert()),hinge:hinge.clone().applyQuaternion(R(A).invert())},
          {axis:f.clone().applyQuaternion(R(B).invert()),hinge:hinge.clone().applyQuaternion(R(B).invert())}],
        // Neutral hinge with the limb hanging straight down, in the base frame.
        neutral:{dir:down.clone().applyQuaternion(baseInv),hinge:hinge.clone().applyQuaternion(Q().setFromUnitVectors(u,down)).applyQuaternion(baseInv)},
        up:V(0,1,0).applyQuaternion(baseInv),forward:ahead.clone().applyQuaternion(baseInv),
        end:{fore:f.clone().applyQuaternion(endInv),side:side.clone().applyQuaternion(endInv),palm:palm.clone().applyQuaternion(endInv),
          rel:R(B).invert().multiply(R(C))},
        fold:ranges.elbowFold});
    }
    {
      const [A,B,C,base]=[`thigh_${s}`,`calf_${s}`,`foot_${s}`,'pelvis'];
      const t=P(B).sub(P(A)).normalize(),c=P(C).sub(P(B)).normalize(),hinge=V(1,0,0).addScaledVector(t,-t.x).normalize();
      const baseInv=R(base).invert(),endInv=R(C).invert();
      const toe=P(`ball_${s}`).sub(P(C)).normalize();
      out.push({kind:'leg',side:s,sign,bones:[A,B,C].map(node),base:node(base),
        lengths:[P(A).distanceTo(P(B)),P(B).distanceTo(P(C))],
        local:[{axis:t.clone().applyQuaternion(R(A).invert()),hinge:hinge.clone().applyQuaternion(R(A).invert())},
          {axis:c.clone().applyQuaternion(R(B).invert()),hinge:V(1,0,0).addScaledVector(c,-c.x).normalize().applyQuaternion(R(B).invert())}],
        neutral:{dir:t.clone().applyQuaternion(baseInv),hinge:hinge.clone().applyQuaternion(baseInv)},
        up:V(0,1,0).applyQuaternion(baseInv),
        end:{toe:toe.clone().applyQuaternion(endInv)},
        fold:ranges.kneeFold});
    }
  }
  return out;
}

// Axial turn of the first bone, + inward, for a limb direction `dir` and
// bend-plane normal `normal` (both in world), given the base orientation.
export function axialTurn(limb,baseWorld,dir,normal){
  const inv=baseWorld.clone().invert(),d=dir.clone().applyQuaternion(inv),n=normal.clone().applyQuaternion(inv);
  const n0=limb.neutral.hinge.clone().applyQuaternion(Q().setFromUnitVectors(limb.neutral.dir,d));
  return signedAbout(n0,n,d)*limb.sign;
}
export function axialRange(limb,baseWorld,dir){
  if(limb.kind==='leg')return ranges.hip;
  const raised=Math.acos(clamp(-dir.clone().applyQuaternion(baseWorld.clone().invert()).dot(limb.up),-1,1))*deg,lift=clamp(raised/90,0,1);
  const {soft,hard,lift:[a,b]}=ranges.shoulder;
  // Carrying the neutral from arm-down along the shortest swing has no
  // answer for an arm straight up (every swing is as short). Above 120°
  // the reading loses meaning with it, so the range opens toward that pole.
  const pole=clamp((raised-120)/50,0,1)*90;
  return {soft:[soft[0]+a*lift-pole,soft[1]+pole],hard:[hard[0]+b*lift-pole,hard[1]+pole]};
}

// Where a relaxed elbow lies for a wrist in direction `line` from the
// shoulder (world). Joint limits alone admit an elbow pressed into the waist
// with the forearm splayed outward: possible, and wrong to every eye. An arm
// at rest folds in the vertical plane it hangs or reaches in (behind a
// hanging arm, under a reaching one), opened a little away from the ribs;
// lifted out to the side it sinks under its own weight.
export function restingElbow(limb,baseWorld,line){
  const inv=baseWorld.clone().invert(),w=line.clone().applyQuaternion(inv);
  const out=V().crossVectors(limb.up,limb.forward).multiplyScalar(limb.sign);
  const x=w.dot(out),y=w.dot(limb.up),z=w.dot(limb.forward);
  const e=V().addScaledVector(out,.3).addScaledVector(limb.up,-z-1.8*x*x).addScaledVector(limb.forward,y-.3*x*x);
  return e.addScaledVector(w,-e.dot(w)).normalize().applyQuaternion(baseWorld);
}

// The joint angles a limb pose asks of the body. `mid` is the elbow or
// knee position, `end`/`endRot` the wrist or ankle; `free` how far the hand
// may settle on its forearm from there.
export function strain(limb,baseWorld,root,mid,end,endRot,free=0){
  const u=mid.clone().sub(root).normalize(),f=end.clone().sub(mid).normalize();
  const line=end.clone().sub(root),w=line.clone().normalize();
  let e=mid.clone().sub(root);e.addScaledVector(w,-e.dot(w));
  const bent=e.length()/limb.lengths[0];
  const normal=bent>1e-4?V().crossVectors(e.normalize(),w).normalize():null;
  const out={bent,fold:Math.acos(clamp(u.dot(f),-1,1))*deg,turn:null,normal};
  if(normal){out.turn=axialTurn(limb,baseWorld,u,normal);out.range=axialRange(limb,baseWorld,u);}
  if(limb.kind==='arm'){
    // How far the upper arm reaches behind the chest's own plane. Swung
    // straight back from hanging it goes about 70° (a running stride, the
    // end of a cut); lifted out to the side, level with the shoulder, some
    // 45° behind it (a throw cocked beside the head). The lift is read in
    // the chest's plane, so reaching back does not itself count as lifting.
    const local=u.clone().applyQuaternion(baseWorld.clone().invert()),ahead=local.dot(limb.forward);
    const flat=local.clone().addScaledVector(limb.forward,-ahead),size=flat.length();
    const lift=size>1e-6?size*Math.acos(clamp(-flat.dot(limb.up)/size,-1,1))*deg/90:0;
    out.back=Math.asin(clamp(-ahead,-1,1))*deg;
    out.backLimit=ranges.shoulderBack.down+(ranges.shoulderBack.level-ranges.shoulderBack.down)*clamp(lift,0,1);
  }
  if(limb.kind==='arm'&&normal){
    // Forearm as a pure hinge off the upper arm, then what the hand asks.
    const lower=frameTo(limb.local[1].axis,limb.local[1].hinge,f,normal);
    if(free>0)endRot=endRot.clone().slerp(lower.clone().multiply(limb.end.rel),free);
    const rel=lower.clone().invert().multiply(endRot).multiply(limb.end.rel.clone().invert());
    // rel is the hand's turn from its bind relation, in the forearm frame.
    const axis=limb.local[1].axis,d=rel.x*axis.x+rel.y*axis.y+rel.z*axis.z;
    let twist=2*Math.atan2(d,rel.w)*deg;if(twist>180)twist-=360;if(twist<-180)twist+=360;
    out.forearmTurn=twist;
    const fore=f.clone().applyQuaternion(endRot.clone().invert());
    out.wristFlex=signedAbout(limb.end.fore,fore,limb.end.side);
    out.wristSide=signedAbout(limb.end.fore,fore,limb.end.palm);
  }
  if(limb.kind==='leg'&&normal){
    const toe=limb.end.toe.clone().applyQuaternion(endRot),forward=V().crossVectors(f,normal);
    out.footYaw=signedAbout(forward,toe,f)*limb.sign;
  }
  return out;
}

function cost(limb,s){
  let c=0,hard=0;
  if(s.turn!==null){
    const soft=over(s.turn,...s.range.soft),h=over(s.turn,...s.range.hard);
    // A hand past its wrist gives afterwards (easeHand); a shoulder cannot, so it weighs most.
    c+=(soft/12)**2;hard+=10*h;
  }
  if(s.back!==undefined){c+=(over(s.back,-180,s.backLimit-15)/10)**2;hard+=10*over(s.back,-180,s.backLimit);}
  if(limb.kind==='arm'&&s.forearmTurn!==undefined){
    c+=(over(Math.abs(s.forearmTurn),0,ranges.forearmTurn.soft)/14)**2;
    // Past its limit the hand turns in the fingers instead (the follower below), so the excess counts up to a point:
    // an elbow thrown round in two frames to chase a half turn of the hand is the worse answer.
    hard+=Math.min(20,over(Math.abs(s.forearmTurn),0,ranges.forearmTurn.hard));
    c+=(over(Math.abs(s.wristFlex),0,ranges.wristFlex.soft)/14)**2;hard+=over(Math.abs(s.wristFlex),0,ranges.wristFlex.hard);
    c+=(over(Math.abs(s.wristSide),0,ranges.wristSide.soft)/12)**2;hard+=over(Math.abs(s.wristSide),0,ranges.wristSide.hard);
  }
  if(limb.kind==='leg'&&s.footYaw!==undefined){
    c+=(over(Math.abs(s.footYaw),0,ranges.footYaw.soft)/10)**2;hard+=over(Math.abs(s.footYaw),0,ranges.footYaw.hard);
  }
  return c+(hard/5)**2*4+(hard>0?6:0);
}

// A hand asked to turn further than a wrist and forearm go gives up the
// excess: the wrist keeps its place and the hand stops at the limit.
const margin=2;
function easeHand(limb,frame,mid,end,normal){
  let endRot=frame.endRot.clone(),s=strain(limb,frame.base,frame.root,mid,end,endRot);s.normal=normal;
  const f=end.clone().sub(mid).normalize();
  const tries=[['forearmTurn',ranges.forearmTurn.hard,()=>f],
    ['wristSide',ranges.wristSide.hard,()=>limb.end.palm.clone().applyQuaternion(endRot)],
    ['wristFlex',ranges.wristFlex.hard,()=>limb.end.side.clone().applyQuaternion(endRot)]];
  for(let pass=0;pass<4;pass++){
    let changed=false;
    for(const [key,limit,axisOf] of tries){
      const excess=Math.abs(s[key])-(limit-margin);
      if(excess<=0)continue;
      const axis=axisOf();
      let best=null;
      for(const sign of [1,-1]){
        const q=Q().setFromAxisAngle(axis,sign*excess*rad).multiply(endRot),t=strain(limb,frame.base,frame.root,mid,end,q);
        if(!best||Math.abs(t[key])<Math.abs(best.t[key]))best={q,t};
      }
      endRot=best.q;s=best.t;s.normal=normal;changed=true;
    }
    if(!changed)break;
  }
  return {endRot,strain:s};
}

const steps=72;
// Degrees off the resting elbow that cost as much as one soft joint limit
// passed; share of the pull the source's own elbow keeps.
const restingWidth=26,sourceElbow=.18;
// Least strain over every elbow (knee) position for one wrist (ankle) pose;
// a pose out of reach costs its shortfall.
export function poseCost(limb,base,root,end,endRot,mid=null,resting=false){
  const [l1,l2]=limb.lengths,line=end.clone().sub(root),dist=line.length(),w=line.clone().normalize();
  const most=(l1+l2)*.9995,least=Math.sqrt(l1*l1+l2*l2-2*l1*l2*Math.cos((180-limb.fold)*rad));
  const reach=clamp(dist,least,most),miss=Math.abs(dist-reach);
  const a=(l1*l1-l2*l2+reach*reach)/(2*reach),r=Math.sqrt(Math.max(1e-8,l1*l1-a*a));
  const e1=Math.abs(w.y)<.9?V().crossVectors(w,V(0,1,0)).normalize():V().crossVectors(w,V(1,0,0)).normalize(),e2=V().crossVectors(w,e1);
  const centre=root.clone().addScaledVector(w,a),target=root.clone().addScaledVector(w,reach);
  // The elbow the clip was authored with: a hand turn that only works with
  // the elbow somewhere else (out in front of the chest, say) costs that swing.
  let side=null,weight=0;
  if(mid&&!resting){
    side=mid.clone().sub(root);side.addScaledVector(w,-side.dot(w));
    weight=clamp(side.length()/(.25*l1),0,1);
    if(weight>0)side.normalize();
  }
  // `resting`: an elbow lifted off its rest costs the grip what it costs the solve.
  let rest=null,ease=0;
  if(resting){
    rest=restingElbow(limb,base,w);rest.addScaledVector(w,-rest.dot(w));
    ease=clamp(rest.length()/.35,0,1);rest.normalize();
  }
  let low=Infinity;
  for(let k=0;k<steps;k+=2){
    const phi=k*2*Math.PI/steps,dir=e1.clone().multiplyScalar(Math.cos(phi)).addScaledVector(e2,Math.sin(phi));
    // A grip is chosen for the elbow the clip has. Costed over every elbow,
    // two hand turns a frame apart could each be easy on opposite elbow
    // sides, and the arm then had to be thrown across between them.
    const off=weight>0?Math.acos(clamp(dir.dot(side),-1,1))*deg:0;
    if(weight>=.5&&off>60)continue;
    let c=cost(limb,strain(limb,base,root,centre.clone().addScaledVector(dir,r),target,endRot));
    if(weight>0)c+=weight*(off/45)**2;
    if(ease>0)c+=ease*(Math.acos(clamp(dir.dot(rest),-1,1))*deg/restingWidth)**2;
    if(c<low)low=c;
  }
  // A hand drawn in close to its own shoulder leaves the elbow nowhere
  // steady to be: a small move of the hand throws it round.
  const folded=180-Math.acos(clamp((l1*l1+l2*l2-reach*reach)/(2*l1*l2),-1,1))*deg;
  return low+(miss*60)**2+(over(folded,0,115)/8)**2;
}
// frames: [{base:Quaternion, root, mid, end: Vector3, endRot: Quaternion, dt}]
// Returns per frame {mid, rots:[first, second] world quaternions, end}.
// lead: world hinge normal the limb ended the previous clip with (the first frame starts near it).
// meet: {index, normal}: from that frame on the limb is in a pose another clip already holds (the game cuts to it there).
export function solveLimb(limb,frames,{stay=1,avoid=null,lead=null,meet=null}={}){
  const [l1,l2]=limb.lengths,prepared=frames.map(frame=>{
    const line=frame.end.clone().sub(frame.root);let dist=line.length();
    const w=line.clone().normalize();
    const least=Math.sqrt(l1*l1+l2*l2-2*l1*l2*Math.cos((180-limb.fold)*rad)),most=(l1+l2)*.9995;
    const reach=clamp(dist,least,most),end=frame.root.clone().addScaledVector(w,reach);
    const a=(l1*l1-l2*l2+reach*reach)/(2*reach),r=Math.sqrt(Math.max(0,l1*l1-a*a));
    let e=frame.mid.clone().sub(frame.root);e.addScaledVector(w,-e.dot(w));
    const authored=e.length();
    // Zero angle: the authored elbow side. A nearly straight limb has none
    // to speak of (its elbow lies on the line), and left free the same
    // hanging arm was solved with a different roll in each clip, so clips
    // that meet at one pose met with the arm turned in its sleeve. There the
    // zero is the neutral hinge, and it holds.
    const n0=limb.neutral.hinge.clone().applyQuaternion(Q().setFromUnitVectors(limb.neutral.dir,w.clone().applyQuaternion(frame.base.clone().invert()))).applyQuaternion(frame.base);
    const neutral=V().crossVectors(w,n0).normalize(),bent=clamp(authored/(.25*l1),0,1);
    e=authored<1e-4?neutral:e.normalize().multiplyScalar(bent).addScaledVector(neutral,1-bent);
    if(e.lengthSq()<1e-6)e=neutral;
    const e1=e.addScaledVector(w,-e.dot(w)).normalize(),e2=V().crossVectors(w,e1);
    const centre=frame.root.clone().addScaledVector(w,a);
    const weight=Math.max(bent,.35);
    // An arm answers to its resting elbow (or the one its score asks for).
    // The source's own elbow only colours that: retargeted clips of one actor
    // disagreed by 110° about the same hanging hand, and the arm turned over
    // at every change of clip.
    let rest=null,ease=0;
    if(limb.kind==='arm'){
      rest=frame.elbow?.clone()??restingElbow(limb,frame.base,w);
      rest.addScaledVector(w,-rest.dot(w));
      ease=clamp(rest.length()/.35,0,1);
      rest.normalize();
    }
    const states=[];
    const make=phi=>{
      const dir=e1.clone().multiplyScalar(Math.cos(phi)).addScaledVector(e2,Math.sin(phi));
      const mid=centre.clone().addScaledVector(dir,r),normal=V().crossVectors(dir,w).normalize();
      const s=strain(limb,frame.base,frame.root,r>1e-5?mid:mid.clone().addScaledVector(dir,1e-4),end,frame.endRot,frame.free??0);
      s.normal=normal;
      if(s.turn===null){s.turn=axialTurn(limb,frame.base,w,normal);s.range=axialRange(limb,frame.base,w);}
      const turn=Math.min(phi,2*Math.PI-phi)*deg;
      let c=cost(limb,s)+(frame.hold??stay)*weight*(rest?sourceElbow:1)*(turn/45)**2;
      if(ease>0)c+=ease*(Math.acos(clamp(dir.dot(rest),-1,1))*deg/restingWidth)**2;
      if(avoid)c+=avoid(mid,frame);
      return {phi,mid,normal,cost:c,strain:s};
    };
    for(let k=0;k<steps;k++)states.push(make(k*2*Math.PI/steps));
    return {frame,end,w,states,make,e1,e2,moved:end.distanceTo(frame.end)};
  });
  // One path through all frames: least strain, no jumps.
  const n=prepared.length,best=[],from=[];
  for(let i=0;i<n;i++){
    best.push(new Float64Array(steps));from.push(new Int16Array(steps));
    // An elbow swings round its shoulder–wrist line at up to ~360°/s on its
    // own; beyond that it only turns as fast as that line itself does.
    const dt=Math.max(1/120,prepared[i].frame.dt??1/30);
    const free=540*dt+(i?Math.acos(clamp(prepared[i-1].w.dot(prepared[i].w),-1,1))*deg:0);
    for(let k=0;k<steps;k++){
      if(!i){
        const off=lead?Math.acos(clamp(lead.dot(prepared[i].states[k].normal),-1,1))*deg:0;
        best[i][k]=prepared[i].states[k].cost+(off/2)**2;continue;
      }
      let low=Infinity,arg=0;
      for(let j=0;j<steps;j++){
        // The hinge direction in world, not the angle index, must be continuous.
        const turn=Math.acos(clamp(prepared[i-1].states[j].normal.dot(prepared[i].states[k].normal),-1,1))*deg;
        const excess=Math.max(0,turn-free);
        const c=best[i-1][j]+(turn/(1200*dt))**2*.5+(excess/2)**2*4;
        if(c<low){low=c;arg=j;}
      }
      const met=meet&&i>=meet.index?(Math.acos(clamp(meet.normal.dot(prepared[i].states[k].normal),-1,1))*deg/2)**2:0;
      best[i][k]=low+prepared[i].states[k].cost+met;from[i][k]=arg;
    }
  }
  let k=0;for(let j=1;j<steps;j++)if(best[n-1][j]<best[n-1][k])k=j;
  const path=new Array(n);
  for(let i=n-1;i>=0;i--){path[i]=k;k=from[i][k];}
  // The forearm's turn is followed frame to frame: a hand asked through a
  // full roll (a blade twirled in the fingers, a keyed half-turn in two
  // frames) cannot be met by a wrist, and clamping each frame alone would
  // throw the hand from one limit to the other in a frame. It turns toward
  // what is asked at no more than a forearm's own speed and stops at its
  // limit; whatever is held turns in the fingers for the rest.
  const turnLimit=ranges.forearmTurn.hard-margin,turnRate=1440;
  let turned=null,wristWas=null;
  const wristRate=1500;
  // Where the smooth path still leaves the shoulder past its range for a
  // few frames (the hand's wishes outweighed it over the stretch), the
  // elbow is nudged as far as clears it, eased in and out at 6° a frame.
  const nudge=prepared.map((p,i)=>{
    const beyond=state=>over(state.strain.turn,...state.strain.range.hard);
    const state=p.states[path[i]];
    if(beyond(state)<=0)return 0;
    for(let d=1;d<=60;d++)for(const sign of [1,-1])if(beyond(p.make(state.phi+sign*d*rad))<=0)return sign*d;
    return 0;
  });
  for(let pass=0;pass<8;pass++)for(let i=0;i<n;i++)for(const j of [i-1,i+1]){
    if(j<0||j>=n||!nudge[j])continue;
    const eased=Math.sign(nudge[j])*Math.max(0,Math.abs(nudge[j])-6);
    if(Math.abs(eased)>Math.abs(nudge[i]))nudge[i]=eased;
  }
  const chosen=prepared.map((p,i)=>{
    let state=p.states[path[i]];
    // The grid is 5° wide; a limit can fall between two of its points.
    if(state.cost>=6)for(let d=-4;d<=4;d++){
      const near=p.make(state.phi+d*rad);
      if(near.cost<state.cost-1e-9)state=near;
    }
    if(nudge[i])state=p.make(state.phi+nudge[i]*rad);
    return state;
  });
  // The path steps in 5° grid points and per-frame refinements; the elbow
  // itself moves smoothly. Each frame takes the mean hinge direction of the
  // few frames around it (±.035 s), unless that puts the shoulder further
  // past its range than the frame's own answer.
  const beyondHard=state=>over(state.strain.turn,...state.strain.range.hard);
  const smooth=chosen.map((state,i)=>{
    const p=prepared[i],mean=V();let t=0;
    for(let j=i;j>=0&&t<=.035;j--){mean.addScaledVector(chosen[j].normal,1-t/.05);t+=prepared[j].frame.dt??1/30;}
    t=prepared[i+1]?.frame.dt??1/30;
    for(let j=i+1;j<n&&t<=.035;j++){mean.addScaledVector(chosen[j].normal,1-t/.05);t+=prepared[j+1]?.frame.dt??1/30;}
    const dir=V().crossVectors(p.w,mean);
    if(dir.lengthSq()<1e-8)return state;
    const next=p.make(Math.atan2(dir.dot(p.e2),dir.dot(p.e1)));
    return beyondHard(next)>beyondHard(state)+1e-6?state:next;
  });
  return prepared.map((p,i)=>{
    const state=smooth[i];
    const u=state.mid.clone().sub(p.frame.root).normalize(),f=p.end.clone().sub(state.mid).normalize();
    const first=frameTo(limb.local[0].axis,limb.local[0].hinge,u,state.normal);
    let second=frameTo(limb.local[1].axis,limb.local[1].hinge,f,state.normal);
    let endRot=p.frame.endRot,final=state.strain;
    if(limb.kind==='arm'&&!p.frame.rigid){
      const hinge=second;
      const free=p.frame.free??0,asked=free>0?{...p.frame,endRot:p.frame.endRot.clone().slerp(hinge.clone().multiply(limb.end.rel),free)}:{...p.frame};
      const want=strain(limb,p.frame.base,p.frame.root,state.mid,p.end,asked.endRot).forearmTurn;
      if(Number.isFinite(want)){
        // The same hand turn a whole turn away, nearest to where the forearm is.
        let target=want;
        if(turned!==null)while(target-turned>180)target-=360;
        if(turned!==null)while(target-turned<-180)target+=360;
        target=clamp(target,-turnLimit,turnLimit);
        const step=turnRate*Math.max(1/120,p.frame.dt??1/60);
        turned=turned===null?target:turned+clamp(target-turned,-step,step);
        let change=turned-want;
        while(change>180)change-=360;while(change<-180)change+=360;
        if(Math.abs(change)>1e-6){
          // Which way round `f` lowers the reading is fixed by the rig; find it once.
          const trial=sign=>strain(limb,p.frame.base,p.frame.root,state.mid,p.end,Q().setFromAxisAngle(f,sign*change*rad).multiply(asked.endRot));
          const plus=trial(1),minus=trial(-1),near=value=>{let d=value-turned;while(d>180)d-=360;while(d<-180)d+=360;return Math.abs(d);};
          asked.endRot=Q().setFromAxisAngle(f,(near(plus.forearmTurn)<=near(minus.forearmTurn)?1:-1)*change*rad).multiply(asked.endRot);
        }
      }
      ({endRot,strain:final}=easeHand(limb,asked,state.mid,p.end,state.normal));
      // Stopped at a limit, a hand asked right round arrives at the far limit
      // a frame later. On its forearm it turns no faster than a wrist does.
      const rel=hinge.clone().invert().multiply(endRot),step=wristRate*Math.max(1/120,p.frame.dt??1/60)*rad;
      const turn=wristWas?wristWas.angleTo(rel):0;
      if(turn>step){
        ({endRot,strain:final}=easeHand(limb,{...asked,endRot:hinge.clone().multiply(wristWas.clone().slerp(rel,step/turn))},state.mid,p.end,state.normal));
        wristWas=hinge.clone().invert().multiply(endRot);
      }else wristWas=rel;
      // The forearm carries part of the hand's turn, as radius over ulna does.
      second=Q().setFromAxisAngle(f,clamp(final.forearmTurn,-100,100)*.4*rad).multiply(hinge);
    }
    return {mid:state.mid,end:p.end,endRot,normal:state.normal,rots:[first,second],strain:final,moved:p.moved,
      shift:Math.min(state.phi,2*Math.PI-state.phi)*deg};
  });
}
