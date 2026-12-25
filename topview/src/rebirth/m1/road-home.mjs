// The pass once more, from the first camp beyond it. The man 설오 found under
// the rock goes home down his own road with the harness bell at his waist. He
// lights the lamps that are dark and walks by those lit for him; when the
// first of them burns and he is going on, 설오 turns to the fire.
// createRoadHome keeps only the time of it. createHomeward shows and sounds it.
import {THREE} from '../../../characters/world-api.mjs';
import {createFarLights} from '../far-lights.mjs';
import {createLamplighter} from './lamplighter.mjs';
import {createPackBell} from './pack-bell.mjs';
import {lampsLeft} from './pass-rules.mjs';
import {homecoming} from '../../rest-idle.mjs';

const {lerp,smoothstep:ease}=THREE.MathUtils;
// Where each lamp stands beyond the edge of this map, from the crest down, and
// the inn at the foot of it all, in metres of the map.
export const road=[['lamp-crest',52,158],['lamp-shelter',61.5,155],['lamp-falls',70.5,153],
  ['lamp-yard',65.5,160.5],['lamp-bridge',56,163],['lamp-foot',66.5,210]].map(([id,x,y])=>({id,x,y}));
const inn=[112,309];
const stops=[0];
for(let i=1;i<road.length;i++)stops.push(stops[i-1]+Math.hypot(road[i].x-road[i-1].x,road[i].y-road[i-1].y));
export const overTheBrow=stops.at(-1)+7;
const place=s=>{
  let i=1;while(i<road.length-1&&stops[i]<s)i++;
  const a=road[i-1],b=road[i],k=(s-stops[i-1])/(stops[i]-stops[i-1]);
  return {x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k)};
};

// What 설오 does with that minute, in seconds from the first picture.
export const minute={turn:7.2,line:13.1};

// `lit`: the lamps that burned when 설오 left the pass, or null when that is not
// known any more. `gone`: he is home, and the road stays as he left it.
export function createRoadHome({lit=null,gone=false}={}){
  const burning=road.map(({id})=>gone||!lit||lit.includes(id)),caught=burning.map(()=>-Infinity);
  const now={time:0,level:burning.map(Number),man:null,cues:[]};
  const man=createLamplighter({stops,s:gone?overTheBrow:-1.6,burning:i=>burning[i],
    kindle(i){burning[i]=true;caught[i]=now.time;},cue:sound=>now.cues.push(sound)});
  return {now,step(dt){
    now.cues.length=0;now.time+=dt;
    if(man.s<overTheBrow)man.step(dt);
    now.man=man.s<overTheBrow?{...place(man.s),s:man.s}:null;
    burning.forEach((on,i)=>{const age=now.time-caught[i];now.level[i]=on?ease(age,0,.6)*(1+.8*Math.exp(-(((age-.75)/.45)**2))):0;});
    return now;
  }};
}

// Is this the evening 설오 arrives, with the line that opens the chapter unsaid?
export const firstEvening=(app,stage)=>stage===2&&!app.profile.seen['rest-interlude-v1-2']&&
  !globalThis.HonroRestJourney.canSuspend(app.profile)&&!matchMedia('(prefers-reduced-motion: reduce)').matches;

// The song of the pass ends on the way here, and the next one waits for 설오.
export function holdScore(app){
  let level=1,goal=1,pace=1,last=0,raf=0;
  const set=next=>{level=next;app.audio?.music?.sceneVolume(level);};
  const go=now=>{
    const by=Math.max(0,now-last)/1000*pace;last=now;
    set(goal<level?Math.max(goal,level-by):Math.min(goal,level+by));
    raf=level===goal?0:requestAnimationFrame(go);
  };
  return {
    to(next,seconds){
      if(goal===next)return;
      goal=next;pace=1/seconds;last=performance.now();
      if(!raf)raf=requestAnimationFrame(go);
    },
    dispose(){cancelAnimationFrame(raf);if(level!==1)set(1);},
  };
}

// The camp's own part of it. `score` comes with the evening of the arrival: until
// 설오 has sat down, the line that opens the chapter waits.
export function createHomeward({app,mapView,arrival,score}){
  const first=!!score;
  const {rebirth}=mapView,{ground}=rebirth,tale=createRoadHome({lit:lampsLeft(),gone:!first}),bell=createPackBell();
  const point=(x,y,up)=>new THREE.Vector3(x,ground.height(x,y)+up,y),near=[20,40];
  const lamps=road.map(({x,y})=>({at:point(x,y,1.9),kind:3,power:0,near}));
  const hand={at:new THREE.Vector3(),kind:1,power:0,near};
  const [ix,iy]=inn,home=[[0,0,3],[4.6,-1.4,2.7]].map(([x,y,up])=>({at:point(ix+x,iy+y,up),kind:1,power:.9,near}));
  const far=createFarLights([...home,{at:point(ix+2,iy,2.2),kind:2,power:.8,near},...lamps,hand],ground);
  mapView.group.parent.add(far.mesh);
  rebirth.late=1;
  let told=!first,clock=0;
  const settled=()=>clock-minute.turn>homecoming.settled+.4;
  return {
    get now(){return tale.now;},
    // The story line waits for that, unless someone asks for it.
    get waiting(){return !told;},
    // Seconds since the turn from the view; null once there is only sitting.
    get turned(){return first&&!settled()?clock-minute.turn:null;},
    get bow(){return first?Math.max(0,clock-minute.turn-homecoming.bow):Infinity;},
    // How far to the side 설오's head follows him, standing at the edge.
    watch(from){
      const {man}=tale.now,lamp=road[0],at=man??lamp;
      const yaw=Math.atan2(at.x-from.x,at.y-from.y)-arrival.look;
      return THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.8,.8);
    },
    // One long breath, let go when the second bell says he is walking again.
    get breath(){return ease(clock,5.3,6.5)*(1-ease(clock,6.5,7.1))*-.7+ease(clock,6.6,7.3)*(1-ease(clock,7.6,8.7));},
    step(dt,camera,time,{asleep=false}={}){
      if(!asleep){clock+=dt;tale.step(dt);}else tale.now.cues.length=0;
      const {level:burns,man}=tale.now;
      lamps.forEach((l,i)=>{l.power=burns[i];});
      hand.power=man?.45*(1-ease(man.s,overTheBrow-7,overTheBrow)):0;
      if(man)hand.at.set(man.x,ground.height(man.x,man.y)+1.15,man.y);
      far.update(time,camera);
      if(clock>=minute.turn)score?.to(1,4);
      if(!told&&!asleep&&clock>=minute.line)this.tell();
    },
    tell(){if(!told){told=true;globalThis.HonroRestJourney.nextStory(app);}},
    // Another screen has the player: when it closes 설오 sits by the fire.
    settle(){if(first){clock=Math.max(clock,minute.turn+homecoming.settled+1.6);score.to(1,1.5);}},
    sound(camera){
      if(!first)return;
      bell.prepare(app);
      for(const cue of tale.now.cues)bell.ring(app,cue,hand.at,camera.position,camera);
    },
    dispose(){rebirth.late=0;bell.dispose();far.mesh.removeFromParent();far.dispose();},
  };
}
