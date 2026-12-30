import {drawnRims,drawnSets,drawnYield} from './drawn-rims.mjs';
import {drawnExits} from './drawn-exits.mjs';
import {drawnSpots} from './drawn-spots.mjs';

// A sculpt may reach past the hull its placement was given: a cart's shafts, an
// eave at chest height, the post of a lamp. Whoever walks goes round that as well.
// Shots, blasts and thrown bodies never ask here.
const STEP_OVER=.28,CHEST=1.5,cell=2;
// What a broad body may still brush past; people are about this wide.
export const RIM_REACH=.26;
// The most a broad beast keeps clear where it has the room to.
export const BEAST_REACH=.46;
// Half the breadth of a lane kept open through them.
const LANE=.45;
const depthIn=(x,y,ring)=>{
  let inside=true,near=Infinity,side=0;
  for(let i=0,n=ring.length;i<n;i+=2){
    const ax=ring[i],ay=ring[i+1],dx=ring[(i+2)%n]-ax,dy=ring[(i+3)%n]-ay,l=dx*dx+dy*dy;
    const cross=dx*(y-ay)-dy*(x-ax);
    if(side&&cross*side<0)inside=false;
    side||=Math.sign(cross);
    const t=l?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l)):0;
    near=Math.min(near,Math.hypot(ax+dx*t-x,ay+dy*t-y));
  }
  return inside?near:-near;
};

/** Every place a chapter's manifest names: anchors, sites of actors, spawns and waves, the convoy's road. */
export function authoredPoints(row,out=[]){
  if(Array.isArray(row)&&(row.length===2||row.length===3)&&row.every(Number.isFinite))out.push(row);
  else if(row&&typeof row==='object')for(const [key,value] of Object.entries(row))if(key!=='look')authoredPoints(value,out);
  return out;
}

