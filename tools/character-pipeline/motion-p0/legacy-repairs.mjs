import {THREE} from '../../../topview/characters/world-api.mjs';
import {spinCoil} from '../../../topview/src/hwigyeom-motion.mjs';

// Corrections to shipped hero clips, applied once to the decoded tracks when
// a model loads. Each entry names a measured authoring defect. The joints a
// repair leaves alone keep their exact keys, so sockets, contacts and every
// other clip are untouched. Fold an entry into the character's Blender
// action at its next GLB bake, then delete it here.
//
// gaitPelvis: a walk cycle is two mirrored steps. Where one step's hip
//   height sits below its mirror by more than `tolerance`, that key takes
//   the mirrored height and both legs are solved back to their authored
//   ankles. (Hwigyeom and Sodan dipped 6–7 cm for three keys and returned
//   in one; Damheo 2 cm.)
// windup: Damheo's gourd throw. In play the charge runs GourdDraw and the
//   release enters GourdThrow at its cast phase, so the player sees the
//   end of GourdDraw followed by the second half of GourdThrow. GourdDraw
//   lifted the elbow above the hand, folded the gourd behind the shoulder
//   with the elbow in front, and the throw then began with the elbow
//   behind and the hand overhead: the arm turned over between the two.
//   GourdDraw now rises from its authored hip pose at key `from` straight
//   into the pose the throw starts from, so charge, hold and throw are one
//   movement. GourdThrow's own unused first half had the same fold and a
//   straight arm 70° behind the chest plane; it takes the same direct
//   rise between its authored hip and cocked keys. The release socket and
//   everything after it keep their keys. The gourd stays fixed in the hand.
//   Seolo's Cancel uses the same direct path: from .71 the right arm waved
//   overhead while the forearm rolled 160-170° per key, then whipped back
//   in the last frames. The hand now goes straight from beside the head to
//   the quiver mouth (.92) and stays there while the arrow is stowed; the
//   return to the side is the ordinary transition to Idle.
// seams: a caster holds the end of a preparation clip while charging and
//   the release cuts to the cast clip at its contact phase. The authored
//   preparations ended in other poses, so every release snapped the whole
//   body (Sodan's Curse forearm 1,300 m/s², Damheo's Plant hand 1,900 m/s²).
//   The last part of each preparation now converges on the contact pose:
//   each joint keeps its authored motion and is drawn, more strongly toward
//   the end, to where the cast clip has it at contact.
// retime: some sword clips turn a joint 110–130° across one 24 fps key
//   between keys that turn 20–50°, so the body and blade jump for one key
//   and Spin ends at full speed into a Recover that starts at rest
//   (Draw's blade whipped 120° in one display frame, 3,200 m/s²; Spin's
//   torso 116° in one key). Every pose stays as authored; only when each
//   is reached changes. Intervals whose turn exceeds their neighbourhood
//   are lengthened, the others shortened to keep the clip's duration.
// leadIn: a clip must start where the clip played before it ends.
//   Hwigyeom's strokes end with the sword hand turned 44° from where
//   Recover starts, and start 40–50° from where Draw ends, so the blade
//   tip jumped 65–98 cm on each cut. The first part of the following
//   clip (25%, or `span`, always before the contact marker) now starts
//   from the previous clip's final pose and eases into its own keys.
// carry: in RushDraw and WaveDraw the hand turns 171° in one key while
//   the sword turns back 158° inside it. Interpolated separately the two
//   turns do not cancel and the blade spun once in a frame. The blade now
//   follows the hand's authored keys in the hand's parent space; only the
//   hand's own interpolation decides the wrist.
// bridge: Spin's first quarter whipped the blade sideways, overhead and
//   back (one key turned the torso 116°) before the coil the stroke turns
//   out of. From the drawn pose it now moves straight into that coil
//   (`until`), every joint on one eased path. Charging S05 plays this
//   bridge (hwigyeomAimPose), so the release starts from the coil.
// derive: Damheo throws a stake (진목) as he throws the gourd; the shipped
//   Plant clips kneel to set it down. StakeDraw and StakeThrow are the
//   repaired gourd clips with the gourd left at the waist and the stake,
//   a child of the right hand, shown in the fist as Plant holds it at
//   `grip`. The stake leaves the hand at the cast phase. Plant itself
//   stays for the cutscene that kneels.

