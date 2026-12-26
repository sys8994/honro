// Every shipped hero clip through its score (if it has one), the
// anatomical re-solve, and the joins between clips played back to back.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {compose,poseAt,sampleTimes,setTrack} from './compose.mjs';
import {joinEnd,joinStart,tailFrom} from './continuity.mjs';
import {regrip,staffReference,bowReference} from './regrip.mjs';
import {fingers} from './fingers.mjs';
import {hangGourd} from './gourd.mjs';
import {support} from './support.mjs';
import {hangFrom,swing} from './hang.mjs';
import {adaptation} from './scores/adapt.mjs';
import {posture} from './posture.mjs';
import seolo from './scores/seolo.mjs';
import damheo from './scores/damheo.mjs';
import hwigyeom from './scores/hwigyeom.mjs';
import sodan from './scores/sodan.mjs';

export const scores={seolo,damheo,hwigyeom,sodan};
// preparation → cast clip (entered at its manifest cast phase).
export const seams={
  damheo:{Draw:'Cast',WaveDraw:'WaveCast',GourdDraw:'GourdThrow',PlantDraw:'Plant',StakeDraw:'StakeThrow'},
  sodan:{Draw:'BellRite',SpiritDraw:'Spirit',CurseDraw:'Curse',SummonDraw:'Summon',WardDraw:'Ward'}
};
// Where in the cast clip a preparation ends, when it is not the cast phase
// itself: a throw is held cocked, and the release is the arm coming forward.
export const cocks={damheo:{GourdThrow:.461,StakeThrow:.461}};
// A tool held one way in every clip (regrip.mjs).
export const regrips={
  seolo:{tool:'Bow',hand:'hand_l',axis:[0,0,1],as:{clip:'Hold',phase:0}}
};
// A prop on a cord, and how far its hand settles on the forearm (compose.mjs,
// hang.mjs). `lip`: the end that points at the ground.
export const hangs={sodan:{side:'l',prop:'Held',point:'BellGrip',lip:'BellLip',free:.6,drop:.1}};
// clip → [clip whose last pose it starts from, share of the clip that eases out of it].
export const leads={
  hwigyeom:{Recover:['Slash'],RecoverLeft:['BackSlash'],WaveRecover:['Wave'],RushRecover:['RushLand'],
    Slash:['Draw',.22],Guard:['Draw'],Wave:['WaveDraw'],Spin:['Draw',.1],Rush:['RushDraw',.1],Dive:['RushDraw',.1]}
};

// clip → [clip, phase, rate]: from `phase` on the game shows the other clip
// run backwards at `rate` (hwigyeom-motion.mjs recoveryPose: a recovery
// sheathes along the draw in reverse), so the clip meets that pose there
// and its own remainder is that clip.
export const tails={
  hwigyeom:Object.fromEntries(['Recover','RecoverLeft','WaveRecover','RushRecover'].map(name=>[name,['Draw',.5,1.5]]))
};
// The scabbard leaves the belt only while the blade passes its mouth: clip →
// [out, back] phases, from its place and to it. The draw and the recovery
// left it a hand's breadth out in the air for the whole charge.
const scabbardOut={Draw:[0,0,.74,.94],WaveDraw:[0,0,.74,.94],RushDraw:[0,0,.70,.90],
  Recover:[.2,.46,1,1],RecoverLeft:[.2,.46,1,1],WaveRecover:[.2,.46,1,1],RushRecover:[.2,.46,1,1],
  Slash:null,BackSlash:null,Spin:null,Wave:null,Rush:null,Dive:null,RushLand:null};
