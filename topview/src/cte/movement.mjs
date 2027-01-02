import {createRims} from './rims.mjs';
import {isDry,levelOf,seaOf} from './sea.mjs';
export const WALK_COST_START = 10*Math.PI/180;
export const MAX_WALK_SLOPE = 35*Math.PI/180;
export const UPHILL_FACTOR = .5;
export const BRIDGE_DECK_THICKNESS = .18;
const MIN_NORMAL = Math.cos(MAX_WALK_SLOPE);
const EPS = 1e-7;
const CONTACT_STEP = .16;
// People built it for feet: one may step this high onto or along a wall, a stair, a sill.
const BUILT_STEP = .24;
const built=f=>f?.kind==='terrainBody'&&!!f.surfaceId?.includes('/solid/');
const sq = v=>v*v;
const distance = (a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const lerp = (a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const cross = (ax,ay,bx,by)=>ax*by-ay*bx;

export function containsFootprint(bounds,{x,y},r=0) {
  return x-r>=bounds[0]-EPS&&y-r>=bounds[1]-EPS&&x+r<=bounds[2]+EPS&&y+r<=bounds[3]+EPS;
}

// An actor-only sweep against the playable rectangle. This never adds a
// terrain face, so camera/shot sweeps can reach the physical outer hills.
export function playBoundaryExit(bounds,from,to,r=0) {
  let t=1,normal;
  for(const [i,axis] of ['x','y'].entries()){
    const delta=to[axis]-from[axis];
    for(const [sign,edge] of [[1,bounds[i]+r],[-1,bounds[i+2]-r]]){
      if(delta*sign>=-EPS||(to[axis]-edge)*sign>=-EPS)continue;
      const exit=Math.max(0,(edge-from[axis])/delta);
      if(exit<t){t=exit;normal={x:axis==='x'?sign:0,y:axis==='y'?sign:0,z:0};}
    }
  }
  return normal&&{t,normal,x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,
    z:from.z+(to.z-from.z)*t};
}

export function slopeCost(grade) {
  // Keep the native flat-ground feel through 10 degrees. Blend continuously
  // into the distance and uphill penalties at the 35-degree walk limit.
  const blend=Math.min(1,Math.max(0,(Math.abs(Math.atan(grade))-WALK_COST_START)/(MAX_WALK_SLOPE-WALK_COST_START)));
  return 1+blend*(Math.hypot(1,grade)+UPHILL_FACTOR*Math.max(0,grade)-1);
}

function edgeDistance2(p,a,b) {
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
  return sq(p.x-a.x-t*dx)+sq(p.y-a.y-t*dy);
}
function touches(p,r,points) {
  const signs=points.map((a,i)=>{
    const b=points[(i+1)%points.length];
    return cross(b.x-a.x,b.y-a.y,p.x-a.x,p.y-a.y);
  });
  if(signs.every(s=>s>=-EPS)||signs.every(s=>s<=EPS))return true;
  return points.some((a,i)=>edgeDistance2(p,a,points[(i+1)%points.length])<r*r-EPS);
}
export function placementOverlaps(a,b) {
  if(!a.foundations&&!b.foundations)return distance(a,b)<a.radius+b.radius-EPS;
  if(!a.foundations)return b.foundations.some(points=>touches(a,a.radius,points));
  if(!b.foundations)return a.foundations.some(points=>touches(b,b.radius,points));
  const separated=(ring,other)=>ring.some((p,i)=>{
    const q=ring[(i+1)%ring.length],nx=p.y-q.y,ny=q.x-p.x;
    const projection=v=>v.x*nx+v.y*ny;
    const axis=ring.map(projection),across=other.map(projection);
    return Math.max(...axis)<=Math.min(...across)+EPS||Math.max(...across)<=Math.min(...axis)+EPS;
  });
  return a.foundations.some(r=>b.foundations.some(s=>!separated(r,s)&&!separated(s,r)));
}

export function placementsConflict(a,b) {
  // Parts of one work stand in one another: a slab in its frame, a bell on its seat.
  if(a.part&&(a.part===b.part||a.part===b.id)||b.part&&b.part===a.id)return false;
  // Flags laid level with the ground have no body: things stand on them.
  if(a.underfoot||b.underfoot)return false;
  if(a.mount?.parent===b.id||b.mount?.parent===a.id)return false;
  if(a.mountTo&&a.mountTo===b.id||b.mountTo&&b.mountTo===a.id)return false;
  if(a.blockingHeights||b.blockingHeights){
    const ar=a.blockingHeights??[a.z-.1,a.z+1.8],br=b.blockingHeights??[b.z-.1,b.z+1.8];
    if(ar[0]>=br[1]-EPS||br[0]>=ar[1]-EPS)return false;
  }else if(Math.abs(a.z-b.z)>2)return false;
  return placementOverlaps(a,b);
}

export function placementBounds({x,y,radius=0,foundations}) {
  const bounds=[x-radius,y-radius,x+radius,y+radius];
  for(const ring of foundations??[])for(const point of ring){
    bounds[0]=Math.min(bounds[0],point.x);
    bounds[1]=Math.min(bounds[1],point.y);
    bounds[2]=Math.max(bounds[2],point.x);
    bounds[3]=Math.max(bounds[3],point.y);
  }
  return bounds;
}

export function createCtePlacementIndex(rows=[]) {
  const bucketMeters=4,maxBuckets=4096;
  // A convex foundation accepts points infinitesimally outside an edge
  // when its cross product rounds to zero.
  const margin=1e-5;
  const entries=new Map(),buckets=new Map(),large=new Set();
  let nextOrder=0;

  function bucketKeys(bounds) {
    const [left,top,right,bottom]=bounds.map(n=>Math.floor(n/bucketMeters));
    if(![left,top,right,bottom].every(Number.isSafeInteger)||(right-left+1)*(bottom-top+1)>maxBuckets)return;
    const keys=[];
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)keys.push(x+','+y);
    return keys;
  }

  function remove(id) {
    const entry=entries.get(id);
    if(!entry)return;
    entries.delete(id);
    if(!entry.keys)large.delete(entry);
    for(const key of entry.keys??[]){
      const bucket=buckets.get(key);
      bucket.delete(entry);
      if(!bucket.size)buckets.delete(key);
    }
  }

  function add(row,order=entries.get(row.id)?.order??nextOrder) {
    remove(row.id);
    const bounds=placementBounds(row),keys=bucketKeys(bounds);
    const entry={row,order,bounds,keys};
    entries.set(row.id,entry);
    nextOrder=Math.max(nextOrder,order+1);
    if(!keys)large.add(entry);
    for(const key of keys??[]){
      if(!buckets.has(key))buckets.set(key,new Set());
      buckets.get(key).add(entry);
    }
  }

  function queryBounds(left,top,right,bottom) {
    if(!entries.size)return [];
    const keys=bucketKeys([left-margin,top-margin,right+margin,bottom+margin]);
    let candidates=entries.values();
    if(keys){
      const local=new Set(large);
      for(const key of keys)for(const entry of buckets.get(key)??[])local.add(entry);
      candidates=local;
    }
    const matches=[];
    for(const entry of candidates){
      const [x,y,maxX,maxY]=entry.bounds;
      if(maxX>=left-margin&&x<=right+margin&&maxY>=top-margin&&y<=bottom+margin)matches.push(entry);
    }
    return matches.sort((a,b)=>a.order-b.order).map(entry=>entry.row);
  }

  for(const row of rows)add(row);
  return {add,remove,queryBounds,query:shape=>queryBounds(...placementBounds(shape)),get:id=>entries.get(id)?.row};
}

function edgeCut(a,b,c,d) {
  const dx=b.x-a.x,dy=b.y-a.y,ex=d.x-c.x,ey=d.y-c.y;
  const det=cross(dx,dy,ex,ey);
  if(Math.abs(det)<EPS)return;
  const rx=c.x-a.x,ry=c.y-a.y;
  const t=cross(rx,ry,ex,ey)/det,u=cross(rx,ry,dx,dy)/det;
  if(t>EPS&&t<1-EPS&&u>=-EPS&&u<=1+EPS)return t;
}
function linkPosition(link,x,y) {
  const dx=x-link.start[0],dy=y-link.start[1];
  return {t:dx*link.dir[0]+dy*link.dir[1],u:dx*link.across[0]+dy*link.across[1]};
}
function nearEnd(link,x,y,r) {
  const {t,u}=linkPosition(link,x,y);
  return Math.abs(u)<=link.width/2+EPS && (Math.abs(t)<=r+EPS||Math.abs(t-link.length)<=r+EPS);
}
const endHeightAt=(link,x,y)=>link.endZ[Number(linkPosition(link,x,y).t>link.length/2)];

function bridgePortal(link,bank,deck) {
  const a=linkPosition(link,bank.x,bank.y),b=linkPosition(link,deck.x,deck.y);
  if(Math.abs(a.t-b.t)<EPS)return;
  const edge=a.t<b.t?0:link.length;
  const crossing=(edge-a.t)/(b.t-a.t);
  if(crossing<-EPS||crossing>1+EPS||Math.abs(a.u+(b.u-a.u)*crossing)>link.width/2+EPS)return;
  return {...lerp(bank,deck,crossing),edge};
}

// Intersections with the boundary of a convex polygon expanded by the
// footprint disc. The edge strips and vertex circles also catch short wet
// intervals between the regular walking samples.
function footprintCuts(cuts,start,goal,points,r) {
  const dx=goal.x-start.x,dy=goal.y-start.y,length2=dx*dx+dy*dy;
  const add=t=>{if(t>EPS&&t<1-EPS)cuts.push(t);};
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    if(!r){add(edgeCut(start,goal,a,b));continue;}
    const ex=b.x-a.x,ey=b.y-a.y,length=Math.hypot(ex,ey);
    if(length>EPS)for(const side of [-1,1]){
      const x=-ey*r*side/length,y=ex*r*side/length;
      add(edgeCut(start,goal,{x:a.x+x,y:a.y+y},{x:b.x+x,y:b.y+y}));
    }
    const px=a.x-start.x,py=a.y-start.y,t=(px*dx+py*dy)/length2;
    const gap2=sq(px-t*dx)+sq(py-t*dy);
    if(gap2<r*r){
      const delta=Math.sqrt((r*r-gap2)/length2);
      add(t-delta);add(t+delta);
    }
  }
}