const derived={
  damheo:{
    StakeDraw:{from:'GourdDraw',rest:'Idle',grip:{clip:'Plant',phase:.3}},
    StakeThrow:{from:'GourdThrow',rest:'Idle',grip:{clip:'Plant',phase:.3},release:'GourdThrow'},
  },
};
const seams={
  damheo:{Draw:'Cast',WaveDraw:'WaveCast',GourdDraw:'GourdThrow',PlantDraw:'Plant'},
  sodan:{Draw:'BellRite',SpiritDraw:'Spirit',CurseDraw:'Curse',SummonDraw:'Summon',WardDraw:'Ward'}
};
// Share of a preparation, from its end, that converges on the contact pose.
const seamSpan=.55;
const repairs={
  seolo:{windup:{Cancel:[
    {side:'r',from:17,to:22,carry:['Arrow']},
    {side:'r',from:22,to:24,carry:['Arrow'],hold:true}
  ]}},
  damheo:{gaitPelvis:['Walk'],windup:{
    GourdThrow:{side:'r',from:4,to:12,carry:['Gourd']},
    GourdDraw:{side:'r',from:6,to:12,carry:['Gourd'],into:{clip:'GourdThrow',cast:'GourdThrow'}},
    // Kneeling to plant: the free right hand went up onto the head and
    // dropped to the ground only at release. It now reaches from the hip
    // straight to where Plant sets the talisman down.
    PlantDraw:[{side:'r',from:3,to:12,into:{clip:'Plant',cast:'Plant'}},
      // The staff arm kinked its elbow for one key (.33) while kneeling.
      {side:'l',from:2,to:6,carry:['Held']}]
  },seams:seams.damheo,
  // Plant keeps its cast marker; RestExit and Fall have no
  // phase-bound events.
  retime:{RestExit:{},Fall:{},Plant:{pins:[.54]}}},
  hwigyeom:{gaitPelvis:['Walk'],// Pins: Spin's contact marker; the draws hand the grip over at .23/.75
    // and the recoveries reuse the draw in reverse from .5.
    retime:{Spin:{pins:[spinCoil,.48]},Draw:{pins:[.23,.75]},
      Recover:{pins:[.5]},RecoverLeft:{pins:[.5]},WaveRecover:{pins:[.5]},RushRecover:{pins:[.5]}},
    leadIn:{Recover:{from:'Slash'},RecoverLeft:{from:'BackSlash'},WaveRecover:{from:'Wave'},RushRecover:{from:'RushLand'},
      // Strokes start from the drawn pose; each settles before its contact marker.
      Slash:{from:'Draw',span:.22},Guard:{from:'Draw'},Wave:{from:'WaveDraw'}},
    bridge:{Spin:{from:'Draw',until:spinCoil}},
    carry:{RushDraw:['hand_r','Sword'],WaveDraw:['hand_r','Sword']}},
  sodan:{gaitPelvis:['Walk'],seams:seams.sodan,windup:{
    Summon:[{side:'l',from:2,to:14,carry:['Held']},{side:'l',from:18,to:28,carry:['Held']}]
  }}
};
const pelvisTolerance=.012;

const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),d=new THREE.Vector3();
const q=new THREE.Quaternion(),r=new THREE.Quaternion(),parentWorld=new THREE.Quaternion();
const parentMatrix=new THREE.Matrix4();
const worldPosition=node=>node.getWorldPosition(new THREE.Vector3());
const worldRotation=node=>node.getWorldQuaternion(new THREE.Quaternion());

function track(clip,name,property){
  return clip.tracks.find(candidate=>candidate.name===`${name}.${property}`);
}

function keyOf(candidate,time){
  if(!candidate)return -1;
  for(let i=0;i<candidate.times.length;i++)if(Math.abs(candidate.times[i]-time)<1e-4)return i;
  return -1;
}

// Sample every track of a clip onto the source rig at one key time.
function poseAt(rig,clip,time,bindings){
  for(const item of clip.tracks){
    let binding=bindings.get(item.name);
    if(!binding){
      binding=new THREE.PropertyBinding(rig,item.name);
      binding.bind();
      bindings.set(item.name,binding);
    }
    const interpolant=item.createInterpolant();
    binding.setValue(interpolant.evaluate(time),0);
  }
  rig.updateWorldMatrix(true,true);
}

function setWorldRotation(node,world){
  node.parent.getWorldQuaternion(parentWorld);
  node.quaternion.copy(parentWorld.invert().multiply(world)).normalize();
  node.updateWorldMatrix(false,true);
}

function swing(node,from,to){
  q.setFromUnitVectors(from.normalize(),to.normalize());
  setWorldRotation(node,q.multiply(worldRotation(node)));
}

// Two-bone reach that keeps the authored bend plane.
function reach(upper,middle,end,target){
  const root=worldPosition(upper),joint=worldPosition(middle),tip=worldPosition(end);
  const first=root.distanceTo(joint),second=joint.distanceTo(tip);
  a.copy(target).sub(root);
  const distance=THREE.MathUtils.clamp(a.length(),Math.abs(first-second)+.001,first+second-.001);
  a.normalize();
  b.copy(joint).sub(root);
  b.addScaledVector(a,-b.dot(a));
  if(b.lengthSq()<1e-8)return;
  b.normalize();
  const along=(first*first-second*second+distance*distance)/(2*distance);
  const bend=Math.sqrt(Math.max(0,first*first-along*along));
  c.copy(a).multiplyScalar(along).addScaledVector(b,bend);
  swing(upper,d.copy(joint).sub(root),c);
  const moved=worldPosition(middle);
  c.copy(root).addScaledVector(a,distance).sub(moved);
  swing(middle,d.copy(worldPosition(end)).sub(moved),c);
}