function beltScabbard(rig,clips){
  // At the belt it has its bind pose, which the strokes without a track show.
  const sheath=rig.getObjectByName('Sheath'),smooth=THREE.MathUtils.smoothstep;
  const rest={position:sheath.position.toArray(),quaternion:sheath.quaternion.toArray()};
  for(const [name,span] of Object.entries(scabbardOut)){
    const clip=clips.get(name),times=sampleTimes(clip,1/60);
    for(const property of ['position','quaternion']){
      const track=clip.tracks.find(t=>t.name==='Sheath.'+property),width=rest[property].length;
      if(!track)continue;
      if(!span){setTrack(clip,'Sheath',property,[0],rest[property]);continue;}
      const read=track.createInterpolant(),[from,out,back,to]=span;
      setTrack(clip,'Sheath',property,times,times.flatMap(time=>{
        const t=time/clip.duration,value=Array.from(read.evaluate(time));
        const w=(out>from?smooth(t,from,out):1)*(to>back?1-smooth(t,back,to):1);
        if(width===4)return new THREE.Quaternion(...rest[property]).slerp(new THREE.Quaternion(...value),w).toArray();
        return value.map((v,i)=>rest[property][i]+(v-rest[property][i])*w);
      }));
    }
  }
}
// A preparation rises into the cast's contact pose, so whatever the cast's
// score holds at contact is reached, eased in, by the end of the preparation.
function rising(score,phase,from=.3){
  if(!score)return {};
  const out={},at=keys=>{
    // Nearest key values around the phase, linearly joined per field.
    const fields={};
    for(const [,value] of keys)for(const name of Object.keys(value))fields[name]=true;
    const result={};
    for(const name of Object.keys(fields)){
      const rows=keys.filter(([,value])=>value[name]!==undefined);
      let a=rows[0],b=rows[rows.length-1];
      for(const row of rows){if(row[0]<=phase)a=row;if(row[0]>=phase){b=row;break;}}
      if(typeof a[1][name]==='string'){result[name]=a[1][name];continue;}
      const t=b[0]>a[0]?(phase-a[0])/(b[0]-a[0]):0,mix=(x,y)=>x+(y-x)*t;
      result[name]=Array.isArray(a[1][name])?a[1][name].map((x,i)=>mix(x,b[1][name][i])):mix(a[1][name],b[1][name]);
    }
    return result;
  };
  const ramp=(keys,zero)=>{const goal=at(keys);return [[0,zero(goal)],[from,zero(goal)],[1,goal]];};
  const none=goal=>Object.fromEntries(Object.entries(goal).map(([k,v])=>[k,Array.isArray(v)?v:typeof v==='string'?v:0]));
  const unweighted=goal=>({...goal,w:0});
  if(score.pelvis)out.pelvis=ramp(score.pelvis,none);
  if(score.spine)out.spine=ramp(score.spine,unweighted);
  if(score.head)out.head=ramp(score.head,unweighted);
  if(score.arms){
    out.arms={};
    for(const side of ['l','r'])if(score.arms[side])out.arms[side]=ramp(score.arms[side],
      goal=>({...goal,...(goal.w!==undefined?{w:0}:{}),...(goal.world!==undefined?{world:0}:{}),...(goal.free!==undefined?{free:0}:{})}));
  }
  if(score.carry)out.carry=score.carry;
  return out;
}