export function createRims(packet,removed=()=>false,{props=drawnRims,sets=drawnSets,spots=drawnSpots,yields=drawnYield,exits=drawnExits}={}){
  const cells=new Map(),manifest=packet.campaign?.manifest;
  // Where the chapter itself stands somebody the picture gives way, and so does as
  // much as one body needs where the picture alone would close a road.
  const kept=['anchors','actorSites','spawnSites','waveSites','convoy'].flatMap(key=>authoredPoints(manifest?.[key]));
  const lanes=new Map(),lane=yields[manifest?.mapId]??[],at=v=>Math.floor(v);
  for(let i=0;i<lane.length;i+=2)for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
    const key=(at(lane[i])+u)*65536+at(lane[i+1])+v;lanes.has(key)?lanes.get(key).push(lane[i],lane[i+1]):lanes.set(key,[lane[i],lane[i+1]]);
  }
  const passes=(x,y)=>{
    const list=lanes.get(at(x)*65536+at(y));
    if(list)for(let i=0;i<list.length;i+=2)if(Math.hypot(list[i]-x,list[i+1]-y)<LANE)return true;
    return false;
  };
  // Ground the picture shuts in, where a blow may throw somebody, has a way out and none in.
  const ways=(exits[manifest?.mapId]??[]).map(([n,...flat])=>{const p=[];for(let i=0;i<flat.length;i+=2)p.push([flat[i],flat[i+1]]);return {ground:p.slice(0,n),lane:p.slice(n)};});
  const along=(lane,p)=>lane.reduce((best,[x,y],i)=>{const d=Math.hypot(x-p.x,y-p.y);return d<best[0]?[d,i]:best;},[LANE,-1])[1];
  const leaves=(from,to)=>ways.some(({ground,lane})=>{
    const next=along(lane,to);
    if(next<0)return false;
    const now=along(lane,from);
    return now>=0?now<=next:ground.some(([x,y])=>Math.hypot(x-from.x,y-from.y)<LANE);
  });
  /** From ground shut in, the way out that is left to walk; null anywhere else. */
  const wayOut=p=>{
    for(const {ground,lane} of ways){
      const now=along(lane,p);
      if(now>=0?now<lane.length-1:ground.some(([x,y])=>Math.hypot(x-p.x,y-p.y)<LANE))return lane.slice(now+1);
    }
    return null;
  };
  let count=0;
  function add(rim){
    if(rim.id!=='set'&&near(rim.ring))return;
    const {ring}=rim,xs=ring.filter((_,i)=>!(i&1)),ys=ring.filter((_,i)=>i&1);
    count++;
    for(let i=Math.floor((Math.min(...xs)-1)/cell);i<=Math.floor((Math.max(...xs)+1)/cell);i++)
      for(let j=Math.floor((Math.min(...ys)-1)/cell);j<=Math.floor((Math.max(...ys)+1)/cell);j++){
        const key=i*65536+j;cells.has(key)?cells.get(key).push(rim):cells.set(key,[rim]);
      }
  }
  const near=ring=>kept.some(([x,y])=>depthIn(x,y,ring)>-RIM_REACH-.1);
  // What is drawn where people walk and no asset's own outline tells of.
  for(const [id,low,high,...ring] of spots[manifest?.mapId]??[])add({id:id||'drawn',ring,low,high});
  for(const p of packet.placements??[]){
    // A place built anew as one picture, in map metres, comes with the placement that carries it.
    for(const [low,high,...ring] of sets[p.id]??[])add({id:'set',ring,low,high});
    const rims=props[p.asset];
    if(!rims)continue;
    const c=Math.cos(p.rotation??0),s=Math.sin(p.rotation??0),scale=p.scale??1;
    for(const [top,...flat] of rims){
      const ring=[];
      for(let i=0;i<flat.length;i+=2){const u=flat[i]*scale,v=flat[i+1]*scale;ring.push(p.x+u*c+v*s,p.y+v*c-u*s);}
      add({id:p.id,ring,low:p.z+STEP_OVER,high:p.z+top*scale});
    }
  }
  const around=(x,y)=>cells.get(Math.floor(x/cell)*65536+Math.floor(y/cell));
  return {count,
    /** Whether a step goes out of ground that the picture shuts in. */
    leaves,wayOut,
    /** The rims nearer than `reach` (at most a metre) to a point of the map. */
    near:(x,y,reach)=>(around(x,y)??[]).filter(rim=>depthIn(x,y,rim.ring)>-reach),
    /** How far a body standing at `p` is in one, in metres; 0 when it is clear. */
    depth(p,r,except){
      const list=p&&around(p.x,p.y);
      if(!list||passes(p.x,p.y))return 0;
      const reach=Math.min(r,RIM_REACH);
      let deepest=0;
      for(const rim of list){
        if(rim.high<p.z+STEP_OVER||rim.low>p.z+CHEST||rim.id===except||removed(rim.id))continue;
        deepest=Math.max(deepest,reach+depthIn(p.x,p.y,rim.ring));
      }
      return deepest;
    },
    /** How far a broad body reaches into one past what a person would, and the way out: [metres, x, y], or null. */
    crowds(p,r){
      const list=p&&r>.35&&around(p.x,p.y);
      if(!list||passes(p.x,p.y))return null;
      const reach=Math.min(r,BEAST_REACH);
      let most=0,ring=null;
      for(const rim of list){
        if(rim.high<p.z+STEP_OVER||rim.low>p.z+CHEST||removed(rim.id))continue;
        const depth=reach+depthIn(p.x,p.y,rim.ring);
        if(depth>most){most=depth;ring=rim.ring;}
      }
      if(!ring)return null;
      const e=.02,at=(x,y)=>depthIn(p.x+x,p.y+y,ring),x=at(-e,0)-at(e,0),y=at(0,-e)-at(0,e),l=Math.hypot(x,y)||1;
      return [most,x/l,y/l];
    }};
}