function writeRotation(clip,node,time){
  const item=track(clip,node.name,'quaternion'),index=keyOf(item,time);
  if(index<0)return false;
  // Stay on the neighbouring key's side of the double cover.
  const near=index?index-1:index+1,values=item.values;
  const dot=values[near*4]*node.quaternion.x+values[near*4+1]*node.quaternion.y+
    values[near*4+2]*node.quaternion.z+values[near*4+3]*node.quaternion.w;
  const sign=dot<0?-1:1;
  values[index*4]=sign*node.quaternion.x;values[index*4+1]=sign*node.quaternion.y;
  values[index*4+2]=sign*node.quaternion.z;values[index*4+3]=sign*node.quaternion.w;
  return true;
}

function repairGaitPelvis(rig,clip,bindings){
  const pelvis=rig.getObjectByName('pelvis'),height=track(clip,'pelvis','position');
  const legs=['l','r'].map(side=>['thigh','calf','foot'].map(name=>rig.getObjectByName(`${name}_${side}`)));
  if(!pelvis||!height||legs.flat().some(node=>!node))return 0;
  const count=height.times.length-1,half=count/2;
  if(!Number.isInteger(half))return 0;
  const authored=Array.from({length:count+1},(_,i)=>height.values[i*3+2]);
  let repaired=0;
  for(let i=0;i<=count;i++){
    const mirror=authored[(i%count+half)%count];
    if(mirror-authored[i]<=pelvisTolerance)continue;
    const time=height.times[i];
    const usable=legs.flat().every(node=>keyOf(track(clip,node.name,'quaternion'),time)>=0);
    if(!usable)continue;
    poseAt(rig,clip,time,bindings);
    const ankles=legs.map(([,,foot])=>({at:worldPosition(foot),rotation:worldRotation(foot)}));
    // Rise as far as the supporting leg stays on its authored ankle.
    const support=ankles[0].at.y<ankles[1].at.y?0:1,[hip,shin,ankle]=legs[support];
    const length=worldPosition(hip).distanceTo(worldPosition(shin))+worldPosition(shin).distanceTo(worldPosition(ankle));
    let rise=1;
    for(let low=0,high=1,n=0;n<12;n++){
      rise=n?(low+high)/2:1;
      pelvis.position.z=authored[i]+(mirror-authored[i])*rise;
      pelvis.updateWorldMatrix(false,true);
      if(worldPosition(hip).distanceTo(ankles[support].at)<=length*.995){if(!n)break;low=rise;}else high=rise;
      rise=low;
    }
    pelvis.position.z=authored[i]+(mirror-authored[i])*rise;
    pelvis.updateWorldMatrix(false,true);
    if(rise<=0)continue;
    height.values[i*3+2]=pelvis.position.z;
    for(const [n,[thigh,calf,foot]] of legs.entries()){
      reach(thigh,calf,foot,ankles[n].at);
      setWorldRotation(foot,ankles[n].rotation);
      for(const node of [thigh,calf,foot])writeRotation(clip,node,time);
    }
    repaired++;
  }
  return repaired;
}

function repairWindup(rig,clip,{side,from,to,carry=[]},target,bindings){
  const chain=['clavicle','upperarm','lowerarm','hand'].map(name=>rig.getObjectByName(`${name}_${side}`)).filter(Boolean);
  const hand=chain.at(-1),props=carry.map(name=>rig.getObjectByName(name)).filter(Boolean);
  const times=track(clip,hand?.name,'quaternion')?.times;
  if(chain.length<3||!times||to>=times.length||to-from<2)return 0;
  const capture=()=>({joints:chain.map(node=>node.quaternion.clone()),grips:props.map(prop=>{
    const position=new THREE.Vector3(),rotation=new THREE.Quaternion();
    parentMatrix.copy(hand.matrixWorld).invert().multiply(prop.matrixWorld).decompose(position,rotation,d);
    return {position,rotation};
  })});
  poseAt(rig,clip,times[from],bindings);
  const start=capture();
  // Without a target the clip's own key `to` is the end pose and is kept.
  poseAt(rig,target?.clip??clip,target?.time??times[to],bindings);
  const end=capture(),last=target?to:to-1;
  const local=new THREE.Matrix4(),one=new THREE.Vector3(1,1,1);
  for(let index=from+1;index<=last;index++){
    const time=times[index],linear=(time-times[from])/(times[to]-times[from]);
    // Leave the hip at the authored speed and settle into the cocked pose.
    const along=1-(1-linear)**2;
    poseAt(rig,clip,time,bindings);
    for(const [n,node] of chain.entries()){
      node.quaternion.slerpQuaternions(start.joints[n],end.joints[n],along);
      // A joint keyed once holds still in both poses.
      if((track(clip,node.name,'quaternion')?.times.length??0)>1&&!writeRotation(clip,node,time))return 0;
    }
    rig.updateWorldMatrix(true,true);
    for(const [n,prop] of props.entries()){
      a.lerpVectors(start.grips[n].position,end.grips[n].position,along);
      q.slerpQuaternions(start.grips[n].rotation,end.grips[n].rotation,along);
      local.compose(a,q,one).premultiply(hand.matrixWorld).premultiply(parentMatrix.copy(prop.parent.matrixWorld).invert());
      local.decompose(prop.position,prop.quaternion,d);
      const position=track(clip,prop.name,'position'),key=keyOf(position,time);
      if(key>=0)prop.position.toArray(position.values,key*3);
      writeRotation(clip,prop,time);
    }
  }
  return last-from;
}