// casts: the manifest's cast table for this hero ({Clip:{phase,socket}});
// marks: its sword contact markers ({Clip:{phase}}).
export function produce(kind,model,only=null,casts={},marks={}){
  const reports={},clips=new Map(model.animations.map(clip=>[clip.name,clip])),done=new Set();
  const mine=scores[kind]??{},prep=seams[kind]??{},lead=leads[kind]??{};
  let bow;
  const staff=kind==='damheo'?staffReference(model.scene,clips):null;
  const idle=clips.get('Idle').clone();
  const hung=hangs[kind]&&{...hangs[kind],...hangFrom(model.scene,idle,hangs[kind])};
  // What a hero's own score leaves out of an adapted clip stays adapted.
  const score=(name,clip)=>{
    const adapted=adaptation(kind,clip,idle);
    return mine[name]?{...adapted,...mine[name]}:adapted;
  };
  const run=name=>{
    if(done.has(name))return;
    done.add(name);
    const clip=clips.get(name);
    if(!clip||!clip.tracks.length)return;
    const cast=prep[name],before=lead[name]?.[0],tail=tails[kind]?.[name];
    if(cast)run(cast);
    if(before)run(before);
    if(tail)run(tail[0]);
    // Reuse the actor's neutral stance for both halves of a standing cast.
    // Keep the art's finger and prop channels, including the paper reveal.
    if((mine[name]??mine[cast])?.standing){
      const body=/^(pelvis|spine_|clavicle_|upperarm_|lowerarm_|hand_|head|neck_|thigh_|calf_|foot_|Skirt|Held)/;
      clip.tracks=clip.tracks.filter(t=>!body.test(t.name)).concat(
        idle.tracks.filter(t=>body.test(t.name)).map(t=>t.clone().scale(clip.duration/idle.duration)));
    }
    const phase=cocks[kind]?.[cast]??casts[cast]?.phase;
    if(cast&&!Number.isFinite(phase))throw Error(`No cast phase for ${kind}/${cast}`);
    // A clip that follows another starts its limbs where that one left them.
    const prior=before&&reports[before],start=prior?{normals:Object.fromEntries(prior.map(r=>[r.limb,r.endNormal])),
      hands:Object.fromEntries(prior.filter(r=>r.kind==='arm').map(r=>[r.side,r.endRot]))}:null;
    const release=casts[name]&&mine[name]?.pinRelease!==false?{socket:casts[name].socket,phase:casts[name].phase}:null,options={staff,bow,release,hang:hung&&(/^(Rest|Sit|Death)/.test(name)?{...hung,drop:0}:hung),lead:start,marks:[marks[name]?.phase,cocks[kind]?.[name]]};
    const other=tail&&clips.get(tail[0]),turned=tail&&(1-tail[1])*tail[2]*other.duration;
    if(tail)options.meet={phase:tail[1],...poseAt(model.scene,other,turned)};
    // A preparation ends in the pose the cast is cut to: same elbow side and hand turn, not only the same wrist.
    if(cast&&clips.get(cast))options.meet={phase:1,...poseAt(model.scene,clips.get(cast),clips.get(cast).duration*phase)};
    reports[name]=compose(kind,model.scene,clip,score(name,clip)??(cast?rising(mine[cast],phase):{}),options);
    if(cast&&clips.get(cast))joinEnd(clip,clips.get(cast),clips.get(cast).duration*phase,.3,model.scene);
    if(before&&clips.get(before))joinStart(clip,clips.get(before),lead[name][1],model.scene);
    // A join blends joint turns; the limbs are solved once more on the joined keys.
    if(cast||before){
      const {grip,carry}=mine[name]??{};
      reports[name]=compose(kind,model.scene,clip,{...(grip&&{grip}),...(carry&&{carry})},{...options,hang:hung&&{...hung,free:0,drop:0}});
    }
    // Cut to from the middle of a swing, the re-solve still rolls the arm a few degrees:
    // the poses already agree, so the joints take the rest.
    if(cocks[kind]?.[cast]&&clips.get(cast))joinEnd(clip,clips.get(cast),clips.get(cast).duration*phase,.3);
    bow?.attach(clip);
    if(tail)tailFrom(clip,other,tail[1],tail[2]);
  };
  posture(kind,model.scene,clips,only);
  if(regrips[kind])regrip(model.scene,clips,regrips[kind]);
  if(kind==='hwigyeom')beltScabbard(model.scene,clips);
  if(kind==='seolo')bow=bowReference(model.scene,clips);
  for(const clip of model.animations)if(!only||only.includes(clip.name))run(clip.name);
  posture(kind,model.scene,clips,only,'head');
  if(!only){
    if(kind==='sodan'){
      // Keep the left panel ahead of the raised knee. Rotating both
      // panels opened the trailing side of the skirt in profile.
      const panel=model.scene.getObjectByName('SkirtLeft');
      const track=clips.get('AirLoop').tracks.find(t=>t.name==='SkirtLeft.quaternion');
      const q=panel.quaternion.clone();
      const lift=q.clone().setFromAxisAngle({x:1,y:0,z:0},-.09);
      // The upper thigh clears the fold only after the weighted panel
      // rises with the leg. Keep the belt and the other panel in place.
      const edge=panel.position.clone();
      edge.y+=.019;
      setTrack(clips.get('AirLoop'),panel.name,'position',[0],edge.toArray());
      track.values=track.values.slice();
      for(let i=0;i<track.values.length;i+=4)
        q.fromArray(track.values,i).slerp(panel.quaternion,-.13).multiply(lift).normalize().toArray(track.values,i);
    }
    if(hung)swing(model.scene,model.animations,hung,{casts,preparations:Object.keys(prep)});
    if(kind==='damheo')hangGourd(model,casts,cocks.damheo.GourdThrow);
    fingers(kind,model,bow?.hooked);
    support(kind,model);
  }
  return reports;
}
