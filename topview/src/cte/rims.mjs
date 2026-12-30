import {drawnRims,drawnSets,drawnTrunks,drawnYield} from './drawn-rims.mjs';

// A sculpt may reach past the hull its placement was given: a cart's shafts, an
// eave at chest height, the post of a lamp. Whoever walks goes round that as well.
// Shots, blasts and thrown bodies never ask here.
const STEP_OVER=.28,CHEST=1.5,cell=2;
// What a broad body may still brush past; people are about this wide.
export const RIM_REACH=.26;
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

export function createRims(packet,removed=()=>false,{props=drawnRims,sets=drawnSets,trunks=drawnTrunks,yields=drawnYield}={}){
  const cells=new Map(),manifest=packet.campaign?.manifest;
  // Where the chapter itself stands somebody the picture gives way, and so does a
  // prop whose picture alone would close a road.
  const kept=['anchors','actorSites','spawnSites','waveSites','convoy'].flatMap(key=>authoredPoints(manifest?.[key]));
  const giving=new Set(yields[manifest?.mapId]);
  let count=0;
  function add(rim){
    const {ring}=rim,xs=ring.filter((_,i)=>!(i&1)),ys=ring.filter((_,i)=>i&1);
    count++;
    for(let i=Math.floor((Math.min(...xs)-1)/cell);i<=Math.floor((Math.max(...xs)+1)/cell);i++)
      for(let j=Math.floor((Math.min(...ys)-1)/cell);j<=Math.floor((Math.max(...ys)+1)/cell);j++){
        const key=i*65536+j;cells.has(key)?cells.get(key).push(rim):cells.set(key,[rim]);
      }
  }
  const near=ring=>kept.some(([x,y])=>depthIn(x,y,ring)>-RIM_REACH-.1);
  for(const [id,low,high,...ring] of trunks[manifest?.mapId]??[])if(!giving.has(id)&&!near(ring))add({id,ring,low,high});
  for(const p of packet.placements??[]){
    // A place built anew as one picture, in map metres, comes with the placement that carries it.
    for(const [low,high,...ring] of sets[p.id]??[])add({id:'set',ring,low,high});
    const rims=!giving.has(p.id)&&props[p.asset];
    if(!rims)continue;
    const c=Math.cos(p.rotation??0),s=Math.sin(p.rotation??0),scale=p.scale??1;
    for(const [top,...flat] of rims){
      const ring=[];
      for(let i=0;i<flat.length;i+=2){const u=flat[i]*scale,v=flat[i+1]*scale;ring.push(p.x+u*c+v*s,p.y+v*c-u*s);}
      if(near(ring))continue;
      add({id:p.id,ring,low:p.z+STEP_OVER,high:p.z+top*scale});
    }
  }
  const around=(x,y)=>cells.get(Math.floor(x/cell)*65536+Math.floor(y/cell));
  return {count,
    /** The rims nearer than `reach` (at most a metre) to a point of the map. */
    near:(x,y,reach)=>(around(x,y)??[]).filter(rim=>depthIn(x,y,rim.ring)>-reach),
    /** How far a body standing at `p` is in one, in metres; 0 when it is clear. */
    depth(p,r,except){
      const list=p&&around(p.x,p.y);
      if(!list)return 0;
      const reach=Math.min(r,RIM_REACH);
      let deepest=0;
      for(const rim of list){
        if(rim.high<p.z+STEP_OVER||rim.low>p.z+CHEST||rim.id===except||removed(rim.id))continue;
        deepest=Math.max(deepest,reach+depthIn(p.x,p.y,rim.ring));
      }
      return deepest;
    }};
}