// A few retargeted keys fold the fingers back over the forearm, or put
// opposing half-turns on adjacent bones. Use the neighbouring good local
// rotations over those intervals. Solve the arm to the original palm point,
// leaving the held object's world path and the release marker intact.
// Entries are [side, palm anchor, first key, last key, optional hold end].
const wrists={
  seolo:{
    Cancel:[['l','SeoloGripContact',12,19]],Recover:[['l','SeoloGripContact',1,8]],
    Death:[['r',null,22,28],['r',null,4,10]]
  },
  sodan:{
    Curse:[['r','PaperCast',5,25],['l','BellGrip']],
    Spirit:[['l','BellGrip']],Ward:[['l','BellGrip']],BellRite:[['l','BellGrip']],
    Death:[['l','BellGrip',17,31,true]]
  },
  hwigyeom:{
    RushDraw:[['r','SwordPalm',15,20]],WaveDraw:[['r','SwordPalm',15,20]],
    Guard:[['r','SwordPalm']],Dive:[['r','SwordPalm']],Spin:[['r','SwordPalm']],
    Slash:[['r','SwordPalm']],Rush:[['r','SwordPalm']],RushLand:[['r','SwordPalm']],
    Death:[['l',null,16,23],['r',null]]
  }
};

// The stop bank was exported with different offsets for the belt prop on
// each stride phase. The pelvis already carries the turn. Meet the actual
// carry and rest sockets at either end and bake the same change into the
// child of the palm for consumers without the game's live stow constraint.
function repairStow(rig,clips,bindings){
  const sword=rig.getObjectByName('Sword'),stow=rig.getObjectByName('SwordStow');
  if(!sword||!stow)return;
  const carried=name=>new THREE.Quaternion().fromArray(track(clips.get(name),'Sheath','quaternion').values);
  const idle=carried('Idle');
  for(const [name,clip] of clips){
    if(!/^(Start|(?:Run)?Stop\d*|Turn\w*)$/.test(name))continue;
    const rest=name.startsWith('Turn')?idle:carried(name.startsWith('Run')?'Run':'Walk');
    const sheath=track(clip,'Sheath','quaternion');
    const rotation=track(clip,'Sword','quaternion'),position=track(clip,'Sword','position');
    for(const [i,time] of sheath.times.entries()){
      const t=THREE.MathUtils.smoothstep(time/clip.duration,0,1);
      q.copy(rest).slerp(idle,name==='Start'?1-t:t).toArray(sheath.values,4*i);
    }
    for(const [i,time] of rotation.times.entries()){
      poseAt(rig,clip,time,bindings);
      parentMatrix.copy(sword.parent.matrixWorld).invert().multiply(stow.matrixWorld).decompose(a,q,b);
      q.normalize().toArray(rotation.values,4*i);
      a.toArray(position.values,3*i);
    }
  }
}

// Seolo's lower panels already follow the thigh. On a high step the second
// influence used to lift the edge above the kneecap too. Give that helper
// a little slack in world down and forward, converted to thigh space.
function repairHem(rig,clips,bindings){
  for(const side of ['l','r']){
    const hem=rig.getObjectByName('follow_hem_'+side),knee=rig.getObjectByName('calf_'+side);
    if(!hem||!knee)continue;
    const bind=hem.position.clone();
    for(const [name,clip] of clips){
      if(!/^(Walk|Run|Start|(?:Run)?Stop\d*|Stagger)$/.test(name))continue;
      const times=track(clip,hem.parent.name,'quaternion').times,values=[];
      for(const time of times){
        poseAt(rig,clip,time,bindings);
        const reach=Math.max(0,worldPosition(knee).z-worldPosition(hem.parent).z-.025);
        a.set(0,-.62*reach,.24*reach).applyQuaternion(worldRotation(hem.parent).invert()).add(bind);
        values.push(a.x,a.y,a.z);
      }
      clip.tracks.push(new THREE.VectorKeyframeTrack(hem.name+'.position',times,values));
    }
  }
}

