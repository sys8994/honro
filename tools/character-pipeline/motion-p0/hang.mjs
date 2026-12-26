// A bell on a cord, baked. It is a child of Root, and its source clips gave
// it an attitude of their own: level behind the hand through a whole jump,
// tilted at rest, and rattling where its keys and the arm's fell on different
// frames. It hangs from one point in the fist, straight down, and swings
// behind the hand by as much as the hand's own movement drives it.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {loopClips,poser,sampleTimes,setTrack} from './compose.mjs';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion();
const down=V(0,-1,0);

// Where the prop is held in the hand, read from the clip it hangs in at
// rest; the turn that has it plumb; and its lip below its cord then.
export function hangFrom(rig,clip,{side,prop,point,lip}){
  const node=name=>rig.getObjectByName(name),pose=poser(rig,clip);
  pose.at(0);
  const at=name=>node(name).getWorldPosition(V()),hand=node('hand_'+side);
  const local=at(point).sub(at('hand_'+side)).applyQuaternion(hand.getWorldQuaternion(Q()).invert());
  const line=at(lip).sub(at(point)),upright=Q().setFromUnitVectors(line.clone().normalize(),down);
  const rest=upright.clone().multiply(node(prop).getWorldQuaternion(Q()));
  const carried=hand.getWorldQuaternion(Q()).invert().multiply(node(prop).getWorldQuaternion(Q()));
  pose.done();
  return {local,rest,carried,plumb:line.applyQuaternion(upright)};
}

// The cord is short, so the real period (.66 s) reads as a bell; the fist
// round the cord takes the swing out of it in two or three beats.
const pull=9.4,damping=.24,most=.6,step=1/240;
// The grip's path (one value a frame at 60 Hz) → how far the lip trails it,
// as a tangent, on one level axis.
function trail(path,loop,knock=0){
  const n=path.length-1,at=i=>loop?path[((i%n)+n)%n]:path[Math.max(0,Math.min(n,i))];
  const smooth=path.map((_,i)=>(at(i-2)+4*at(i-1)+6*at(i)+4*at(i+1)+at(i+2))/16);
  const value=i=>loop?smooth[((i%n)+n)%n]:smooth[Math.max(0,Math.min(n,i))];
  const force=smooth.map((_,i)=>(value(i-1)-2*value(i)+value(i+1))*3600);
  const out=new Array(n+1).fill(0);
  let x=0,speed=knock;
  // A loop is run in until its end meets its start.
  for(let lap=loop?-4:0;lap<=0;lap++)for(let i=0;i<=n;i++){
    if(!lap)out[i]=x;
    if(i<n)for(let k=0;k<4;k++){
      const push=force[i]+(force[i+1]-force[i])*k/4;
      speed+=(-pull*pull*x-2*damping*pull*speed-push/.114)*step;x+=speed*step;
    }
  }
  return out.map(value=>most*Math.tanh(value/most));
}

// The clips do not carry the body's own start and stop, so the leap leaves
// the bell behind and the landing throws it forward (speed of that swing).
const knocks={JumpStart:-1.6,LandSoft:2.2,LandHard:3};

// casts: {clip:{phase}}: the lip launches from its recorded place there, so
// the bell is still at that key and rings from it. A preparation comes to
// rest where the game holds it, and is played backwards on a cancel. The
// game also holds a cast's last frame, so the ring is over by then.
export function swing(rig,clips,hang,{casts={},preparations=[]}={}){
  const {side,prop,point,local,rest,carried}=hang,held=rig.getObjectByName(prop),hand=rig.getObjectByName('hand_'+side);
  const parent=held.parent,ease=THREE.MathUtils.smoothstep;
  for(const clip of clips){
    if(!clip.tracks.length)continue;
    const death=clip.name==='Death';
    const loop=loopClips.has(clip.name),mark=(casts[clip.name]?.phase??0)*clip.duration,pose=poser(rig,clip);
    // What leads up to a launch and what rings after it are two swings.
    const swings=(mark?[[0,mark],[mark,clip.duration]]:[[0,clip.duration]]).map(([from,to],part)=>{
      const frames=Math.round((to-from)*60),grip=[];
      for(let i=0;i<=frames;i++){
        pose.at(from+(to-from)*i/frames);
        grip.push(hand.localToWorld(local.clone()));
      }
      const [start,end]=mark?part?[.62,.98]:[.6,1]:preparations.includes(clip.name)?[.55,.8]:[2,3];
      const [x,z]=['x','z'].map(name=>trail(grip.map(p=>p[name]),loop,name==='z'?knocks[clip.name]:0).map((v,i)=>v*(1-ease(i/frames,start,end))));
      return {from,to,read(time){
        const f=Math.min(frames,Math.max(0,(time-from)/(to-from)*frames)),i=Math.min(frames-1,Math.floor(f)),mix=row=>row[i]+(row[i+1]-row[i])*(f-i);
        return V(mix(x),-1,mix(z)).normalize();
      }};
    });
    const times=sampleTimes(clip,1/60),positions=[],turns=[],last=Q();
    for(const time of times){
      pose.at(time);
      const cord=rig.getObjectByName(point).position.clone();
      const world=Q().setFromUnitVectors(down,(time<=mark?swings[0]:swings.at(-1)).read(time)).multiply(rest);
      // Falling, she closes her hand on it.
      if(death)world.slerp(hand.getWorldQuaternion(Q()).multiply(carried),ease(time/clip.duration,0,.25));
      const turn=parent.getWorldQuaternion(Q()).invert().multiply(world);
      if(positions.length&&last.dot(turn)<0)turn.set(-turn.x,-turn.y,-turn.z,-turn.w);
      last.copy(turn);
      turns.push(...turn.toArray());
      positions.push(...parent.worldToLocal(hand.localToWorld(local.clone())).sub(cord.applyQuaternion(turn)).toArray());
    }
    pose.done();
    setTrack(clip,prop,'position',times,positions);
    setTrack(clip,prop,'quaternion',times,turns);
  }
}
