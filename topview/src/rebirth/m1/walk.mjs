import {THREE} from '../../../characters/world-api.mjs';
import {departureLength,sampleDeparture} from '../../rest-layout.mjs';

// The way from the inn to the brow, told in seven pictures. As far as the
// bridge the inn is still with 설오: its light, its music. Then a long stretch of
// road goes by unseen, and what comes after it is another road. 설오 walks it alone
// at an ordinary pace; between two pictures the road goes by unseen, so none of
// them has to wait for the next thing to happen. This is only the time of it:
// the poses, the sounds and the lens read it.
const {clamp,smoothstep}=THREE.MathUtils;
const gather=3.2,arrive=1.1,swing=4.2; // m/s2, m/s2, rad/s
const turned=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export const walkCues=['knot','boundary','presence','silhouette','tacticalStart','discovery','tacticalEnd'];
// Metres along the route where each beat is due.
// The boundary is no place on the road but a moment in the picture that `turns`.
export const cueMarks=cues=>({...Object.fromEntries(walkCues.filter(key=>key!=='boundary').map(key=>[key,cues[key]])),knot:cues.knotStop});

// Where the route has to lead round something at the inn it is a little longer or
// shorter than the line these metres were taken on; the rest is told back from the brow.
const drawnLength=66.24;
// `from`: metres along the route; `stop`: where 설오 stands still; `seconds`:
// when the picture is cut; `gone`: seconds that pass unseen before it; `hour`:
// how late it has grown meanwhile; `turns`: when the wind takes the evening.
export const scenes=[
  {id:'yard',from:0,pace:1.5,seconds:4.2},
  {id:'knot',from:8.4,pace:1.45,seconds:3.6,gone:2},
  {id:'gorge',from:20.4,pace:1.5,seconds:5,gone:6},
  {id:'hollow',from:29.6,pace:1.4,stop:34.6,seconds:5.4,gone:40,hour:.62,turns:1.3},
  {id:'call',from:35.2,pace:1.4,stop:37,seconds:5.2,gone:1},
  {id:'deer',from:49.4,pace:1.35,seconds:4.4,gone:8},
  {id:'brow',from:61,pace:1.25,gone:7},
];

export function routeHeading(route,distance,length,floor){
  const a=sampleDeparture(route,Math.max(0,distance-.45),floor),b=sampleDeparture(route,Math.min(length,distance+.45),floor);
  return Math.atan2(b.x-a.x,b.y-a.y);
}

export function createWalk({route,floor,cues,facing:from}){
  const length=departureLength(route),marks=cueMarks(cues),ages={},end=sampleDeparture(route,length,floor);
  let n=0,seconds=0,distance=0,speed=0,travel=0,still=0,cut=false,done=false;
  let heading=routeHeading(route,0,length,floor),facing=from??heading;
  const place=()=>done?{...end}:{...sampleDeparture(route,distance,floor),heading};
  let point=place();
  const turning=scenes.findIndex(row=>row.turns);
  const late=length-drawnLength,told=scenes.map((row,i)=>i?{...row,from:row.from+late,...(row.stop&&{stop:row.stop+late})}:row),scene=()=>told[n];
  const due=key=>key==='boundary'?n>turning||n===turning&&seconds>=scenes[turning].turns:distance>=marks[key];
  function mark(){for(const key of walkCues)if(ages[key]===undefined&&due(key))ages[key]=0;}
  return {
    length,end,marks,
    get scene(){return scene().id;},get seconds(){return seconds;},
    get point(){return point;},get distance(){return distance;},get speed(){return speed;},
    // Metres walked in this step: a cut covers ground, but nobody's feet do.
    get travel(){return travel;},
    // True for the one step that opens a new picture; `gone` is what it left out.
    get hour(){return Math.max(0,...told.slice(0,n+1).map(row=>row.hour??0));},
    get cut(){return cut;},get gone(){return cut?scene().gone:0;},
    get heading(){return heading;},get facing(){return facing;},get still(){return still;},get done(){return done;},
    get going(){return !done&&speed>.03;},
    // Seconds since a cue was crossed; below zero while it is still ahead.
    age:key=>ages[key]??(key==='boundary'?n===turning?seconds-scenes[turning].turns:-Infinity:(distance-marks[key])/scene().pace),
    crossed:key=>ages[key]!==undefined,
    step(dt){
      cut=false;travel=0;
      if(!(dt>0))return point;
      for(const key in ages)ages[key]+=dt;
      if(done){still+=dt;return point;}
      seconds+=dt;
      if(seconds>=scene().seconds){
        n++;seconds=0;cut=true;distance=scene().from;speed=scene().pace;still=0;
        heading=facing=routeHeading(route,distance,length,floor);
        mark();
        return point=place();
      }
      const {pace,stop=length}=scene(),left=Math.max(0,stop-distance);
      const goal=left<.004?0:Math.min(pace,Math.max(.14,Math.sqrt(2*arrive*left)));
      speed=Math.min(goal,speed+gather*dt);
      const before=distance;
      distance=Math.min(stop,distance+speed*dt);travel=distance-before;
      if(stop-distance<.004){distance=stop;speed=0;}
      if(distance===length)done=true;
      still=speed?0:still+dt;
      heading=done?end.heading:routeHeading(route,distance,length,floor);
      facing+=clamp(turned(heading,facing),-swing*dt,swing*dt);
      mark();
      return point=place();
    },
    // A held skip lands where the walk would have ended, with every beat spent.
    finish(){
      n=told.length-1;seconds=99;distance=length;speed=travel=0;cut=false;done=true;heading=facing=end.heading;
      for(const key of walkCues)ages[key]=Math.max(ages[key]??0,30);
      return point=place();
    },
  };
}

// Lines answer what 설오 passes, not a clock. `sight`: seconds since 설오 came to
// a stand at the end of the trail.
export const walkWords=[
  {id:'leaving',cue:'start',from:0,to:1.5,who:'설오',text:'다녀오겠습니다.'},
  {id:'supper',cue:'start',from:1.6,to:4.6,who:'주모',text:'국 식기 전에 둘 다 내려와요.'},
  {id:'calling',cue:'presence',from:.55,to:3.2,who:'설오',text:'거기 계십니까! 주막에서 올라왔습니다!'},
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
// How much of the inn's theme is left. It goes with the light: when the wind
// comes down the road is another road, and the pass has its own score.
export const themeFades=2.2,passBegins=2.9;
export const themeLeft=crossing=>1-smoothstep(crossing,.15,themeFades);