function repairWrist(rig,clip,[side,anchor,from,to,hold],bindings,marker){
  const [upper,fore,hand,finger]=['upperarm','lowerarm','hand','middle_01'].map(name=>rig.getObjectByName(name+'_'+side));
  // Evaluate the original motion on the display grid too, so independent
  // interpolation of the wrist and a child cannot kick the tip off course.
  if(anchor==='SwordPalm'&&from===undefined){
    const count=Math.round(clip.duration*60);
    const times=Array.from({length:count+1},(_,i)=>i*clip.duration/count);
    if(marker&&!times.some(t=>Math.abs(t-marker.phase*clip.duration)<1e-5))times.push(marker.phase*clip.duration);
    times.sort((a,b)=>a-b);
    for(const node of [upper,fore,hand]){
      const item=track(clip,node.name,'quaternion'),sample=item.createInterpolant();
      item.values=Float32Array.from(times.flatMap(t=>Array.from(sample.evaluate(t))));
      item.times=Float32Array.from(times);
    }
  }
  const times=track(clip,hand?.name,'quaternion')?.times;
  if(!finger||!times||times.length<2||to>=times.length)return;
  const grip=anchor&&rig.getObjectByName(anchor);
  const sword=side==='r'&&hand.getObjectByName('Sword');
  const angles=sword&&track(clip,'Sword','quaternion');
  const corrected=angles&&new Float32Array(times.length*4);
  const endpoints=from!==undefined&&[fore,hand].map(node=>{
    const sampler=track(clip,node.name,'quaternion').createInterpolant();
    return [from,to].map(i=>new THREE.Quaternion().fromArray(sampler.evaluate(times[i])).normalize());
  });
  // The bell lives under Root. Use a virtual point fixed in the hand so
  // the elbow solve doesn't move the bell or any of its effect sockets.
  const virtual=anchor==='BellGrip'?new THREE.Object3D():null;
  if(virtual)hand.add(virtual);
  try{
    for(const [i,time] of times.entries()){
      poseAt(rig,clip,time,bindings);
      if(angles)sword.quaternion.toArray(corrected,i*4);
      if(from!==undefined&&(i<=from||i>to))continue;
      const target=grip&&worldPosition(grip),rotation=sword&&worldRotation(sword);
      const stowed=sword&&!grip&&worldPosition(sword);
      if(virtual)virtual.position.copy(hand.worldToLocal(target.clone()));
      if(from!==undefined){
        const t=(time-times[from])/(times[to]-times[from]);
        for(const [j,node] of [fore,hand].entries()){
          const [start,end]=endpoints[j];
          node.quaternion.slerpQuaternions(start,end,hold&&j===1?0:t);
        }
      }else{
        // Keep wrist roll. Only shorten the flexion arc where a closed
        // grip would fold through the cuff.
        const axis=hand.position.clone().normalize(),palm=finger.position.clone().normalize().applyQuaternion(hand.quaternion);
        const bend=axis.angleTo(palm),limit=THREE.MathUtils.degToRad(sword?65:56);
        if(bend<=limit)continue;
        q.setFromUnitVectors(palm,axis);
        hand.quaternion.premultiply(r.identity().slerp(q,1-limit/bend));
      }
      upper.updateWorldMatrix(true,true);
      if(grip)reach(upper,fore,virtual??grip,target);
      for(const node of [upper,fore,hand])writeRotation(clip,node,time);
      if(angles){
        if(stowed){
          const location=track(clip,'Sword','position');
          hand.worldToLocal(stowed).toArray(location.values,i*3);
        }
        setWorldRotation(sword,rotation);
        sword.quaternion.toArray(corrected,i*4);
      }
    }
  }finally{virtual?.removeFromParent();}
  if(angles){angles.times=times.slice();angles.values=corrected;}
}

function repairSeam(prepare,cast,phase){
  const at=cast.duration*phase,start=prepare.duration*(1-seamSpan);
  let changed=0;
  for(const item of prepare.tracks){
    const target=cast.tracks.find(other=>other.name===item.name);
    if(!target||item.ValueTypeName!==target.ValueTypeName||/scale$/.test(item.name))continue;
    const goal=target.createInterpolant().evaluate(at).slice(),width=goal.length,rotation=/quaternion$/.test(item.name);
    for(let k=0;k<item.times.length;k++){
      if(item.times[k]<start)continue;
      const linear=(item.times[k]-start)/(prepare.duration-start),weight=THREE.MathUtils.smoothstep(linear,0,1);
      if(rotation){
        q.fromArray(item.values,k*4).slerp(r.fromArray(goal,0),weight).normalize().toArray(item.values,k*4);
      }else for(let c=0;c<width;c++)item.values[k*width+c]+=(goal[c]-item.values[k*width+c])*weight;
      changed++;
    }
  }
  // Keep each quaternion track on one side of the double cover.
  for(const item of prepare.tracks)if(/quaternion$/.test(item.name))
    for(let k=1;k<item.times.length;k++){
      const v=item.values,o=k*4,p=o-4;
      if(v[o]*v[p]+v[o+1]*v[p+1]+v[o+2]*v[p+2]+v[o+3]*v[p+3]<0)for(let c=0;c<4;c++)v[o+c]=-v[o+c];
    }
  return changed;
}

