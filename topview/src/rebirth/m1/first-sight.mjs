import {THREE} from '../../../characters/world-api.mjs';
import {departureLength,sampleDeparture} from '../../rest-layout.mjs';
import {PASS} from './pass.mjs';

// The end of the walk. A deer that should have run goes up the road ahead of
// him, in among the dogs at the wreck, and nothing there looks up. Then the
// bell stops, and one after another they all do. Only time, places and bearing
// are kept here; the scene draws them, and the field takes over exactly what
// stands when it is done.
const {lerp,smoothstep,smootherstep}=THREE.MathUtils;
const turned=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));

// Seconds after he comes to a stand. It holds at `near` until the deer is a few
// steps short of the dogs, and at `wait` until it stands among them.
export const sighting={near:.45,pull:1.25,wait:2.7,first:3.0,each:.38,last:4.2,rise:4.5,end:6.5};
// The deer: when it looks round at him, when it sets off, and how it goes.
const meets=[.12,1.5],sets=.8,stroll=1.35,gather=1.2,settle=.9,short=3.6;

export function createFirstSight({herd:found,deer,end,quiet=false}){
  const herd=found.map(row=>({...row,clip:'Idle',travel:0,aware:false}));
  const stag=herd.find(row=>row.id===deer.actor),bell=herd.find(row=>row.bell);
  const length=departureLength(deer.route),at=meters=>sampleDeparture(deer.route,Math.min(length,meters),()=>null);
  // The one with the harness lets go first, then whoever is nearest to it.
  const order=herd.filter(row=>row!==stag).sort((a,b)=>(a===bell?-1:b===bell?1:0)||
    Math.hypot(a.x-(bell?.x??0),a.y-(bell?.y??0))-Math.hypot(b.x-(bell?.x??0),b.y-(bell?.y??0)));
  const finish=quiet?sighting.rise+.4:sighting.end,stands=stag.yaw;
  let gone=0,speed=0,clock=0,seen=0,steps=0;
  const [wx,wy]=PASS.cart.xy,facing=Math.atan2(wx-end.x,wy-end.y);
  function walkOn(dt){
    const left=length-gone,goal=seen<sets?0:Math.min(stroll,Math.max(.12,Math.sqrt(2*settle*left)));
    speed=goal>speed?Math.min(goal,speed+gather*dt):goal;
    gone=Math.min(length,gone+speed*dt);
    if(length-gone<.01){gone=length;speed=0;}
    const p=at(gone),ahead=at(gone+.5);
    const way=gone<length-.05?Math.atan2(ahead.x-p.x,ahead.y-p.y):stands;
    stag.x=p.x;stag.y=p.y;stag.z=p.z;stag.travel=gone;stag.clip=speed>.05?'Walk':'Idle';
    stag.yaw=way+turned(stands,way)*(1-smoothstep(length-gone,0,1.1));
    const stride=Math.floor(gone/.43);
    now.hoof=stride>steps;steps=stride;
  }
  const now={herd,deer:stag,bell,hoof:false,time:0,pull:false,calm:false,rise:0,facing,done:false};
  walkOn(0);
  return {
    now,
    // `since`: seconds since the deer came in sight, below zero before; `stood`: he has come to a stand.
    step(dt,{since,stood}){
      seen=Math.max(seen,since);
      if(!now.done)walkOn(dt);
      const before=clock;
      if(stood||clock)clock=Math.min(finish,clock+dt);
      if(gone<length)clock=Math.min(clock,length-gone>short?sighting.near:sighting.wait);
      const t=now.time=clock,hit=when=>before<when&&t>=when;
      stag.aware=t>=sighting.last||since>=meets[0]&&since<meets[1];
      order.forEach((row,i)=>{row.aware=t>=sighting.first+i*sighting.each;});
      now.pull=hit(sighting.pull);now.calm=t>=sighting.pull;
      now.rise=quiet?Number(t>=sighting.rise):smootherstep(t,sighting.rise,sighting.end);
      now.done=t>=finish;
      return now;
    },
    // The deer goes on up the road between two pictures.
    pass(seconds){for(let t=0;t<seconds;t+=.05)walkOn(.05);now.hoof=false;},
    // Waved on: everything is where it would have come to.
    finish(){gone=length;clock=finish;seen=99;this.step(0,{since:99,stood:true});now.hoof=now.pull=false;},
  };
}

// Over his shoulder, the wreck and what is at it. Where the lens stands from
// his feet, the place on the brow it holds, how wide it sees. A narrow screen
// stands closer behind him.
const [cx,cy]=PASS.cart.xy;
const wide={eye:[2.68,2.21,1.55],at:[cx+3.5,cy-.5,6.0],fov:26},slim={eye:[1.95,3.55,2.05],at:[cx+3.9,cy-1,5.6],fov:46};
export function overShoulder(out,{x,y,z},aspect){
  const k=smoothstep(1.25-aspect,0,.6),mix=(a,b)=>lerp(a,b,k);
  const eye=wide.eye.map((v,i)=>mix(v,slim.eye[i])),at=wide.at.map((v,i)=>mix(v,slim.at[i]));
  out.eye.set(x+eye[0],z+eye[2],y+eye[1]);out.target.set(at[0],at[2],at[1]);
  // The width it needs is that of the wide screen; a squarer one sees more sky.
  const half=Math.tan(wide.fov*Math.PI/360)*Math.max(1,16/9/aspect),own=Math.tan(slim.fov*Math.PI/360)*Math.max(1,.53/aspect);
  out.fov=Math.atan(mix(half,own))*360/Math.PI;
  return out;
}
// The field opens as he stood: the road to the wreck runs up the screen.
export const openingView={yaw:.6,pitch:.628,ahead:2.3,zoom:.85};
// How high the first arrow is held before anybody has touched the aim, degrees.
export const openingElevation=30;
