import {THREE} from '../../../characters/world-api.mjs';
import {departureLength,sampleDeparture} from '../../rest-layout.mjs';

// The player's own first steps. The authored route is a loose rail: input
// decides whether she goes on, stops, drifts to either edge or turns back.
// Pure state on a fixed route; the view, the cues and the lens only read it.
const {clamp,smoothstep}=THREE.MathUtils;
const run=2.55,stroll=1.3,back=1.55,across=1.35; // m/s
const gather=5.5,settle=13,arrive=1.75;      // m/s2
const retreat=7;                             // how far behind her best she may go
const turned=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const toward=(value,goal,step)=>value<goal?Math.min(goal,value+step):Math.max(goal,value-step);
// Metres along the route where each beat is due.
export const cueMarks=cues=>({...Object.fromEntries(walkCues.map(key=>[key,cues[key]])),knot:cues.knotStop});
export const walkCues=['knot','boundary','presence','silhouette','tacticalStart','discovery','tacticalEnd'];

// How far she can stray, measured from the ground itself: level, dry and open.
// Narrow places are felt a few steps ahead, so the edge is never a wall.
export function trailWidth(route,floor,{standable=()=>true,most=1.05,spacing=.6}={}){
  const length=departureLength(route),count=Math.max(2,Math.ceil(length/spacing)+1),step=length/(count-1);
  const rows=Array.from({length:count},(_,i)=>{
    const at=Math.min(length,i*step),here=sampleDeparture(route,at,floor);
    const heading=routeHeading(route,at,length,floor);
    return [-1,1].map(side=>{
      let free=0,last=here.z;
      for(let d=.21;d<=most+.001;d+=.21){
        const x=here.x-Math.cos(heading)*side*d,y=here.y+Math.sin(heading)*side*d,ground=floor(x,y);
        if(!ground||Math.abs(ground.z-last)>.12||!standable(ground))break;
        free=d;last=ground.z;
      }
      return Math.max(0,free-.05);
    });
  });
  const reach=Math.max(1,Math.round(1.8/step)),pass=(list,pick)=>list.map((_,i)=>[0,1].map(side=>
    pick(list.slice(Math.max(0,i-reach),i+reach+1).map(row=>row[side]))));
  const narrow=pass(rows,part=>Math.min(...part)),eased=pass(narrow,part=>part.reduce((sum,v)=>sum+v,0)/part.length)
    .map((row,i)=>row.map((value,side)=>Math.min(value,rows[i][side])));
  return distance=>{
    const n=clamp(distance/step,0,count-1),i=Math.min(count-2,Math.floor(n)),t=n-i;
    // She leaves her seat and reaches the first turn exactly on the route.
    const ends=smoothstep(distance,.6,3)*(1-smoothstep(distance,length-5.5,length-1.6));
    return [0,1].map(side=>(eased[i][side]+(eased[i+1][side]-eased[i][side])*t)*ends);
  };
}

export function routeHeading(route,distance,length,floor){
  const a=sampleDeparture(route,Math.max(0,distance-.45),floor),b=sampleDeparture(route,Math.min(length,distance+.45),floor);
  return Math.atan2(b.x-a.x,b.y-a.y);
}