const retimeJoints=/^(?:pelvis|spine_0[1-3]|neck_01|head|clavicle_[lr]|upperarm_[lr]|lowerarm_[lr]|hand_[lr]|Sword|Held)\.quaternion$/;
const retimeRate=60,retimeReach=2,retimeStretch=[.55,2.6];

function retime(clip,{pins=[]}={}){
  const keyed=clip.tracks.filter(item=>retimeJoints.test(item.name)&&item.times.length>2);
  if(!keyed.length)return 0;
  const grid=keyed.reduce((most,item)=>item.times.length>most.length?item.times:most,keyed[0].times);
  const samplers=keyed.map(item=>item.createInterpolant());
  const poses=Array.from(grid,time=>samplers.map(sampler=>q.fromArray(sampler.evaluate(time)).normalize().clone()));
  // The largest joint turn in each key interval.
  const turns=grid.slice(1).map((_,i)=>Math.max(...poses[i].map((from,j)=>from.angleTo(poses[i+1][j]))));
  const lengths=turns.map((turn,i)=>{
    const near=turns.slice(Math.max(0,i-retimeReach),i+retimeReach+1);
    const typical=near.reduce((sum,value)=>sum+value,0)/near.length;
    const span=grid[i+1]-grid[i];
    return span*THREE.MathUtils.clamp(typical>1e-4?turn/typical:1,...retimeStretch);
  });
  // Pinned phases (contact markers, grip hand-overs) keep their time: each
  // stretch between pins keeps its own duration.
  const stops=[...new Set([0,...pins.map(phase=>grid.reduce((best,time,i)=>
    Math.abs(time-phase*clip.duration)<Math.abs(grid[best]-phase*clip.duration)?i:best,0)),grid.length-1])].sort((x,y)=>x-y);
  const warped=[grid[0]];
  for(let s=1;s<stops.length;s++){
    const from=stops[s-1],to=stops[s],part=lengths.slice(from,to);
    const scale=(grid[to]-grid[from])/Math.max(1e-9,part.reduce((sum,value)=>sum+value,0));
    for(const length of part)warped.push(warped.at(-1)+length*scale);
  }
  // Inverse warp: clip time at an output time.
  const source=time=>{
    let i=0;
    while(i<warped.length-2&&warped[i+1]<time)i++;
    const t=(time-warped[i])/Math.max(1e-6,warped[i+1]-warped[i]);
    return grid[i]+(grid[i+1]-grid[i])*THREE.MathUtils.clamp(t,0,1);
  };
  const count=Math.max(2,Math.round(clip.duration*retimeRate)+1);
  const times=Float32Array.from({length:count},(_,k)=>clip.duration*k/(count-1));
  for(const index of stops.slice(1,-1))times[Math.round(grid[index]/clip.duration*(count-1))]=grid[index];
  let changed=0;
  for(const item of clip.tracks){
    if(item.times.length<2)continue;
    const sampler=item.createInterpolant(),width=item.getValueSize(),values=new Float32Array(count*width);
    for(let k=0;k<count;k++)values.set(sampler.evaluate(source(times[k])),k*width);
    item.times=times.slice();item.values=values;
    changed++;
  }
  for(const item of clip.tracks)if(/quaternion$/.test(item.name))
    for(let k=1;k<item.times.length;k++){
      const v=item.values,o=k*4,p=o-4;
      if(v[o]*v[p]+v[o+1]*v[p+1]+v[o+2]*v[p+2]+v[o+3]*v[p+3]<0)for(let c=0;c<4;c++)v[o+c]=-v[o+c];
    }
  return changed;
}

const leadSpan=.25;
function leadIn(clip,from,span=leadSpan){
  let changed=0;
  for(const item of clip.tracks){
    const source=from.tracks.find(other=>other.name===item.name);
    if(!source||/scale$/.test(item.name)||item.times.length===1)continue;
    const end=source.createInterpolant().evaluate(from.duration).slice(),start=item.createInterpolant().evaluate(0).slice();
    const rotation=/quaternion$/.test(item.name),width=start.length,until=clip.duration*span;
    const delta=rotation&&new THREE.Quaternion().fromArray(end).normalize().multiply(new THREE.Quaternion().fromArray(start).normalize().invert());
    if(rotation?2*Math.acos(Math.min(1,Math.abs(delta.w)))<1e-3:start.every((v,c)=>Math.abs(v-end[c])<1e-4))continue;
    for(let k=0;k<item.times.length&&item.times[k]<until;k++){
      const weight=1-THREE.MathUtils.smoothstep(item.times[k]/until,0,1);
      if(rotation)q.identity().slerp(delta,weight).multiply(r.fromArray(item.values,k*4)).normalize().toArray(item.values,k*4);
      else for(let c=0;c<width;c++)item.values[k*width+c]+=(end[c]-start[c])*weight;
    }
    changed++;
  }
  return changed;
}

