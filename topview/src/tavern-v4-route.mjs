import {THREE} from '../characters/world-api.mjs';

const cueOrder=['knot','boundary','presence','silhouette','tacticalStart','discovery','tacticalEnd'];
const targetTypes={
  knot:prop=>prop.mountPoint&&prop.asset.startsWith('soul-knot-'),
  lantern:prop=>prop.mountPoint&&prop.visual?.act1Model?.mount==='eave',
};
const pair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const center=({x,y,width,height})=>[x+width/2,y+height/2];

// A trail through authored points, close enough together to walk on.
function through(controls){
  const curve=new THREE.CatmullRomCurve3(controls.map(([x,y])=>new THREE.Vector3(x,y,0))),trail=[];
  for(let i=1;i<controls.length;i++){
    const count=Math.ceil(Math.hypot(controls[i][0]-controls[i-1][0],controls[i][1]-controls[i-1][1])/.15);
    for(let j=0;j<count;j++){
      const v=curve.getPoint((i-1+j/count)/(controls.length-1));
      trail.push([v.x,v.y]);
    }
  }
  trail.push(controls.at(-1));
  return trail;
}

export function compileTavernV4(source,locations,placements,start,actorSites={}){
  const byId=new Map();
  for(const location of locations){
    if(byId.has(location.id))throw Error(`Tavern V4 duplicate Location: ${location.id}`);
    byId.set(location.id,location);
  }
  function location(id){
    const row=byId.get(id);
    if(!row)throw Error(`Tavern V4 missing Location: ${id}`);
    return row.rect;
  }
  const {path,cues,targets,deer}=source.departure;
  const seatId=source.seatId;
  if(!placements.some(prop=>prop.id===seatId&&prop.asset==='tavern-daybed'))
    throw Error(`Tavern V4 missing daybed: ${seatId}`);
  if(!Array.isArray(path)||path.length<2||new Set(path).size!==path.length)
    throw Error('Tavern V4 requires unique ordered route Locations');
  const controls=[...path.map(id=>center(location(id))),start];
  if(controls.some(([x,y],i)=>i&&Math.hypot(x-controls[i-1][0],y-controls[i-1][1])<.2))
    throw Error('Tavern V4 consecutive route controls are too close');
  const route=through(controls);
  if(new Set(cueOrder.map(key=>cues?.[key])).size!==cueOrder.length)
    throw Error('Tavern V4 cues require distinct Locations');
  const triggerRects=Object.fromEntries(cueOrder.map(key=>{
    const id=cues?.[key];
    return [key,{...location(id),id}];
  }));
  const points=Object.fromEntries(Object.entries(targetTypes).map(([key,valid])=>{
    const id=targets?.[key];
    const prop=placements.find(p=>p.kind==='doodad'&&p.id===id);
    if(!prop||!valid(prop))
      throw Error(`Tavern V4 missing ${key} scenery/attachment: ${id}`);
    return [key,{id,...(prop.mountPoint??{x:prop.x,y:prop.y,z:prop.z})}];
  }));
  const seat=center(location(source.seatLocation));
  const stands=actorSites[deer?.actor]?.site;
  if(!pair(stands)||!Array.isArray(deer.path)||deer.path.length<2||!deer.path.every(pair))
    throw Error(`Tavern V4 missing deer or the way it goes: ${deer?.actor}`);
  const innkeeper=center(location(source.hostLocation));
  const sockets=Object.fromEntries(['campfire','departure'].map(role=>
    [role,center(location(source.objectLocations?.[role]))]));
  return {route,seat,seatId,innkeeper,sockets,cues:{version:4,triggerRects,targets:points,deer:{actor:deer.actor,route:through([...deer.path,stands])}}};
}

function includes({x,y,width,height},point){
  return point.x>=x&&point.x<=x+width&&point.y>=y&&point.y<=y+height;
}

export function resolveTavernV4(cues,route){
  const distances=[0];
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    distances.push(distances[i-1]+Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z));
  }
  const distancesByCue={};
  let previous=0;
  for(const key of cueOrder){
    const rect=cues.triggerRects[key];
    const hits=route.flatMap((p,i)=>includes(rect,p)?[i]:[]);
    if(!hits.length||hits.at(-1)-hits[0]+1!==hits.length)
      throw Error(`Tavern V4 Location ${rect.id} must cross one contiguous route segment`);
    const middle=center(rect);
    const nearest=hits.reduce((best,i)=>{
      const offset=j=>Math.hypot(route[j].x-middle[0],route[j].y-middle[1]);
      return offset(i)<offset(best)?i:best;
    });
    const distance=distances[nearest];
    if(distance<=previous+.3||distance>=distances.at(-1)-.3)
      throw Error(`Tavern V4 Location ${rect.id} is out of route order or at an endpoint`);
    distancesByCue[key]=distance;
    previous=distance;
  }
  const {x,y,z}=cues.targets.knot;
  return {...cues,...distancesByCue,knotStop:distancesByCue.knot,knot:[x,y],knotZ:z};
}

// Seconds since the lamp behind her went out, since the bell up the road was
// pulled, and since the deer came in sight; below zero while each is ahead.
export function tavernV4Beats({crossing,listening,sighting}){
  const smooth=THREE.MathUtils.smoothstep;
  const extinguish=smooth(crossing,.12,.66);
  const flicker=crossing>=0&&crossing<.66?1-.40*Math.sin(crossing*19)**2:1;
  return {
    night:smooth(crossing,0,4.2),
    lantern:(1-extinguish)*flicker,
    gust:smooth(crossing,-.3,.25)*(1-smooth(crossing,.9,3.6)),
    lanternGlance:smooth(crossing,.11,.43)*(1-smooth(crossing,.83,1.49)),
    // She turns to it, calls, and keeps an ear on the quiet that answers.
    listen:smooth(listening,.05,.34)*(1-.55*smooth(listening,1.5,2.4))*(1-smooth(listening,4.1,5.2)),
    glance:smooth(sighting,-.35,.25)*(1-smooth(sighting,1.7,2.9)),
    crossing,listening,sighting,
  };
}

// Centre the authored event and Seolo in the narrow portrait field. The
// walking lens still owns distance, elevation and smoothing.
export function frameTavernPortrait(eye,target,subjects,aspect,influence){
  const heading=Math.atan2(target.x-eye.x,target.z-eye.z);
  const turn=(angle,from)=>Math.atan2(Math.sin(angle-from),Math.cos(angle-from));
  const bearings=subjects.map(({x,y})=>Math.atan2(x-eye.x,y-eye.z));
  const angles=bearings.map(bearing=>turn(bearing,bearings[0]));
  const left=Math.min(...angles),right=Math.max(...angles);
  const yaw=heading+turn(bearings[0]+(left+right)*.5,heading)*influence;
  const distance=Math.hypot(target.x-eye.x,target.z-eye.z);
  target.x=eye.x+distance*Math.sin(yaw);
  target.z=eye.z+distance*Math.cos(yaw);
  const halfAngle=Math.min((right-left+.17)/2,Math.PI/2-.001);
  const field=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(halfAngle)/aspect));
  return THREE.MathUtils.lerp(63,THREE.MathUtils.clamp(field,63,84),influence);
}