export function createCteMovement(packet,collision,{placementIndex}={}) {
  const {cte}=packet,bounds=cte.playBounds??packet.bounds;
  const terrainBounds=packet.bounds;
  const hasExterior=bounds.some((n,i)=>Math.abs(n-terrainBounds[i])>EPS);
  const {grid:{width,height,cellMeters,origin},terrainSurfaceId}=cte;
  const links=new Map(cte.links.map(link=>[link.id,link]));
  const ramps=cte.links.filter(link=>link.kind==='ramp');
  const bridges=cte.links.filter(link=>link.kind==='bridge').map(link=>{
    const half=link.width/2;
    const rim=[[0,-half],[0,half],[link.length,half],[link.length,-half]]
      .map(([t,u])=>({x:link.start[0]+t*link.dir[0]+u*link.across[0],y:link.start[1]+t*link.dir[1]+u*link.across[1]}));
    return {link,half,rim};
  });
  const cliffEdges=cte.cliffs.map(edge=>({...edge,points:edge.ends.map(([x,y])=>({x,y})),
    maxZ:Math.max(...edge.heights.flat())}));
  const cliffById=new Map(cliffEdges.map(edge=>[edge.id,edge]));
  const depthLimit=cte.waterDepthLimit;
  // The sea is one level over the whole coast, and the tide moves it.
  const sea=seaOf(packet);let seaLevel=sea?levelOf(sea):-Infinity;
  const deepCells=new Map();
  const stepIndex=(v,axis)=>Math.floor((v-origin[axis])/cellMeters);
  for(const region of cte.deepWater??[]){
    const points=region.points.map(([x,y])=>({x,y}));
    const left=Math.min(...points.map(p=>p.x)),right=Math.max(...points.map(p=>p.x));
    const top=Math.min(...points.map(p=>p.y)),bottom=Math.max(...points.map(p=>p.y));
    const polygon={id:region.id,points,left,right,top,bottom};
    for(let y=stepIndex(top,1);y<=stepIndex(bottom,1);y++)for(let x=stepIndex(left,0);x<=stepIndex(right,0);x++){
      const key=y*(width+2)+x;
      if(!deepCells.has(key))deepCells.set(key,[]);
      deepCells.get(key).push(polygon);
    }
  }
  function deepAreas(left,top,right,bottom){
    if(!deepCells.size)return [];
    const areas=new Set();
    for(let y=stepIndex(top,1);y<=stepIndex(bottom,1);y++)for(let x=stepIndex(left,0);x<=stepIndex(right,0);x++){
      for(const area of deepCells.get(y*(width+2)+x)??[]){
        if(area.left<=right&&area.right>=left&&area.top<=bottom&&area.bottom>=top)areas.add(area);
      }
    }
    return areas;
  }
  const props=cte.solidSceneryVersion?null:placementIndex??createCtePlacementIndex((packet.placements??[]).filter(p=>p.blocksMovement));
  const scenery=cte.solidSceneryVersion||cte.links.some(link=>link.style)?
    (face=>face.kind==='bridgeTrim'||(cte.solidSceneryVersion&&face.kind==='prop')):null;
  const walkable = f=>f.landable&&f.normal.z>=MIN_NORMAL-EPS;
  const layered=!!cte.terrainBodyIds?.length,embedded=!!cte.embeddedBodyIds?.length;
  const terrainFace=f=>f.kind==='terrainBody'||f.kind==='ground';
  const maxGrade=Math.tan(MAX_WALK_SLOPE);
  // A connector may be steeper than open ground, and a deck joins the bank
  // within .12m. Both bound how far one walk can leave its starting height.
  const linkGrade=cte.links.reduce((g,link)=>Math.max(g,Math.abs(link.endZ[1]-link.endZ[0])/Math.max(link.length,EPS)),0);
  // Immutable collision-packet geometry only. Exact XY keys, bounded
  // lifetime and size; occupancy/actor clearance are never cached here.
  // Numeric two-level keys: formatting two doubles per probe cost more
  // than the column query it saved.
  // Re-tessellation changes how many positions a walk probes. Crossing
  // a full-table reset between a guide and its reuse can evict the entire
  // approach. Keep two generations within the same 16384-entry budget.
  const spanLimit=cte.adaptiveVersion?8192:16384;
  let spanCache=new Map(),priorSpans,spanCount=0;
  // Deck contact is resolved separately by bridgeOverlap, including a
  // retreat from a saved position just inside the bank end of a slab.
  const terrainSolid=f=>f.kind!=='deck';
  function terrainSpans(x,y){
    // HPX replaces the array only for columns touched by a solid change.
    // The same cell identity is also valid again after battle reset.
    let row=spanCache.get(x);
    const column=collision.columnIdentity?.(x,y),cached=row?.get(y)??priorSpans?.get(x)?.get(y);
    if(cached&&cached.column===column)return cached.spans;
    if(spanCount>=spanLimit){
      if(cte.adaptiveVersion){
        priorSpans=spanCache;
        spanCache=new Map();
      }else spanCache.clear();
      spanCount=0;row=undefined;
    }
    if(!row)spanCache.set(x,row=new Map());
    const spans=collision.supportSpans(x,y,terrainFace,terrainSolid);
    row.set(y,{column,spans});spanCount++;
    return spans;
  }
  const ground=(x,y,ceiling=Infinity)=>collision.support(x,y,ceiling,f=>f.landable&&f.surfaceId===terrainSurfaceId);
  const named=(x,y,id)=>collision.support(x,y,Infinity,f=>f.landable&&f.surfaceId===id);
  function waterDepth(p) {
    if(!p)return 0;
    return p.z<seaLevel-EPS&&!isDry(sea,p.x,p.y)?Math.max(seaLevel-p.z,standingWater(p)):standingWater(p);
  }
  function standingWater(p) {
    // Water counts only if it stands on this floor. A pool or stream whose own
    // bed lies above the point (a cave under a cataract) does not flood it.
    let ceiling=Infinity;
    for(let i=0;i<8;i++){
      const water=collision.support(p.x,p.y,ceiling,f=>f.kind==='water');
      if(!water||water.z<=p.z+EPS)return 0;
      const bed=collision.support(p.x,p.y,water.z+EPS,f=>f.kind!=='water'&&f.landable);
      if(!bed||bed.z<=p.z+.05)return water.z-p.z;
      ceiling=bed.z-EPS;
    }
    return 0;
  }

  function joinsBridge(link,bank,deck){
    if(!bank||!deck)return false;
    const portal=bridgePortal(link,bank,deck);
    if(!portal)return false;
    const sign=portal.edge===0?-1:1;
    const approach=ground(portal.x+sign*link.dir[0]*.001,portal.y+sign*link.dir[1]*.001,
      layered?link.endZ[Number(sign>0)]+.12:Infinity);
    return !!approach&&Math.abs(approach.z-link.endZ[Number(sign>0)])<.12;
  }

  function bridgeEntrance(from,to,radius) {
    if(from.surfaceId!==terrainSurfaceId)return;
    for(const {link,half} of bridges){
      const q=linkPosition(link,to.x,to.y);
      if(q.t<0||q.t>link.length||Math.abs(q.u)+radius>half+EPS)continue;
      const portal=bridgePortal(link,from,to);
      if(!portal||Math.abs(linkPosition(link,portal.x,portal.y).u)+radius>half+EPS)continue;
      const deck=named(to.x,to.y,link.id);
      if(joinsBridge(link,from,deck)&&deck.z>from.z&&deck.z-from.z<=.06)return deck;
    }
  }

  // Cross-source continuation is a piecewise planar path on the actual
  // upward triangles, not an XY/radius proximity portal. Every projected
  // triangle interval must have a free support whose plane meets the
  // preceding interval at its edge. This also rejects sub-grid gaps.
  function continuousSupport(a,b){
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    if(length<=EPS)return Math.abs(a.z-b.z)<=EPS;
    const cuts=[0,1],reach=maxGrade*length+.004;
    for(const f of collision.faces(Math.min(a.x,b.x),Math.min(a.y,b.y),Math.max(a.x,b.x),Math.max(a.y,b.y))){
      if(!terrainFace(f)||!f.landable||f.n.z<MIN_NORMAL-EPS||f.min.z>a.z+reach||f.max.z<a.z-reach||
        f.min.x>Math.max(a.x,b.x)+EPS||f.max.x<Math.min(a.x,b.x)-EPS||
        f.min.y>Math.max(a.y,b.y)+EPS||f.max.y<Math.min(a.y,b.y)-EPS)continue;
      for(let i=0;i<3;i++){
        if(f.planarEdges&(1<<i))continue;
        const t=edgeCut(a,b,f.vertices[i],f.vertices[(i+1)%3]);
        if(t!==undefined)cuts.push(t);
      }
    }
    cuts.sort((p,q)=>p-q);
    const planes=t=>{
      const x=a.x+dx*t,y=a.y+dy*t,found=[];
      for(const p of terrainSpans(x,y))if(walkable(p))found.push({z:p.z,t,grade:-(p.normal.x*dx+p.normal.y*dy)/p.normal.z});
      return found;
    };
    const zAt=(p,u)=>p.z+(u-p.t)*p.grade;
    const near=(list,z,tolerance)=>{for(const v of list)if(Math.abs(v-z)<=tolerance)return true;return false;};
    function trace(seams){
      let heights=[a.z],lo=0;
      const advance=hi=>{
        const next=[];
        for(const p of planes((lo+hi)/2)){
          const z1=zAt(p,hi);
          if(near(heights,zAt(p,lo),.004)&&!near(next,z1,EPS))next.push(z1);
        }
        heights=next;lo=hi;
        return next.length>0;
      };
      for(let i=1;i<cuts.length;i++){
        const hi=cuts[i];
        if(hi-lo<=EPS)continue;
        if(seams){
          // Embedded rock meets the heightmap (or another rock) along a curve that
          // is no triangle edge. Inside one cut interval every surface is a single
          // plane, so the free support can only change where two of those planes
          // meet. Cutting there too lets the ordinary edge rule cross the seam,
          // including a narrow rock tip that is entered and left in one interval.
          const span=hi-lo,found=[],meets=[];
          for(const u of [1e-3,.25,.5,.75,1-1e-3])for(const p of planes(lo+span*u))
            if(!found.some(q=>Math.abs(q.grade-p.grade)<=1e-9&&Math.abs(zAt(q,lo)-zAt(p,lo))<=1e-6))found.push(p);
          for(let j=1;j<found.length;j++)for(let k=0;k<j;k++){
            const slope=found[k].grade-found[j].grade;
            if(Math.abs(slope)<=1e-9)continue;
            const meet=lo+(zAt(found[j],lo)-zAt(found[k],lo))/slope;
            if(meet-lo>span*1e-6&&hi-meet>span*1e-6)meets.push(meet);
          }
          meets.sort((p,q)=>p-q);
          for(const meet of meets)if(meet-lo>EPS&&hi-meet>EPS&&!advance(meet))return false;
        }
        if(!advance(hi))return false;
      }
      return near(heights,b.z,.004);
    }
    // The seam pass only ever adds reachable heights, so it is needed only
    // when the ordinary shared-edge pass has not already connected a to b.
    return trace(false)||embedded&&trace(true);
  }
  function layeredContinuation(a,x,y){
    const dz=maxGrade*Math.hypot(x-a.x,y-a.y)+.025,step=built(a),near=p=>Math.abs(p.z-a.z);
    const candidates=terrainSpans(x,y)
      .filter(p=>near(p)<=dz+(step||built(p)?BUILT_STEP:0))
      .sort((p,q)=>Math.abs(p.z-a.z)-Math.abs(q.z-a.z)||
        Number(q.surfaceId===a.surfaceId)-Number(p.surfaceId===a.surfaceId));
    // A source ID can own disconnected floors. Only a common physical
    // triangle is a safe constant-time continuity shortcut.
    return candidates.find(p=>p.triangleId!==undefined&&p.triangleId===a.triangleId&&p.id===a.id||step||built(p)||continuousSupport(a,p));
  }
  function nextSurface(a,x,y,r=0) {
    if(!a?.surfaceId)return collision.support(x,y,Infinity,f=>f.landable);
    const link=links.get(a.surfaceId);
    if(link) {
      const same=named(x,y,a.surfaceId);
      if(same)return same;
      const land=ground(x,y,layered?a.z+.12:Infinity);
      if(link.kind==='bridge')return joinsBridge(link,land,a)?land:undefined;
      return land&&nearEnd(link,x,y,r)&&Math.abs(land.z-endHeightAt(link,x,y))<.12 ? land : undefined;
    }
    for (const entry of links.values()) {
      if(a.kind==='terrainBody'||!nearEnd(entry,x,y,r+.04))continue;
      const deck=named(x,y,entry.id);
      if(entry.kind==='bridge'){
        // Crossing a side edge preserves the lower support, even close to an entrance.
        if(joinsBridge(entry,a,deck))return deck;
      }else if(deck&&Math.abs(endHeightAt(entry,x,y)-a.z)<.12)return deck;
    }
    if(layered&&terrainFace(a))return layeredContinuation(a,x,y);
    return named(x,y,a.surfaceId);
  }

  function touchingCliff(p,r,link) {
    // Placement probes many footprints against the same cliff segments.
    // Reject only separated boxes. Keep the original inclusive distance
    // test at contact, including the height exception for linked surfaces.
    const radius=r+EPS,limit=sq(radius);
    const left=p.x-radius-EPS,right=p.x+radius+EPS,top=p.y-radius-EPS,bottom=p.y+radius+EPS;
    for(const edge of cliffEdges){
      const a=edge.points[0],b=edge.points[1];
      if(a.x<left&&b.x<left||a.x>right&&b.x>right||a.y<top&&b.y<top||a.y>bottom&&b.y>bottom)continue;
      if((!link||edge.maxZ>p.z+EPS)&&edgeDistance2(p,a,b)<=limit)return true;
    }
    return false;
  }

  function touchingRampFill(p,r) {
    return ramps.some(link=>{
      if(p.surfaceId===link.id)return false;
      const {t,u}=linkPosition(link,p.x,p.y);
      const at=Math.max(0,Math.min(link.length,t));
      const across=Math.max(0,Math.abs(u)-link.width/2);
      if(sq(t-at)+sq(across)>sq(r+EPS))return false;
      const [a,b]=link.endZ;
      return p.z+EPS<a+(b-a)*at/link.length;
    });
  }

  function bridgeOverlap(p,r,height,{link,half}) {
    if(p.surfaceId===link.id)return 0;
    const {t,u}=linkPosition(link,p.x,p.y);
    const sideGap=Math.max(0,Math.abs(u)-half),endGap=Math.max(0,-t,t-link.length);
    if(sq(sideGap)+sq(endGap)>sq(r+EPS))return 0;
    // A connected, level approach lets the leading part of the footprint
    // overlap the end before the centre changes support. Side entries do not.
    if((t<=EPS||t>=link.length-EPS)&&Math.abs(u)+r<=half+EPS&&
      Math.abs(p.z-link.endZ[Number(t>=link.length-EPS)])<.12)return 0;
    const reach=Math.sqrt(Math.max(0,sq(r)-sq(sideGap)));
    const from=Math.max(0,t-reach),to=Math.min(link.length,t+reach);
    const [a,b]=link.endZ,grade=(b-a)/link.length;
    const lower=a+Math.min(from*grade,to*grade)-BRIDGE_DECK_THICKNESS;
    const upper=a+Math.max(from*grade,to*grade);
    if(p.z>=upper-EPS||p.z+height<=lower+EPS)return 0;
    // Penetration depth is only used to let a legacy save walk back out.
    return Math.max(EPS,sideGap||endGap?r-Math.hypot(sideGap,endGap):r+Math.min(t,link.length-t,half-Math.abs(u)));
  }

  function footprint(surface,r) {
    if(!surface)return [];
    const faces=[];
    const n=r?Math.max(12,Math.ceil(r*12)):0;
    for(let i=-1;i<n;i++) {
      const x=surface.x+(i<0?0:r*Math.cos(2*Math.PI*i/n)),y=surface.y+(i<0?0:r*Math.sin(2*Math.PI*i/n));
      faces.push(nextSurface(surface,x,y,r+.025));
    }
    return faces;
  }
  function standIssue(p,r=0,occupied,ignoreSlope=false,ignoreProp,terrainDomain=false,{allowWater=false,bodyHeight=0,bodyRadius=0,retreatFrom}={}) {
    const stands=f=>f?.landable&&(ignoreSlope||walkable(f));
    if(!p?.landable)return 'missing landable support';
    if(!stands(p))return 'slope exceeds the walk limit';
    if(!containsFootprint(terrainDomain?terrainBounds:bounds,p,r))return terrainDomain?'outside terrain bounds':'outside play bounds';
    if(occupied?.(p,r))return 'occupied by another actor';
    const closed=p.kind==='terrainBody';
    if(!closed&&touchingCliff(p,r,links.get(p.surfaceId)))return 'footprint touches a cliff';
    if(!closed&&touchingRampFill(p,r))return 'footprint touches solid ramp fill';
    const prop=!cte.solidSceneryVersion&&props.query({x:p.x,y:p.y,radius:r}).find(q=>q.blocksMovement&&q.id!==ignoreProp&&
      (q.blockingHeights?q.blockingHeights[0]<p.z+1.75&&q.blockingHeights[1]>p.z+.015:Math.abs(q.z-p.z)<1.9)&&
      (q.foundations?q.foundations.some(points=>touches(p,r,points)):distance(p,q)<q.radius+r-EPS));
    if(prop)return `footprint overlaps ${prop.id}`;
    const link=links.get(p.surfaceId);
    const clearanceRadius=Math.max(r,bodyRadius);
    const nearby=collision.faces(p.x-clearanceRadius,p.y-clearanceRadius,p.x+clearanceRadius,p.y+clearanceRadius);
    if(cte.terrainBodyIds?.length){
      const height=bodyHeight||1.75,rad=Math.min(Math.max(clearanceRadius,.01),height*.45);
      const lo=p.z+rad+.02,hi=Math.max(lo,p.z+height-rad);
      const at=z=>({x:p.x,y:p.y,z});
      const body=f=>f.kind==='terrainBody'||closed&&['ground','valley','cliff','bank','ramp','stairs','riser','riverbed'].includes(f.kind);
      // On open heightmap both probes only accept closed-terrain faces. With
      // none in the XY reach of the body they cannot hit, so plain ground on a
      // layered map costs what it does on a flat one.
      let bodyNear=closed;
      if(!bodyNear)for(const f of rad>clearanceRadius?collision.faces(p.x-rad,p.y-rad,p.x+rad,p.y+rad):nearby)
        if(f.kind==='terrainBody'){bodyNear=true;break;}
      if(!bodyNear){
        if(p.clearance!==undefined&&p.clearance<height-EPS)return 'insufficient terrain body ceiling clearance';
      }else{
      if(collision.solidAt(at((lo+hi)/2),body))return 'body inside closed terrain';
      // HPX uses the sole for walkable upward support and rounded probes
      // for sides/overhead. A large sloped support triangle can extend
      // above the foot even while its lower portion supports the sole.
      // Keep downward/steep faces and separate overhead slabs collidable.
      if(p.clearance!==undefined&&p.clearance<height-EPS)return 'insufficient terrain body ceiling clearance';
      const obstacle=f=>body(f)&&!(built(f)&&f.max.z<=p.z+BUILT_STEP)&&!(f.landable&&f.n.z>=MIN_NORMAL-EPS&&f.min.z<=lo);
      if(collision.sweep(at(lo),at(hi),rad,obstacle))return 'body intersects closed terrain';
      }
    }
    if(scenery){
      const height=bodyHeight||1.75;
      const minZ=p.z+Math.max(.018,Math.min(clearanceRadius,height/2)),maxZ=Math.max(minZ,p.z+height-clearanceRadius);
      const at=z=>({x:p.x,y:p.y,z});
      const accept=f=>scenery(f)&&f.id!==ignoreProp&&f.surfaceId!==p.surfaceId;
      let near=false;
      for(const face of nearby)if(accept(face)&&face.min.z<=maxZ+clearanceRadius&&face.max.z>=minZ-clearanceRadius&&
        face.min.x<=p.x+clearanceRadius&&face.max.x>=p.x-clearanceRadius&&
        face.min.y<=p.y+clearanceRadius&&face.max.y>=p.y-clearanceRadius){near=true;break;}
      if(near){
        const hit=collision.sweep(at(minZ),at(maxZ),clearanceRadius,accept);
        if(hit)return `body intersects ${hit.id}`;
        if(collision.solidAt(at((minZ+maxZ)/2),accept))return 'body inside solid scenery';
      }
    }
    if(bodyHeight>0)for(const bridge of bridges){
      const overlap=bridgeOverlap(p,clearanceRadius,bodyHeight,bridge);
      if(overlap&&!(retreatFrom&&overlap<bridgeOverlap(retreatFrom,clearanceRadius,bodyHeight,bridge)-EPS))
        return `body intersects bridge slab ${bridge.link.id}`;
    }
    // Closed-body floors are supported by their real footprint, not by an
    // unrelated heightmap voidMask or cliff projection below/above them.
    // The compiler still rejects bodies with water/structures/auto hydrology.
    if(closed){
      if(!footprint(p,r).every(stands))return 'unsupported terrain body footprint';
      return;
    }
    if(link) {
      const {t,u}=linkPosition(link,p.x,p.y);
      if(Math.abs(u)+r>link.width/2+EPS)return 'connector is too narrow for this footprint';
      if((t>=r&&link.length-t>=r)||footprint(p,r).every(f=>stands(f)&&(allowWater||!waterDepth(f))))return;
      return 'unsupported connector entrance';
    }
    // The ground-side half of a body may overlap an entrance at the same
    // height. The deck supports the other half over the water or the gap.
    for(const entry of links.values()){
      const {t,u}=linkPosition(entry,p.x,p.y);
      const end=t<entry.length/2?0:1;
      if(nearEnd(entry,p.x,p.y,r)&&Math.abs(u)+r<=entry.width/2+EPS
        && Math.abs(p.z-entry.endZ[end])<.06
        && footprint(p,r).every(f=>stands(f)&&(allowWater||!waterDepth(f))))return;
    }
    const step=cellMeters;
    const col=x=>Math.max(0,Math.min(width-1,Math.floor((x-origin[0])/step)));
    const row=y=>Math.max(0,Math.min(height-1,Math.floor((y-origin[1])/step)));
    for(let cy=row(p.y-r);cy<=row(p.y+r);cy++)for(let cx=col(p.x-r);cx<=col(p.x+r);cx++){
      if(!cte.voidMask[cy*width+cx])continue;
      const dx=p.x-(origin[0]+cx*step),dy=p.y-(origin[1]+cy*step);
      if(sq(dx-Math.max(0,Math.min(step,dx)))+sq(dy-Math.max(0,Math.min(step,dy)))<=sq(r+EPS)&&
        !(layered&&footprint(p,r).every(stands)))return 'footprint touches void';
    }
    if(!allowWater&&depthLimit!==undefined){
      if(waterDepth(p)>depthLimit+EPS)return 'water exceeds the walk depth';
      if(r>EPS)for(const area of deepAreas(p.x-r,p.y-r,p.x+r,p.y+r)){
        if(area.points.some((a,i)=>edgeDistance2(p,a,area.points[(i+1)%area.points.length])<sq(r-EPS)))
          return `footprint touches deep water ${area.id}`;
      }
    }
    for(const face of nearby) {
      const blockedWater=!allowWater&&depthLimit===undefined&&face.kind==='water'&&face.n.z>EPS;
      if(blockedWater||!ignoreSlope&&face.kind==='ground'&&face.n.z<MIN_NORMAL-EPS) {
        if(touches(p,r,face.vertices))return face.kind==='water'?`footprint touches water ${face.id}`:'footprint overlaps a steep triangle';
      }
    }
  }
  const canStand=(...args)=>!standIssue(...args);
  // Only somebody walking with a real body minds what is drawn past a hull. Whoever
  // is in it already, thrown there or from an old save, may go any way but deeper.
  const rims=createRims(packet,collision.removed);
  const rimmed=(f,r,bodyRadius,from)=>{
    const depth=rims.depth(f,Math.max(r,bodyRadius));
    if(depth>EPS)return !(from&&(depth<=rims.depth(from,Math.max(r,bodyRadius))+EPS||rims.leaves(from,f)));
    // A broad beast gives way by more, where there is ground beside it to give way to.
    const crowd=rims.crowds(f,bodyRadius);
    if(!crowd||from&&crowd[0]<=(rims.crowds(from,bodyRadius)?.[0]??0)+EPS)return false;
    const [much,x,y]=crowd,aside=surfaceAt(f.x+x*(much+.04),f.y+y*(much+.04),f.z+.3);
    // Between two of them each would only push it at the other.
    return !!aside&&!((rims.crowds(aside,bodyRadius)?.[0]??0)>much-.02)&&!rims.depth(aside,r)&&canStand(aside,r,undefined,true,undefined,false,{bodyHeight:1,bodyRadius:r});
  };
  // Held keys give a direction and no path. Where the next step would enter what
  // is drawn the body slides along it, or stands. `side`: the way it slid last.
  // Returns [x, y, side].
  function steer(f,dx,dy,r=.3,side=0){
    const long=Math.hypot(dx,dy);
    if(!f||!rims.count||long<EPS)return [dx,dy,0];
    const near=rims.depth(f,r),free=(x,y)=>[.04,.1,.22].every(reach=>{
      const to={x:f.x+x/long*reach,y:f.y+y/long*reach,z:f.z};
      return rims.depth(to,r)<=near+EPS||rims.leaves(f,to);
    });
    if(free(dx,dy))return [dx,dy,0];
    for(let turn=1;turn<=5;turn++)for(const way of side?[side]:[1,-1]){
      const a=way*turn*.262,c=Math.cos(a),s=Math.sin(a),x=dx*c-dy*s,y=dx*s+dy*c;
      if(free(x,y))return [x,y,way];
    }
    return [0,0,side];
  }
  // Exact stand results for immutable terrain: keyed by the physical support
  // point and body size, kept for this collision revision. Moving actors are
  // asked every time, and a bridge slab that a legacy save may back out of is
  // recomputed with its retreat point. Dynamic placements are never cached.
  const standTables=layered&&(cte.solidSceneryVersion||!placementIndex)?new Map():null;
  function standChecker(r,occupied,ignoreSlope,bodyHeight,bodyRadius){
    const body={bodyHeight,bodyRadius},edged=bodyHeight>0&&rims.count>0;
    if(!standTables)return (f,retreatFrom)=>canStand(f,r,occupied,ignoreSlope,undefined,false,{bodyHeight,bodyRadius,retreatFrom})&&
      !(edged&&rimmed(f,r,bodyRadius,retreatFrom));
    const name=r+'/'+Number(ignoreSlope)+'/'+bodyHeight+'/'+bodyRadius;
    let table=standTables.get(name);
    if(!table){
      if(standTables.size>=8)standTables.delete(standTables.keys().next().value);
      standTables.set(name,table={samples:new Map(),supports:new WeakMap()});
    }
    return (f,retreatFrom)=>{
      if(!f)return false;
      // The guide repeatedly visits identical immutable support objects.
      // Keep the dynamic occupancy/retreat test outside both caches.
      let state=table.supports.get(f);
      if(state===undefined){
        const key=f.x+','+f.y+','+f.z+','+f.triangleId+','+f.surfaceId+(f.clearance===undefined?'':'c');
        const samples=table.samples;
        state=samples.get(key);
        if(state===undefined){
          const issue=standIssue(f,r,undefined,ignoreSlope,undefined,false,body);
          state=!issue?1:issue.startsWith('body intersects bridge slab')?2:0;
          if(samples.size>=32768){
            // Evict in small batches, avoiding a new tombstone scan per probe.
            const oldest=samples.keys();
            for(let i=0;i<512;i++)samples.delete(oldest.next().value);
          }
          samples.set(key,state);
        }
        table.supports.set(f,state);
      }
      if(state===2&&standIssue(f,r,undefined,ignoreSlope,undefined,false,{bodyHeight,bodyRadius,retreatFrom}))return false;
      if(state&&edged&&rimmed(f,r,bodyRadius,retreatFrom))return false;
      return state!==0&&!occupied?.(f,r);
    };
  }

  function surfaceAt(x,y,ceiling=Infinity,surfaceId) {
    const p=collision.support(x,y,ceiling,f=>f.landable&&(surfaceId?f.surfaceId===surfaceId:f.kind!=='prop'));
    if(!p||!layered||!terrainFace(p))return p;
    return terrainSpans(x,y).findLast(s=>s.z<=ceiling+EPS&&(!surfaceId||s.surfaceId===surfaceId));
  }

  function matchesGoal(p,goal){
    if(goal.surfaceId&&goal.surfaceId!==p.surfaceId)return false;
    // Span ordinals cannot be compared across XY or persisted after edits.
    // At the actual goal XY compare its specified physical elevation.
    const closed=goal.kind==='terrainBody'||goal.spanId!==undefined||cte.terrainBodyIds?.includes(goal.surfaceId)||cte.volumeSurfaceId!==undefined&&goal.surfaceId===cte.volumeSurfaceId;
    return !(layered||closed)||!Number.isFinite(goal.z)||Math.abs(goal.z-p.z)<=.025;
  }

  // Reuse only a successful directed half-cell traversal on immutable
  // terrain. Never cache a path, occupancy, an actor, or a rejected walk.
  // A fresh stand check at every contact retains the same callback order,
  // including bridge retreat and a different occupant on the very next tick.
  const traversals=new Map();
  function walk(...args){
    const steps=walkSteps(...args);
    let result;
    do result=steps.next();while(!result.done);
    return result.value;
  }
  function* walkSteps(start,goal,r=0,{budget=Infinity,occupied,ignoreSlope=false,bodyHeight=0,bodyRadius=0,strictStart=false,completeOnly=false,valid=standChecker(r,occupied,ignoreSlope,bodyHeight,bodyRadius)}={},edgeKey) {
    const length=distance(start,goal);
    const result={point:start,cost:0,distance:0,complete:false};
    if(length<EPS){result.complete=valid(start)&&matchesGoal(start,goal);return result;}
    // An old save can already intersect a slab. Preserve its position and
    // support, then accept only movement which takes it out of the obstruction.
    if(!(strictStart?valid(start):canStand(start,r,occupied,ignoreSlope)))return result;
    let probes;
    if(edgeKey!==undefined){
      const prior=traversals.get(edgeKey),a=prior?.from;
      if(a&&a.x===start.x&&a.y===start.y&&a.z===start.z&&a.triangleId===start.triangleId&&
        a.id===start.id&&a.surfaceId===start.surfaceId&&prior.x===goal.x&&prior.y===goal.y&&
        prior.r===r&&prior.bodyHeight===bodyHeight&&prior.bodyRadius===bodyRadius){
        let head=start;
        for(let i=0;i<prior.probes.length;i+=2){
          const end=prior.probes[i+1];
          if(!valid(prior.probes[i],head)||!valid(end,head))return result;
          head=end;
        }
        return {point:head,cost:prior.cost,distance:prior.distance,complete:true,replayed:true};
      }
      probes=[];
    }
    const cuts=[0,1];
    for(let i=1,n=Math.ceil(length/CONTACT_STEP);i<n;i++)cuts.push(i/n);
    const left=Math.min(start.x,goal.x),right=Math.max(start.x,goal.x);
    const top=Math.min(start.y,goal.y),bottom=Math.max(start.y,goal.y);
    const advance={x:goal.x-start.x,y:goal.y-start.y};
    function closest(p) {
      const t=((p.x-start.x)*advance.x+(p.y-start.y)*advance.y)/sq(length);
      if(t>EPS&&t<1-EPS)cuts.push(t);
    }
    // An unrelated layer outside the full reachable support/body envelope
    // cannot contribute a walking contact interval. Keep all connector,
    // scenery and water checks unchanged.
    const zReach=Math.max(maxGrade,linkGrade)*(length+Math.max(r,bodyRadius))+.025+(links.size?.12:0);
    let work=0;
    for(const face of collision.faces(left-r,top-r,right+r,bottom+r,start,advance,r)) {
      if(length>1&&!(++work%128))yield;
      if(face.min.x>right+r||face.max.x<left-r||face.min.y>bottom+r||face.max.y<top-r)continue;
      if(layered&&!ignoreSlope&&terrainFace(face)&&
        (face.min.z>start.z+zReach+(bodyHeight||1.75)||face.max.z<start.z-zReach))continue;
      if(!face.landable&&(face.kind!=='water'||depthLimit!==undefined)&&!scenery?.(face))continue;
      for(let i=0;i<3;i++){
        const t=face.planarEdges&(1<<i)?undefined:edgeCut(start,goal,face.vertices[i],face.vertices[(i+1)%3]);
        if(t!==undefined)cuts.push(t);
        if(r&&(face.kind==='water'||face.kind==='prop'||face.n.z<MIN_NORMAL-EPS))closest(face.vertices[i]);
      }
    }
    if(depthLimit!==undefined)for(const area of deepAreas(left-r,top-r,right+r,bottom+r))
      footprintCuts(cuts,start,goal,area.points,r);
    if(bodyHeight>0)for(const bridge of bridges)footprintCuts(cuts,start,goal,bridge.rim,Math.max(r,bodyRadius));
    for(const edge of cliffEdges){
      const t=edgeCut(start,goal,...edge.points);
      if(t!==undefined)cuts.push(t);
      if(r)edge.points.forEach(closest);
    }
    for(const prop of cte.solidSceneryVersion?[]:props.queryBounds(left-r,top-r,right+r,bottom+r)){
      if(!prop.blocksMovement)continue;
      if(prop.blockingHeights&&prop.foundations){
        for(const ring of prop.foundations)footprintCuts(cuts,start,goal,ring,r);
      }else if(r)closest(prop);
    }
    cuts.sort((a,b)=>a-b);
    const dx=(goal.x-start.x)/length,dy=(goal.y-start.y)/length;
    let lo=0;
    work=0;
    for(let i=1;i<cuts.length;i++){
      const hi=cuts[i];
      if(length>1&&!(++work%12))yield;
      if(hi-lo<EPS)continue;
      const mid=lerp(start,goal,(lo+hi)/2),head=result.point;
      const face=nextSurface(head,mid.x,mid.y,r+.04);
      if(face&&face.surfaceId===head.surfaceId&&face.kind==='ground') {
        // Same surface ID can exist on both sides of a split vertex.
        const here=head.surfaceId===cte.volumeSurfaceId?nextSurface(head,head.x+dx*EPS*10,head.y+dy*EPS*10):
          named(head.x+dx*EPS*10,head.y+dy*EPS*10,head.surfaceId);
        if(here&&Math.abs(here.z-head.z)>.004)break;
      }
      const link=links.get(face?.surfaceId);
      const grade=link?.kind==='stairs'
        ? (link.endZ[1]-link.endZ[0])/link.length*(dx*link.dir[0]+dy*link.dir[1])
        : face?-(face.normal.x*dx+face.normal.y*dy)/face.normal.z:0;
      const rate=ignoreSlope?1:slopeCost(grade);
      const cap=Math.min(hi,lo+Math.max(0,budget-result.cost)/(length*rate));
      if(cap-lo<EPS)break;
      const at=t=>{
        const p=lerp(start,goal,t);
        return nextSurface(head,p.x,p.y,r+.04);
      };
      // The middle catches a water pocket or a thin unsupported interval
      // even if its exit happens to be valid.
      const m=(lo+cap)/2, middle=cap===hi?face:at(m), end=at(cap);
      let point=end,t=cap;
      if(!valid(middle,head)||!valid(end,head)){
        // A graph edge is all-or-nothing. Only actual locomotion needs
        // the 15-step search for the furthest partial contact position.
        if(completeOnly)return result;
        let l=lo,h=cap;
        if(!valid(middle,head))h=m;else l=m;
        point=l===lo?head:middle;t=l;
        for(let i=0;i<15;i++){
          const test=(l+h)/2,p=at(test);
          if(valid(p,head)){l=test;t=test;point=p;}else h=test;
        }
      }
      if(probes)probes.push(middle,end);
      if(point){
        result.point=point;
        result.cost+=(t-lo)*length*rate;
        result.distance=t*length;
      }
      if(t<hi-EPS)break;
      lo=hi;
    }
    result.complete=result.distance>=length-EPS&&matchesGoal(result.point,goal);
    if(result.complete&&probes&&probes.length<=32){
      if(traversals.size>=1536)traversals.delete(traversals.keys().next().value);
      traversals.set(edgeKey,{from:start,x:goal.x,y:goal.y,r,bodyHeight,bodyRadius,probes,cost:result.cost,distance:result.distance});
    }
    return result;
  }

  const step=cellMeters/2;
  const index=p=>[Math.floor((p.x-origin[0])/step),Math.floor((p.y-origin[1])/step)];
  const id=(x,y,s)=>`${x},${y}:${s}`;
  const anchors=new Map();
  for(const link of links.values()){
    const count=Math.ceil(link.length/(step*.8));
    for(let i=-1;i<=count+1;i++){
      const t=i<0?-.12:i>count?link.length+.12:link.length*i/count;
      const x=link.start[0]+t*link.dir[0],y=link.start[1]+t*link.dir[1];
      const p=surfaceAt(x,y,Infinity,i<0||i>count?terrainSurfaceId:link.id);
      if(!p)continue;
      const key=index(p).join(',');
      if(!anchors.has(key))anchors.set(key,[]);
      anchors.get(key).push({p,key:link.id+'/'+i});
    }
  }
  const adjacent=[[0,0],[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];

  // Layered pursuit guide. A straight-line estimate points a bounded search at
  // the spot above or below its goal. This is the walking distance to the goal
  // over an optimistic static graph: the supports at every half-cell centre
  // that this body can stand on, joined wherever their heights are within
  // walking reach. It only orders the search and names the nearest partial
  // end; every returned edge is still validated by the real walk. Supports and
  // stand results are immutable terrain facts, so they are kept; one flood is
  // kept per goal and resumed, never restarted, by later searches.
  const nodeSupports=new Map(),guides=new Map(),columns=width*2,rows=height*2;
  const guideGrade=Math.max(maxGrade,linkGrade);
  function supportsAt(col,row){
    const key=row*columns+col;
    let list=nodeSupports.get(key);
    if(list)return list;
    const x=origin[0]+(col+.5)*step,y=origin[1]+(row+.5)*step;
    list=terrainSpans(x,y).filter(walkable);
    for(const link of links.values()){
      const {t,u}=linkPosition(link,x,y);
      const deck=t>=0&&t<=link.length&&Math.abs(u)<=link.width/2&&named(x,y,link.id);
      if(deck)list=[...list,deck];
    }
    if(nodeSupports.size>=131072)nodeSupports.clear();
    nodeSupports.set(key,list);
    return list;
  }
  function createGuide(goal,stands){
    const dist=new Map(),heap=[],slot=(col,row,k)=>(row*columns+col)*16+k;
    const push=(d,id)=>{
      let i=heap.length;heap.push([d,id]);
      while(i>0){const up=(i-1)>>1;if(heap[up][0]<=d)break;[heap[i],heap[up]]=[heap[up],heap[i]];i=up;}
    };
    const pop=()=>{
      const top=heap[0],last=heap.pop();
      if(heap.length){
        heap[0]=last;
        for(let i=0;;){
          const l=2*i+1,r=l+1;let m=i;
          if(l<heap.length&&heap[l][0]<heap[m][0])m=l;
          if(r<heap.length&&heap[r][0]<heap[m][0])m=r;
          if(m===i)break;
          [heap[i],heap[m]]=[heap[m],heap[i]];i=m;
        }
      }
      return top;
    };
    // Supports of the 3x3 node block around p that p's own support can join.
    const around=(p,visit)=>{
      const [pc,pr]=index(p);
      for(let row=Math.max(0,pr-1);row<=Math.min(rows-1,pr+1);row++)for(let col=Math.max(0,pc-1);col<=Math.min(columns-1,pc+1);col++){
        const d=Math.hypot(origin[0]+(col+.5)*step-p.x,origin[1]+(row+.5)*step-p.y);
        supportsAt(col,row).forEach((q,k)=>{if(k<16&&Math.abs(q.z-p.z)<=guideGrade*d+.145)visit(slot(col,row,k),d,q);});
      }
    };
    around(goal,(id,d,q)=>{if(stands(q)&&d<(dist.get(id)??Infinity)){dist.set(id,d);push(d,id);}});
    let settled=0,frontier=0;
    const remaining=p=>{
      let best;
      around(p,(id,d)=>{const v=dist.get(id);if(v!==undefined&&v<=frontier&&(best===undefined||v+d<best))best=v+d;});
      return best;
    };
    // Flood until the asking position is covered with some slack for detours.
    function* extend(from,limit=400000){
      let bound=Infinity,count=0;
      const known=remaining(from);
      if(known!==undefined)bound=known*1.25+6;
      // Each request can advance the shared frontier by one bounded slice.
      // A yielded request must not permanently cap the next one.
      while(heap.length&&frontier<=bound&&count<limit&&settled<400000){
        const [d,id]=pop();
        if(d>dist.get(id))continue;
        frontier=d;settled++;
        const node=Math.floor(id/16),col=node%columns,row=Math.floor(node/columns),a=supportsAt(col,row)[id%16];
        for(let i=1;i<adjacent.length;i++){
          const x=col+adjacent[i][0],y=row+adjacent[i][1];
          if(x<0||x>=columns||y<0||y>=rows)continue;
          const span=i>4?step*Math.SQRT2:step,list=supportsAt(x,y);
          for(let k=0;k<list.length&&k<16;k++){
            // The actor walks from b towards the goal through a.
            const b=list[k],dz=a.z-b.z;
            if(Math.abs(dz)>guideGrade*span+.145)continue;
            const next=slot(x,y,k),prior=dist.get(next)??Infinity;
            if(d+span>=prior)continue;
            const value=d+span*slopeCost(dz/span);
            if(value>=prior||!stands(b))continue;
            dist.set(next,value);push(value,next);
          }
        }
        if(bound===Infinity&&!(settled&63)){
          const reach=remaining(from);
          if(reach!==undefined)bound=reach*1.25+6;
        }
        // The engine accounts time at generator boundaries. A cold 256-node
        // batch could consume several frames before the shared 4 ms check.
        if(!(++count%8))yield;
      }
      if(!heap.length)frontier=Infinity;
    }
    // Whether p's own support is a node of this graph. Only then can a
    // finished flood that never reached p prove that p cannot walk here.
    const represented=p=>{let found=false;around(p,(id,d,q)=>{if(!found&&d<=step&&stands(q))found=true;});return found;};
    // An exhausted reverse flood proves exclusion for another destination
    // only when ALL its possible seeds belong to the old flood. Never use
    // its distances to route to that different destination.
    function excludes(start,other){
      if(heap.length||remaining(start)!==undefined||!represented(start))return false;
      let any=false,outside=false;
      around(other,(id,d,q)=>{if(stands(q)){any=true;if(!dist.has(id))outside=true;}});
      return any&&!outside;
    }
    return {remaining,extend,represented,excludes,exhausted:()=>!heap.length,stats:()=>({settled,frontier,exhausted:!heap.length})};
  }
  function* guideSteps(start,goal,r,ignoreSlope,bodyHeight,bodyRadius,diagnostics,limit){
    const profile=[r,Number(ignoreSlope),bodyHeight,bodyRadius].join('/');
    const name=[goal.x,goal.y,goal.z,goal.surfaceId,profile].join('/');
    let guide=guides.get(name);
    if(diagnostics)diagnostics.cache=guide?'goal':'cold';
    if(!guide){
      for(const previous of guides.values()){
        if(previous.profile===profile&&previous.excludes(start,goal)){
          if(diagnostics){diagnostics.cache='component';diagnostics.expanded=0;}
          return previous;
        }
      }
      if(guides.size>=6)guides.delete(guides.keys().next().value);
      guides.set(name,guide=createGuide(goal,standChecker(r,undefined,ignoreSlope,bodyHeight,bodyRadius)));
      guide.profile=profile;
    }
    const before=diagnostics&&guide.stats().settled;
    yield* guide.extend(start,limit);
    if(diagnostics)diagnostics.expanded=guide.stats().settled-before;
    return guide;
  }
  // Authoring may rank already-walkable edges or probe terrain for grading.
  // Custom costs in walking metres must be at least the XY distance.
  function* routeSteps(start,goal,r,{searchRadius=Infinity,occupied,ignoreSlope=false,edgeCost,maxVisited=Infinity,allowPartial=false,bodyHeight=0,bodyRadius=0,guide:guided=false,guideLimit,turnDistance=Infinity,maxCost=Infinity,diagnostics}={}) {
    const valid=standChecker(r,occupied,ignoreSlope,bodyHeight,bodyRadius);
    if(!canStand(start,r,occupied,ignoreSlope)||!valid(goal))return {points:[],cost:Infinity};
    // A static search without connectors keeps the X3 rule that its origin
    // must itself be a valid stand; play (moving occupancy) keeps the legacy
    // origin so an old save can walk out of an obstruction.
    const walkOptions={occupied,ignoreSlope,bodyHeight,bodyRadius,valid,strictStart:layered&&!occupied&&!placementIndex&&!links.size,completeOnly:layered};
    // The span prefilter below reasons about terrain supports only. A deck,
    // stair or ramp can end an edge on a support it does not list, so it is
    // used only where no connector is within reach of either end.
    const linkReach=Math.max(r,bodyRadius)+cellMeters+.5;
    const linkFree=q=>!links.has(q.surfaceId)&&cte.links.every(link=>{
      const {t,u}=linkPosition(link,q.x,q.y);
      return t<-linkReach||t>link.length+linkReach||Math.abs(u)>link.width/2+linkReach;
    });
    if(diagnostics)Object.assign(diagnostics,{visited:0,edges:0,rejectedEndpoints:0,dominatedEdges:0});
    const direct=yield* walkSteps(start,goal,r,walkOptions);
    if(direct.complete&&!edgeCost)return {points:[goal],cost:direct.cost};
    // Out of ground that the picture shuts in there is the one way; the search goes on from as far as it is walked.
    const out=bodyHeight>0&&rims.wayOut(start);
    if(out&&!rims.wayOut(goal)){
      const points=[];
      let at=start,cost=0;
      for(const [x,y] of out){
        const leg=yield* walkSteps(at,{x,y},r,walkOptions);
        if(!leg.complete)break;
        points.push(at=leg.point);cost+=leg.cost;
      }
      if(points.length){
        const rest=yield* routeSteps(at,goal,r,arguments[3]);
        return {...rest,points:rest.points.length?[...points,...rest.points]:[],cost:cost+rest.cost};
      }
    }
    if(guided)yield;
    const from=index(start),to=index(goal);
    // Only a layered, static-terrain pursuit asks for the guide. A support the
    // flood has not reached keeps the straight-line estimate and is never the
    // preferred partial end.
    const guide=guided&&layered&&standTables&&!edgeCost&&Number.isFinite(goal.z)?yield* guideSteps(start,goal,r,ignoreSlope,bodyHeight,bodyRadius,diagnostics,guideLimit):null;
    if(diagnostics&&guide)diagnostics.guide=guide.stats();
    if(guideLimit&&guide&&!guide.exhausted()&&guide.remaining(start)===undefined)
      return {points:[],cost:Infinity,limited:true};
    // The guide is an optimistic superset of every walk. Once its flood has
    // run out, it holds the whole walkable component around the goal; a start
    // on that graph which it never reached is on another component. Report it
    // now instead of spending the bounded search to rediscover it.
    if(guide?.exhausted()&&guide.remaining(start)===undefined&&guide.represented(start))
      return {points:[],cost:Infinity,unreachable:true};
    // The guide is slightly over-weighted: on level ground every shortest
    // grid path ties, and an exact estimate would spend the whole bounded
    // budget widening that tie instead of advancing. Cost of this: a guided
    // pursuit path may be up to 10% longer than the optimum.
    const ahead=p=>{const v=guide?.remaining(p);return v===undefined?distance(p,goal):v*1.1;};
    const entry={p:start,col:from[0],row:from[1],cost:0,estimate:ahead(start),key:'start'};
    const open=[entry],best=new Map([[entry.key,0]]);
    const costOf=(start,segment,previous)=>edgeCost?.(start,segment.point,segment,previous)??segment.cost;
    let reached=direct.complete?{p:goal,prev:entry,cost:costOf(start,direct)}:undefined,visited=0,limited=false;
    const remainingDistance=p=>guide?guide.remaining(p)??Infinity:layered&&Number.isFinite(goal.z)?Math.hypot(distance(p,goal),p.z-goal.z):distance(p,goal);
    const initialDistance=remainingDistance(start);
    let closest=entry,remaining=initialDistance;
    while(open.length){
      open.sort((a,b)=>b.estimate-a.estimate);
      const node=open.pop(),{p,col,row,cost}=node;
      if(cost>best.get(node.key)+EPS)continue;
      if(reached&&node.estimate>=reached.cost-EPS)break;
      const left=remainingDistance(p);
      if(left<remaining-EPS){closest=node;remaining=left;}
      // A motor can spend only this turn's remaining movement. Keep a
      // validated prefix beyond that reach when pursuing a distant target.
      // Uninformed detours retain the full search budget. The AI already
      // resumes partial segments if it has movement left after smoothing.
      if(guide&&allowPartial&&closest===node&&left>turnDistance&&
        cost>turnDistance*1.5+2&&left+step<initialDistance){limited=true;break;}
      if(visited++>=maxVisited){limited=true;break;}
      if(diagnostics)diagnostics.visited=visited;
      if(col===to[0]&&row===to[1]&&(layered||p.surfaceId===goal.surfaceId)){
        const final=walk(p,goal,r,walkOptions);
        if(final.complete){
          const value=cost+costOf(p,final,node.prev?.p);
          if(!reached||value<reached.cost)reached={p:goal,prev:node,cost:value};
          if(!edgeCost)break;
        }
      }
      // An empty or dominated support set is just a span lookup and a
      // cost bound. Batch these prefilters within one 3x3 expansion. Keep
      // a scheduling boundary at most two nearby queries apart.
      let queried=false,checks=0;
      const terrainOnly=layered&&!ignoreSlope&&(!links.size||linkFree(p));
      for(const [ox,oy] of adjacent){
        const x=col+ox,y=row+oy;
        if(x<0||x>=width*2||y<0||y>=height*2)continue;
        const options=[{p:{x:origin[0]+(x+.5)*step,y:origin[1]+(y+.5)*step}},...anchors.get([x,y].join(','))??[]];
        for(const option of options){
          if(distance(start,option.p)>searchRadius||distance(p,option.p)<EPS)continue;
          // A way this long is no answer; no step costs less than its own length.
          if(cost+distance(p,option.p)+distance(option.p,goal)>maxCost+EPS)continue;
          if(diagnostics)diagnostics.edges++;
          if(terrainOnly&&!option.key&&(!links.size||linkFree(option.p))){
            const reach=maxGrade*distance(p,option.p)+.025;
            const candidates=supportsAt(x,y).filter(q=>terrainFace(q)&&Math.abs(q.z-p.z)<=reach);
            if(!candidates.length){if(diagnostics)diagnostics.rejectedEndpoints++;continue;}
            // A real edge costs at least its horizontal distance. If every
            // physically reachable destination span already has an equal
            // or cheaper path, expensive walk validation cannot improve it.
            const lower=cost+distance(p,option.p);
            if(candidates.every(q=>lower>=(best.get(id(x,y,q.spanId??q.surfaceId))??Infinity)-EPS)){
              if(diagnostics)diagnostics.dominatedEdges++;continue;
            }
            // The edge must end on one of these supports. Terrain validity
            // is exact and shared; moving occupancy is asked afresh.
            if(standTables&&!candidates.some(q=>valid(q,p))){
              if(diagnostics)diagnostics.rejectedEndpoints++;
              queried=true;if(++checks%2===0)yield;continue;
            }
          }
          // Only internal lattice nodes on the immutable guide. Authored
          // anchors and the real start/final goal always take the full walk.
          const edge=guide&&terrainOnly&&!option.key&&node!==entry?
            (row*columns+col)*9+(oy+1)*3+ox+1:undefined;
          const segment=yield* walkSteps(p,option.p,r,walkOptions,edge);
          if(!segment.replayed){queried=true;if(++checks%2===0)yield;}
          if(!segment.complete)continue;
          const value=cost+costOf(p,segment,node.prev?.p),q=segment.point,key=option.key??id(x,y,q.spanId??q.surfaceId);
          if(value>=(best.get(key)??Infinity)-EPS)continue;
          best.set(key,value);
          open.push({p:q,col:x,row:y,cost:value,estimate:value+ahead(q),prev:node,key});
        }
      }
      if(terrainOnly&&!queried||checks%2)yield;
    }
    const partial=!reached&&limited&&allowPartial&&closest!==entry;
    if(partial)reached=closest;
    if(!reached)return {points:[],cost:Infinity,...(limited&&{limited})};
    const points=[];
    for(let node=reached;node.prev;node=node.prev)points.unshift(node.p);
    return {points,cost:reached.cost,...(limited&&{limited}),...(partial&&{partial:true})};
  }
  function route(...args){
    const steps=routeSteps(...args);
    let next=steps.next();
    while(!next.done)next=steps.next();
    return next.value;
  }
  const withinPlay=(p,r)=>containsFootprint(bounds,p,r);
  function sceneryChanged(){
    // These bounded, lazy lookups also contain negative answers and reverse flood costs.
    if(!collision.columnIdentity){spanCache.clear();priorSpans=undefined;spanCount=0;}
    standTables?.clear();traversals.clear();nodeSupports.clear();guides.clear();
  }
  /** The tide has come to another level: every remembered foothold is asked again. */
  function setSea(level){if(level===seaLevel)return false;seaLevel=level;sceneryChanged();return true;}
  return {sceneryChanged,setSea,get seaLevel(){return seaLevel;},surfaceAt,supportNear:nextSurface,waterDepth,waterDepthLimit:depthLimit,footprint,standIssue,canStand,steer,walk,walkSteps,route,routeSteps,bridgeEntrance,
    volumeSurfaceId:cte.volumeSurfaceId,embedded,playBounds:bounds,terrainBounds,hasExterior,withinPlay,cliffAt:id=>cliffById.get(id)};
}