function carry(clip,[parent,child]){
  const outer=track(clip,parent,'quaternion'),inner=track(clip,child,'quaternion');
  if(!outer||!inner||outer.times.length<2)return 0;
  const hold=inner.createInterpolant(),grid=outer.times;
  const joined=Array.from(grid,(time,k)=>new THREE.Quaternion().fromArray(outer.values,k*4).multiply(q.fromArray(hold.evaluate(time))).normalize());
  for(let k=1;k<joined.length;k++)if(joined[k].dot(joined[k-1])<0)joined[k].set(-joined[k].x,-joined[k].y,-joined[k].z,-joined[k].w);
  const count=Math.max(2,Math.round(clip.duration*retimeRate)+1);
  const times=Float32Array.from({length:count},(_,k)=>clip.duration*k/(count-1));
  const hand=outer.createInterpolant(),handValues=new Float32Array(count*4),swordValues=new Float32Array(count*4);
  const world=new THREE.Quaternion();
  for(let k=0;k<count;k++){
    const time=times[k];
    let i=0;while(i<grid.length-2&&grid[i+1]<=time)i++;
    const t=THREE.MathUtils.clamp((time-grid[i])/Math.max(1e-6,grid[i+1]-grid[i]),0,1);
    world.slerpQuaternions(joined[i],joined[i+1],t);
    r.fromArray(hand.evaluate(time)).normalize();
    r.toArray(handValues,k*4);
    r.invert().multiply(world).normalize().toArray(swordValues,k*4);
  }
  outer.times=times.slice();outer.values=handValues;
  inner.times=times.slice();inner.values=swordValues;
  for(const item of [outer,inner])for(let k=1;k<count;k++){
    const v=item.values,o=k*4,p=o-4;
    if(v[o]*v[p]+v[o+1]*v[p+1]+v[o+2]*v[p+2]+v[o+3]*v[p+3]<0)for(let c=0;c<4;c++)v[o+c]=-v[o+c];
  }
  return count;
}

function bridge(clip,from,until){
  const end=clip.duration*until;let changed=0;
  for(const item of clip.tracks){
    const source=from.tracks.find(other=>other.name===item.name);
    if(!source||/scale$/.test(item.name)||item.times.length===1)continue;
    const start=source.createInterpolant().evaluate(from.duration).slice(),goal=item.createInterpolant().evaluate(end).slice();
    const rotation=/quaternion$/.test(item.name),width=start.length;
    if(rotation&&start[0]*goal[0]+start[1]*goal[1]+start[2]*goal[2]+start[3]*goal[3]<0)for(let c=0;c<4;c++)start[c]=-start[c];
    for(let k=0;k<item.times.length&&item.times[k]<end;k++){
      const weight=THREE.MathUtils.smoothstep(item.times[k]/end,0,1);
      if(rotation)q.fromArray(start).slerp(r.fromArray(goal),weight).normalize().toArray(item.values,k*4);
      else for(let c=0;c<width;c++)item.values[k*width+c]=start[c]+(goal[c]-start[c])*weight;
    }
    changed++;
  }
  for(const item of clip.tracks)if(/quaternion$/.test(item.name))
    for(let k=1;k<item.times.length;k++){
      const v=item.values,o=k*4,p=o-4;
      if(v[o]*v[p]+v[o+1]*v[p+1]+v[o+2]*v[p+2]+v[o+3]*v[p+3]<0)for(let c=0;c<4;c++)v[o+c]=-v[o+c];
    }
  return changed;
}

// Lengths of the clips derived at load, for a manifest clip table that lists
// only what the GLB ships.
export function derivedClipLengths(kind,lengths){
  return Object.fromEntries(Object.entries(derived[kind]??{}).filter(([,spec])=>lengths?.[spec.from]!==undefined)
    .map(([name,spec])=>[name,lengths[spec.from]]));
}

function constant(source,name,time){
  const size=source.getValueSize(),value=Array.from(source.createInterpolant().evaluate(time)).slice(0,size);
  return new source.constructor(name,[0],value);
}

function derive(clips,name,{from,rest,grip,release},casts){
  const source=clips.get(from),idle=clips.get(rest),held=clips.get(grip.clip);
  if(!source||!idle||!held||clips.has(name))return null;
  const tracks=[];
  for(const item of source.tracks){
    const [node,property]=item.name.split('.');
    if(/^Gourd/.test(node)){
      const still=track(idle,node,property);
      tracks.push(still?constant(still,item.name,0):item.clone());
    }else if(/^Totem/.test(node)){
      const shown=track(held,node,property);
      if(property==='scale'&&node==='Totem'){
        const out=release?source.duration*(casts?.[release]?.phase??.5):null;
        tracks.push(new THREE.VectorKeyframeTrack(item.name,out===null?[0]:[0,out,out+1e-3,source.duration],
          out===null?[1,1,1]:[1,1,1,1,1,1,.001,.001,.001,.001,.001,.001]));
      }else tracks.push(shown?constant(shown,item.name,held.duration*grip.phase):item.clone());
    }else tracks.push(item.clone());
  }
  return new THREE.AnimationClip(name,source.duration,tracks);
}