export function createWalk({route,floor,cues,width=()=>[0,0],facing:from}){
  const length=departureLength(route),marks=cueMarks(cues),ages={};
  const end=sampleDeparture(route,length,floor);
  let lead=Infinity,distance=0,best=0,side=0,speed=0,drift=0,still=0,wanted=false,moved=false,finishing=false,done=false;
  let heading=routeHeading(route,0,length,floor),facing=from??heading;
  const place=()=>{
    if(done)return {...end};
    const p=sampleDeparture(route,distance,floor);
    p.x-=Math.cos(heading)*side;p.y+=Math.sin(heading)*side;
    if(side)p.z=floor(p.x,p.y)?.z??p.z;
    p.heading=heading;
    return p;
  };
  let point=place();
  // Seconds since a cue was crossed. Before it, how far off it still is at an
  // easy walk, so that an approach can already be framed.
  const age=key=>ages[key]??(best-marks[key])/run;
  function pace(){
    // She looks up at the knot in passing. When the bell is pulled she stops of
    // her own accord to call, and goes on slowly while she waits for an answer.
    // Neither holds her for longer than a breath.
    const knot=age('knot'),heard=age('presence');
    const look=.46*smoothstep(knot,-.45,.1)*(1-smoothstep(knot,.95,1.7));
    const called=ages.presence!==undefined,stand=called?smoothstep(heard,0,.1)*(1-smoothstep(heard,.80,1.25)):0;
    const wait=called?.45*(1-smoothstep(heard,2.4,3.3)):0;
    // Behind a deer that will not run she drops to a walk and keeps her distance.
    const behind=ages.silhouette===undefined?0:smoothstep(ages.silhouette,0,.55)*(1-smoothstep(lead,16,23));
    return (1-look)*(1-stand)*(1-wait)*(1-behind*(1-stroll/run));
  }
  return {
    length,end,marks,age,
    get point(){return point;},get distance(){return distance;},get best(){return best;},get side(){return side;},
    get speed(){return speed;},get heading(){return heading;},get facing(){return facing;},
    get still(){return still;},get moved(){return moved;},get finishing(){return finishing;},get done(){return done;},
    // Feet keep walking while she is asked to, and until she has nearly stopped.
    get going(){return !done&&(Math.abs(speed)>.5||wanted&&Math.hypot(speed,drift)>.03);},
    crossed:key=>ages[key]!==undefined,
    // push: right and forward on the screen, -1..1; view: where the lens faces;
    // ahead: metres to what goes up the road before her.
    step(dt,push={x:0,y:0},view=heading,ahead=Infinity){
      lead=ahead;
      if(!(dt>0)||done){if(done)for(const key in ages)ages[key]+=dt>0?dt:0;return point;}
      const size=Math.min(1,Math.hypot(push.x,push.y)),wants=size>.06;
      const angle=Math.atan2(push.x,push.y),lens=turned(view,heading);
      // Up is always onward and down always back, however the trail bends
      // under the lens. Sideways means sideways on the screen.
      const straight=smoothstep(Math.abs(Math.cos(angle)),.55,.92);
      const travel=angle-lens*(1-straight);
      wanted=wants||finishing;
      let onward=wants?size*Math.cos(travel):0,sideways=wants?size*Math.sin(travel):0;
      if(Math.abs(onward)<.12)onward=0;
      const [left,right]=width(distance),room=sideways>0?right-side:left+side;
      if(sideways){
        // Leaning on the edge of the trail follows the trail.
        const open=smoothstep(room,0,.45),blocked=Math.abs(sideways)*(1-open);
        sideways*=open;
        if(onward>-.3)onward=Math.min(1,onward+blocked*.62);
      }
      finishing||=length-distance<1.15&&onward>=0&&speed>0;
      if(finishing){onward=1;sideways=0;}
      const reverse=onward<0&&speed>.1||onward>0&&speed<-.1;
      const limit=pace();
      let goal=reverse?0:onward>=0?onward*run*limit:onward*back;
      if(goal<0&&distance<=Math.max(0,best-retreat)+.02)goal=0;
      // A sharp turn is taken on the spot, not skated through.
      const bodyTurn=Math.abs(turned(facing,goal<0?heading+Math.PI:heading));
      if(goal)goal*=1-.72*smoothstep(bodyTurn,1.1,2.3);
      goal=Math.min(goal,Math.max(.16,Math.sqrt(2*arrive*Math.max(0,length-distance))));
      speed=toward(speed,goal,dt*(Math.abs(goal)>Math.abs(speed)&&goal*speed>=0?gather:settle));
      const lean=finishing||!wants||Math.abs(sideways)<.08&&Math.abs(onward)>.3?-side*.42*Math.min(1,Math.abs(speed)):sideways*across*limit;
      drift=toward(drift,lean,dt*9);
      const before=distance;
      distance=clamp(distance+speed*dt,Math.max(0,best-retreat),length);
      if(distance===before&&speed<0)speed=0;
      heading=routeHeading(route,distance,length,floor);
      const [l,r]=width(distance);
      side=clamp(side+drift*dt,-l,r);
      if(length-distance<.004){distance=length;done=true;speed=0;side=0;heading=end.heading;}
      const gait=Math.hypot(speed,drift);
      if(wants||gait>.05)still=0;else still+=dt;
      moved||=distance>.3;
      let face=facing;
      if(gait>.12)face=heading-Math.atan2(drift,speed);
      // Left alone, she turns back toward where the trail leads.
      else if(still>(moved?1.3:.25)&&Math.abs(turned(heading,facing))>1.1)face=heading;
      if(done||finishing)face=heading;
      const swing=turned(face,facing),most=dt*(gait>.12?7.5:Infinity);
      facing+=clamp(swing,-most,most);
      for(const key in ages)ages[key]+=dt;
      best=Math.max(best,distance);
      for(const key of walkCues)if(ages[key]===undefined&&best>=marks[key]){ages[key]=0;break;}
      point=place();
      return point;
    },
    // A held skip lands where the walk would have ended, with every beat spent.
    finish(){
      distance=best=length;side=speed=drift=0;done=true;heading=facing=end.heading;
      for(const key of walkCues)ages[key]=Math.max(ages[key]??0,30);
      return point=place();
    },
  };
}

// Lines answer what she passes, not a clock. `sight`: seconds since she came to
// a stand at the end of the trail.
export const walkWords=[
  {id:'leaving',cue:'start',from:0,to:1.4,who:'설오',text:'다녀오겠습니다.'},
  {id:'supper',cue:'start',from:1.4,to:4.2,who:'주모',text:'국 식기 전에 둘 다 내려와요.'},
  {id:'calling',cue:'presence',from:.45,to:3.0,who:'설오',text:'거기 계십니까! 주막에서 올라왔습니다!'},
  {id:'deer',cue:'sight',from:.5,to:3.3,who:'설오',text:'산개가 사슴을 옆에 두고도 쳐다보질 않는군……'},
];
export function walkLine(walk,elapsed,sight=0){
  let line;
  for(const row of walkWords){
    const age=row.cue==='start'?elapsed:row.cue==='sight'?sight:walk.crossed(row.cue)?walk.age(row.cue):-1;
    if(age>=row.from&&age<row.to)line=row;
  }
  return line;
}