// Returns a receipt of what changed. Calling it again on the same model is a no-op.
export function repairActorClips(kind,model,casts){
  const plan=repairs[kind];
  if(!plan||model.clipRepairs)return model.clipRepairs??null;
  const rig=model.scene,nodes=[];
  rig.traverse(node=>nodes.push([node,node.position.clone(),node.quaternion.clone(),node.scale.clone()]));
  const clips=new Map(model.animations.map(clip=>[clip.name,clip])),bindings=new Map();
  const receipt={pelvis:{},windup:{}};
  try{
    if(kind==='seolo')repairHem(rig,clips,bindings);
    if(kind==='hwigyeom')repairStow(rig,clips,bindings);
    for(const name of plan.gaitPelvis??[]){
      const clip=clips.get(name);
      if(clip)receipt.pelvis[name]=repairGaitPelvis(rig,clip,bindings);
    }
    for(const [name,windup] of Object.entries(plan.windup??{}).flatMap(([name,value])=>
      [value].flat().map((item,i)=>[i?`${name}#${i}`:name,{...item,clip:name}]))){
      const clip=clips.get(windup.clip);
      const into=windup.into&&clips.get(windup.into.clip),cast=casts?.[windup.into?.cast];
      if(windup.into&&!(into&&cast))continue;
      const target=into?{clip:into,time:into.duration*cast.phase}:
        windup.hold?{clip,time:track(clip,`hand_${windup.side}`,'quaternion').times[windup.from]}:null;
      if(clip)receipt.windup[name]=repairWindup(rig,clip,windup,target,bindings);
    }
    // Correct hands before the caster seam and hand/prop interpolation.
    // Strikes use the final retimed pose to preserve the exact hit marker.
    const fixWrists=afterRetime=>{
      for(const [name,rows] of Object.entries(wrists[kind]??{})){
        const clip=clips.get(name);
        if(!clip||afterRetime!==(kind==='hwigyeom'&&!plan.carry?.[name]))continue;
        for(const row of rows)repairWrist(rig,clip,row,bindings,casts?.[name]);
        (receipt.wrists??=[]).push(name);
      }
    };
    fixWrists(false);
    if(kind==='sodan'&&clips.has('Curse')){
      const clip=clips.get('Curse');
      for(const name of ['upperarm_r','lowerarm_r','hand_r']){
        const item=track(clip,name,'quaternion'),src=item.values.slice();
        // The cast is at .51. Keep both enclosing keys, filter the isolated
        // elbow reversals outside the release.
        for(let i=2;i<item.times.length-2;i++){
          if(i>=13&&i<=16)continue;
          q.fromArray(src,4*i);
          let total=4;
          for(const j of [-1,1,-2,2]){
            const w=Math.abs(j)===1?3:1;
            total+=w;
            q.slerp(r.fromArray(src,4*(i+j)),w/total);
          }
          q.normalize().toArray(item.values,i*4);
        }
      }
    }
    for(const [name,into] of Object.entries(plan.seams??{})){
      const prepare=clips.get(name),cast=clips.get(into),phase=casts?.[into]?.phase;
      if(prepare&&cast&&Number.isFinite(phase))(receipt.seams??={})[name]=repairSeam(prepare,cast,phase);
    }
    for(const [name,{from:stroke,span}] of Object.entries(plan.leadIn??{})){
      const clip=clips.get(name),from=clips.get(stroke);
      if(clip&&from)(receipt.leadIn??={})[name]=leadIn(clip,from,span);
    }
    for(const [name,pair] of Object.entries(plan.carry??{})){
      const clip=clips.get(name);
      if(clip)(receipt.carry??={})[name]=carry(clip,pair);
    }
    for(const [name,{from:previous,until}] of Object.entries(plan.bridge??{})){
      const clip=clips.get(name),from=clips.get(previous);
      if(clip&&from)(receipt.bridge??={})[name]=bridge(clip,from,until);
    }
    for(const [name,options] of Object.entries(plan.retime??{})){
      const clip=clips.get(name);
      if(clip)(receipt.retime??={})[name]=retime(clip,options);
    }
    fixWrists(true);
    for(const [name,spec] of Object.entries(derived[kind]??{})){
      const clip=derive(clips,name,spec,casts);
      if(!clip)continue;
      model.animations.push(clip);clips.set(name,clip);model.clips?.set(name,clip);
      (receipt.derived??=[]).push(name);
    }
  }finally{
    for(const [node,position,quaternion,scale] of nodes){
      node.position.copy(position);node.quaternion.copy(quaternion);node.scale.copy(scale);
    }
    rig.updateWorldMatrix(true,true);
  }
  return model.clipRepairs=receipt;
}
