import {area, edgeAt, faceAt, refAt, referenceIndex, seedIndex, segmentRange, waterCells, waterHalfRefs, wetPolygon} from './water.mjs';
import {collectWaterShore,polishFlowBoundary} from './flow-boundary.mjs';

const EPS=1e-7, MIN_DROP=.12;
// A map made of many chapters (`source.world`) holds as many waters as they do together.
let MAX_POOL_FACES=4096, MAX_BASINS=32, MAX_TRACE=16384;
const allow=world=>{[MAX_POOL_FACES,MAX_BASINS,MAX_TRACE]=world?[200000,96,400000]:[4096,32,16384];};
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const length=p=>Math.hypot(...p);
const unit=p=>{const n=length(p);return n>EPS?p.map(v=>v/n):[0,0];};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const middle=([a,b])=>(a+b)/2;
const center=points=>[0,1,2].map(k=>points.reduce((sum,p)=>sum+p[k],0)/points.length);
const forward=([lo,hi])=>[1-hi,1-lo];
const intersect=(a,b)=>{
  if(!a||!b)return;
  const lo=Math.max(a[0],b[0]),hi=Math.min(a[1],b[1]);
  if(hi-lo>EPS)return [lo,hi];
};

export const autoHydrology = source=>source.hydrology?.mode==='auto';

/* Intersection with a linear positive condition along an edge. Endpoints
 * on the waterline have no width by themselves. */
function positive(a,b) {
  return segmentRange([0,0,-a],[0,0,-b],0);
}

function clipPolygon(points,value) {
  const result=[];
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length],u=value(a),v=value(b);
    if(u>=-EPS)result.push(a);
    if((u>EPS&&v< -EPS)||(u< -EPS&&v>EPS))result.push(mix(a,b,u/(u-v)));
  }
  return result;
}

function hull(points) {
  const sorted=points.toSorted((a,b)=>a[0]-b[0]||a[1]-b[1]||b[2]-a[2]);
  const unique=sorted.filter((p,i)=>!i||length(delta(p,sorted[i-1]))>EPS);
  const chain=rows=>{
    const side=[];
    for(const p of rows){
      while(side.length>1&&cross(delta(side.at(-1),side.at(-2)),delta(p,side.at(-2)))<=EPS)side.pop();
      side.push(p);
    }
    return side.slice(0,-1);
  };
  return [...chain(unique),...chain(unique.toReversed())];
}

// Keep the first upstream surface at a confluence and tessellate only the
// exposed part of any joining ribbon. Both pieces remain in one ground face.
function difference(points,mask) {
  const parts=[];
  for(let i=0;points.length&&i<mask.length;i++){
    const a=mask[i],dir=delta(mask[(i+1)%mask.length],a);
    const side=p=>cross(dir,delta(p,a));
    const outside=clipPolygon(points,p=>-side(p));
    if(area(outside)>EPS)parts.push(outside);
    points=clipPolygon(points,side);
  }
  return parts;
}

function buildGraph(geometry) {
  const faces=new Map(),flatRoutes=new Map();
  function face(index) {
    if(index<0||!faceAt(geometry,index))return;
    if(faces.has(index))return faces.get(index);
    const points=faceAt(geometry,index),[a,b,c]=points;
    const u=delta(b,a),v=delta(c,a),s=b[2]-a[2],t=c[2]-a[2],d=cross(u,v);
    const gradient=[(u[1]*t-v[1]*s)/d,(v[0]*s-u[0]*t)/d];
    const edges=points.map((p,i)=>{
      const q=points[(i+1)%3],along=delta(q,p),size=length(along);
      return {...edgeAt(geometry,index,i),a:p,b:q,i,along,size,
        normal:[along[1]/size,-along[0]/size],low:Math.min(p[2],q[2])};
    });
    const info={points,edges,gradient,grade:length(gradient),mid:center(points)};
    faces.set(index,info);
    return info;
  }
  const bed=(index,p)=>{const {points:[a],gradient}=face(index);return a[2]-dot(gradient,delta(p,a));};
  function descending(edge) {
    if(edge.index<0)return [0,1];
    if(!edge.cliff)return;
    const down=face(edge.index).edges[edge.side];
    return positive(edge.a[2]-down.b[2],edge.b[2]-down.a[2]);
  }
  function flatExit(start) {
    if(flatRoutes.has(start))return flatRoutes.get(start);
    const queue=[start],visited=new Set(queue),exits=[];
    for(let i=0;i<queue.length;i++){
      const index=queue[i];
      for(const edge of face(index).edges){
        const next=face(edge.index);
        if(!next||edge.cliff&&descending(edge)||next.grade>EPS&&dot(next.gradient,edge.normal)>EPS){
          exits.push([index,edge.i]);continue;
        }
        if(!edge.cliff&&next.grade<=EPS&&!visited.has(edge.index)){
          visited.add(edge.index);queue.push(edge.index);
        }
      }
    }
    for(const index of queue)flatRoutes.set(index,undefined);
    const walk=[];
    for(const [index,edge] of exits)if(flatRoutes.get(index)===undefined){
      flatRoutes.set(index,edge);walk.push(index);
    }
    for(let i=0;i<walk.length;i++)for(const edge of face(walk[i]).edges){
      if(edge.cliff||!visited.has(edge.index)||flatRoutes.get(edge.index)!==undefined)continue;
      flatRoutes.set(edge.index,edge.side);walk.push(edge.index);
    }
    return flatRoutes.get(start);
  }
  return {face,bed,descending,flatExit};
}

function initialSeed(geometry,row,refs) {
  if(row.seed)return row.seed;
  for(const index of refs){
    const polygon=wetPolygon(faceAt(geometry,index),row.level);
    if(polygon.length){
      const [x,y]=center(polygon);
      return {x,y,triangle:refAt(geometry,index)};
    }
  }
}

function lowerBound(edge,level) {
  return segmentRange(edge.a,edge.b,level);
}

function opening(graph,info,edge,range,anchored) {
  const next=graph.face(edge.index);
  if(!next||edge.cliff)return intersect(range,graph.descending(edge));
  const away=dot(next.gradient,edge.normal),outward=dot(info.gradient,edge.normal);
  // A continuous sill has an uphill (or level) wet side and a downhill
  // receiving side. Also retain a revised authoring shore where a lower
  // channel is now joined by a shallow approach to the sill.
  if(away*edge.size<MIN_DROP*.42||outward>EPS&&(!anchored||outward>away*.42))return;
  return range;
}

function wetMembership(geometry,graph,row,start,anchor,anchors,owners,report,draining) {
  const visited=new Set([start]),queue=[start],distance=new Map([[start,0]]),candidates=[];
  const enabled=row.autoFlow!==false;
  for(let i=0;i<queue.length;i++){
    const index=queue[i],info=graph.face(index);
    for(const edge of info.edges){
      const range=lowerBound(edge,row.level);
      if(!range)continue;
      const next=edge.index;
      const other=owners.get(next)??anchors.get(next);
      const locked=other&&other.id!==row.id;
      let spill;
      let sharedWet;
      if(locked&&!edge.cliff){
        const down=graph.face(next).edges[edge.side],wet=lowerBound(down,other.level);
        sharedWet=wet&&intersect(range,forward(wet));
      }
      if(enabled&&(!anchor.has(next)||edge.cliff||locked)){
        spill=opening(graph,info,edge,range,anchor.has(index)&&!anchor.has(next));
        if(!spill&&sharedWet&&other.level<row.level-EPS&&dot(graph.face(next).gradient,edge.normal)>EPS)spill=range;
      }
      if(spill)candidates.push({index,edge,range:spill,distance:distance.get(index)});
      if(locked){
        if(!spill&&sharedWet&&Math.abs(row.level-other.level)>EPS)
          report(row.id,'level-conflict',`수역 ${other.id}와 수위가 겹칩니다. 수위나 시작점을 조정하세요.`);
        continue;
      }
      if(visited.has(next)||spill||edge.cliff||next<0||draining?.has(next)||
        (!enabled||row.bounded)&&!anchor.has(next)||!wetPolygon(faceAt(geometry,next),row.level).length)continue; // bounded: its shore was settled on the map it came from
      distance.set(next,anchor.has(next)?0:distance.get(index)+1);
      visited.add(next);queue.push(next);
    }
  }
  if(!draining&&enabled){
    // A corner of a lowered rim can wet a side entrance ahead of the other
    // seed-front edges. Follow the earliest genuine saddle's downhill spans
    // and fence their receiving triangles off from horizontal basin fill.
    const saddle=candidates.filter(({edge,distance})=>!edge.cliff&&edge.index>=0&&
      visited.has(edge.index)&&distance<=6&&anchor.size>4);
    if(saddle.length){
      const first=saddle.reduce((depth,s)=>Math.min(depth,s.distance),Infinity);
      const downstream=receivingFaces(graph,saddle.filter(s=>s.distance<=first+1),anchor);
      if(downstream.size)return wetMembership(geometry,graph,row,start,anchor,anchors,owners,report,downstream);
    }
  }
  if(visited.size-anchor.size>MAX_POOL_FACES)report(row.id,'basin-expansion',
    '수역이 크게 넓어졌습니다. 수위와 시작점을 확인하세요.');
  return {visited,segments:candidates.filter(({edge})=>!visited.has(edge.index))};
}

function basinRow(geometry,row,seed,indices) {
  const halves=[...indices].sort((a,b)=>a-b).map(index=>refAt(geometry,index));
  return {...row,seed,halves,cells:waterCells(halves)};
}

function capturedPool(geometry,graph,index,upper,owners,report) {
  const info=graph.face(index),{mid,points}=info;
  // An interior point of the actual receiving face, close to its lowest
  // corner but not on a fan boundary.
  const low=points.reduce((a,b)=>a[2]<=b[2]?a:b);
  const [x,y,z]=mix(low,mid,.045);
  const guess=Math.min(z+.5,upper.level-.015);
  if(guess-z<.065)return;
  const levelFill=level=>{
    const indices=new Set([index]),queue=[index];
    let open=false;
    for(let i=0;i<queue.length;i++){
      if(queue.length>MAX_POOL_FACES)return {open:true,capped:true};
      for(const edge of graph.face(queue[i]).edges){
        const range=lowerBound(edge,level);
        if(!range)continue;
        if(edge.index<0||edge.cliff&&intersect(range,graph.descending(edge))){open=true;continue;}
        if(edge.cliff)continue;
        if(owners.has(edge.index)){open=true;continue;}
        if(indices.has(edge.index)||!wetPolygon(faceAt(geometry,edge.index),level).length)continue;
        indices.add(edge.index);queue.push(edge.index);
      }
    }
    return {open,indices};
  };
  let level=guess,filled=levelFill(level);
  if(filled.capped)report(upper.id,'pool-area-limit','물받이 계산 면적 한계에 도달했습니다. 수위 또는 유출구를 확인하세요.');
  if(filled.open){
    let lo=z+.065,hi=guess;
    const bottom=levelFill(lo);
    if(bottom.open)return;
    level=lo;filled=bottom;
    for(let i=0;i<9;i++){
      const at=(lo+hi)/2,test=levelFill(at);
      if(test.open)hi=at;else{lo=at;level=at;filled=test;}
    }
  }
  let size=0;
  for(const n of filled.indices)size+=area(wetPolygon(faceAt(geometry,n),level));
  if(size<geometry.grid.cellMeters**2*.12)return;
  return basinRow(geometry,{level,flow:[0,0],autoBasin:{from:upper.id}},
    {x,y,triangle:refAt(geometry,index)},filled.indices);
}

function groupOutlets(rows) {
  const groups=[],touch=new Map();
  // Positive-depth joins share the lip. A ridge just touching the waterline
  // splits the outlet even though its two clipped intervals share an XY.
  for(const segment of rows){
    const {edge,range}=segment;
    const ends=range.map(t=>mix(edge.a,edge.b,t));
    const key=p=>p.slice(0,2).map(v=>v.toFixed(7)).join(',');
    const keys=ends.filter(p=>segment.upperZ-p[2]>EPS).map(key);
    const near=[...new Set(keys.flatMap(k=>touch.get(k)??[]))];
    const group=near[0]??{segments:[],keys:new Set()};
    if(!near.length)groups.push(group);
    for(const other of near.slice(1)){
      group.segments.push(...other.segments);
      for(const k of other.keys)group.keys.add(k);
      groups.splice(groups.indexOf(other),1);
    }
    group.segments.push({...segment,ends});
    for(const k of keys)group.keys.add(k);
    for(const k of group.keys)touch.set(k,group);
  }
  return groups;
}

// Transport the wet span across a single, planar terrain triangle along its
// actual downhill vector. Linear back-projection partitions an incoming
// width between its downstream edges rather than selecting one cell centre.
function routeSpan(info,inlet,range,dir,only) {
  const divisor=cross(inlet.along,dir);
  const routes=[];
  for(const edge of info.edges){
    if(edge.i===inlet.i||only!==undefined&&edge.i!==only||dot(dir,edge.normal)<=EPS)continue;
    if(Math.abs(divisor)<=EPS)continue;
    const back=p=>cross(delta(p,inlet.a),dir)/divisor;
    const a=back(edge.a),b=back(edge.b);
    if(Math.abs(a-b)<=EPS)continue;
    const span=intersect([0,1],[(range[0]-a)/(b-a),(range[1]-a)/(b-a)].sort((u,v)=>u-v));
    if(span)routes.push({edge,range:span});
  }
  return routes;
}

function receivingFaces(graph,outlets,anchor) {
  const receivers=new Set(),seen=new Set(),queue=outlets.map(({edge,range})=>({edge,range,steps:0}));
  for(let i=0;i<queue.length&&i<1024;i++){
    const {edge,range,steps}=queue[i];
    if(edge.index<0||anchor.has(edge.index)||steps>=18)continue;
    const key=edge.index*3+edge.side;
    if(seen.has(key))continue;
    seen.add(key);receivers.add(edge.index);
    const face=graph.face(edge.index),inlet=face.edges[edge.side];
    for(const route of routeSpan(face,inlet,forward(range),unit(face.gradient)))
      if(!route.edge.cliff)queue.push({...route,steps:steps+1});
  }
  return receivers;
}

export function recordFall(fall,top,bottom,across,flow,impact=true) {
  const drops=top.map((p,i)=>Math.max(0,p[2]-bottom[i][2]));
  if(Math.max(...drops)<EPS)return;
  const width=length(delta(top[1],top[0]));
  if(width<EPS)return;
  const corners=[top[0],top[1],bottom[1],bottom[0]],uv=[
    [across,0],[across+width,0],[across+width,drops[1]],[across,drops[0]]];
  for(const i of [0,1,2,0,2,3]){
    const [x,y,z]=corners[i];
    fall.curtain.push(x,z,y);fall.uv.push(...uv[i]);
  }
  fall.spans.push({top,bottom,across,flow,impact});
  const drop=(drops[0]+drops[1])/2;
  if(impact&&drop>.17){
    const [x,y,z]=center(bottom);
    fall.impacts.push({x,y,z,width,drop,flow});
  }
}

function splitFlowEdges(patches,graph,report) {
  const lines=new Map(),subdivisions=new Map(),tolerance=1e-6;
  for(const patch of patches)for(const [i,a] of patch.polygon.entries()){
    const b=patch.polygon[(i+1)%patch.polygon.length],dir=unit(delta(b,a));
    if(!dir.some(Boolean))continue;
    if(dir[0]<-EPS||Math.abs(dir[0])<=EPS&&dir[1]<0){dir[0]*=-1;dir[1]*=-1;}
    const t0=dot(a,dir),t1=dot(b,dir),bed0=graph.bed(patch.index,a);
    if(Math.abs(t1-t0)<tolerance)continue;
    const grade=(graph.bed(patch.index,b)-bed0)/(t1-t0);
    const key=[...dir,cross(dir,a),grade,bed0-grade*t0].map(n=>Math.round(n*1e5)).join(',');
    const row=lines.get(key)??[];
    row.push({patch,i,a,b,t0,t1});lines.set(key,row);
  }
  let remaining=MAX_TRACE*8;
  for(const line of lines.values()){
    if(line.length<2)continue;
    const marks=line.flatMap(({t0,t1})=>[t0,t1]).sort((a,b)=>a-b)
      .filter((value,i,all)=>!i||value-all[i-1]>tolerance);
    for(const {patch,i,a,b,t0,t1} of line){
      const min=Math.min(t0,t1),max=Math.max(t0,t1);
      let lo=0,hi=marks.length;
      while(lo<hi){
        const mid=(lo+hi)>>1;
        if(marks[mid]<=min+tolerance)lo=mid+1;else hi=mid;
      }
      const inner=[];
      while(lo<marks.length&&marks[lo]<max-tolerance&&remaining>0){
        inner.push(mix(a,b,(marks[lo++]-t0)/(t1-t0)));remaining--;
      }
      if(!remaining)report(patch.id,'flow-seam-limit','물길 접합이 복잡합니다. 유출구와 수위를 확인하세요.');
      if(!inner.length)continue;
      const edges=subdivisions.get(patch)??new Map();
      edges.set(i,t0<t1?inner:inner.reverse());subdivisions.set(patch,edges);
    }
    if(!remaining)break;
  }
  for(const [patch,edges] of subdivisions){
    patch.polygon=patch.polygon.flatMap((p,i)=>[p,...edges.get(i)??[]]);
    patch.subdivided=true;
  }
}

function stitchFlowSurfaces(graph,result,outlets,owners) {
  if(!result.patches.length)return;
  const precision=1e6,tolerance=1/precision;
  const key=(p,bed)=>[p[0],p[1],bed].map(v=>Math.round(v*precision)).join(',');
  const onSpan=(p,a,b)=>{
    const axis=delta(b,a),from=delta(p,a),size=length(axis),at=dot(from,axis)/size;
    return Math.abs(cross(from,axis))<=tolerance*size&&at>=-tolerance&&at<=size+tolerance;
  };
  const lips=new Map(),heightsById=new Map();
  for(const {id,row,segments} of outlets){
    heightsById.set(id,row.level);
    for(const {edge,ends} of segments){
      if(edge.cliff||edge.index<0)continue;
      const list=lips.get(edge.index)??[];
      list.push({ends,level:row.level,id});lips.set(edge.index,list);
    }
  }
  const receivers=new Map(result.reaches.map(row=>[row.id,new Set(row.receivers)]));
  const joins=new Map();
  for(const {id,index,polygon} of result.patches){
    const own=owners.get(index),targets=receivers.get(id),upper=heightsById.get(id);
    const direct=(lips.get(index)??[]).filter(lip=>lip.id===id);
    const near=graph.face(index).edges.flatMap(edge=>{
      const row=owners.get(edge.index);
      return row&&!edge.cliff&&targets.has(row.id)?[{edge,row}]:[];
    });
    for(const p of polygon){
      const bed=graph.bed(index,p),coordinate=key(p,bed);
      const join=joins.get(coordinate)??{depth:0,count:0,lock:0,level:0};
      join.depth+=Math.max(0,p[2]-bed);join.count++;
      const lip=direct.find(({ends:[a,b],level})=>bed<=level+tolerance&&onSpan(p,a,b));
      if(lip&&join.lock<2){join.lock=2;join.level=lip.level;}
      if(join.lock===0){
        const pool=targets.has(own?.id)&&Math.abs(bed-own.level)<=tolerance?own:
          near.find(({edge,row})=>bed<=row.level+tolerance&&row.level<upper-EPS&&onSpan(p,edge.a,edge.b))?.row;
        if(pool){join.lock=1;join.level=pool.level;}
      }
      joins.set(coordinate,join);
    }
  }
  function stitched(p,bed) {
    const join=joins.get(key(p,bed));
    if(!join)return p;
    const z=join.lock?Math.max(bed,join.level):bed+join.depth/join.count;
    return [p[0],p[1],z,z-bed];
  }
  // The receiver patch can share XY with the high side of a split fan. Its
  // actual bed height is part of the key, keeping the two surfaces separate.
  for(const patch of result.patches)
    patch.polygon=patch.polygon.map(p=>stitched(p,graph.bed(patch.index,p)));
  const endpoint=p=>p.length>3?stitched(p,p[2]-p[3]):p;
  for(const fall of result.falls){
    const spans=fall.spans;
    fall.curtain=[];fall.uv=[];fall.impacts=[];fall.spans=[];
    for(const span of spans){
      const top=span.top.map(endpoint),bottom=span.bottom.map(endpoint);
      const range=positive(top[0][2]-bottom[0][2],top[1][2]-bottom[1][2]);
      if(!range)continue;
      const width=length(delta(top[1],top[0]));
      recordFall(fall,range.map(t=>mix(...top,t)),range.map(t=>mix(...bottom,t)),
        span.across+range[0]*width,span.flow,span.impact);
    }
  }
  result.falls=result.falls.filter(fall=>fall.curtain.length);
}

export function trimAutoFall(fall,overrides) {
  if(!overrides.length)return fall;
  const result={...fall,curtain:[],uv:[],impacts:[],spans:[]};
  for(const span of fall.spans){
    const {top:[a,b],top,bottom,across,flow,impact}=span,axis=delta(b,a),width=length(axis);
    const projection=p=>dot(delta(p,a),axis)/(width*width);
    const cuts=[];
    for(const {start,end,lowerZ,upperZ} of overrides){
      if(Math.abs(cross(delta(start,a),axis))>EPS*width||Math.abs(cross(delta(end,a),axis))>EPS*width||
        Math.max(...top.map(p=>p[2]))<lowerZ+EPS||Math.min(...bottom.map(p=>p[2]))>upperZ-EPS)continue;
      const cut=intersect([0,1],[projection(start),projection(end)].sort((u,v)=>u-v));
      if(cut)cuts.push(cut);
    }
    let from=0;
    for(const [lo,hi] of [...cuts.sort((a,b)=>a[0]-b[0]),[1,1]]){
      if(lo-from>EPS)recordFall(result,[mix(...top,from),mix(...top,lo)],
        [mix(...bottom,from),mix(...bottom,lo)],across+from*width,flow,impact);
      from=Math.max(from,hi);
    }
  }
  return result;
}

function defaultResult(water=[]) {
  return {water,generated:[],outlets:[],diagnostics:[],reaches:[],patches:[],falls:[]};
}

/** Pure compile-time routing. Authoring rows retain their IDs and W. Only
 * the explicit apply action materializes newly proposed receiver basins. */
export function resolveHydrology(source,geometry) {
  allow(source.world);
  if(!autoHydrology(source)||!source.water?.length)return defaultResult(source.water);
  const graph=buildGraph(geometry),result=defaultResult(),anchors=new Map(),owners=new Map();
  const reported=new Set(),occupiedIds=new Set([source.terrain.surfaceId,...geometry.edges.keys(),
    ...[source.water,source.structures,source.entities,source.locations].flatMap(rows=>(rows??[]).map(row=>row?.id))]);
  const report=(id,code,message)=>{
    const key=id+'/'+code;
    if(!reported.has(key)){reported.add(key);result.diagnostics.push({id,kind:'hydrology',code,message});}
  };
  const sourceById=new Map();
  for(const row of source.water){
    if(!row||!Number.isFinite(row.level)||Math.abs(row.level)>1e5||!Array.isArray(row.cells)||
      row.halves!==undefined&&!Array.isArray(row.halves))continue;
    const refs=new Set(waterHalfRefs(row).map(ref=>referenceIndex(geometry,ref))
      .filter(index=>index>=0&&wetPolygon(faceAt(geometry,index),row.level).length));
    const seed=initialSeed(geometry,row,refs);
    const start=seedIndex(geometry,seed,index=>wetPolygon(faceAt(geometry,index),row.level));
    if(start<0){report(row.id,'dry-seed','수역 시작점이 마르거나 지형과 분리됐습니다. 시작점을 다시 지정하세요.');continue;}
    sourceById.set(row.id,{refs,seed,start});
    for(const index of refs)if(!anchors.has(index))anchors.set(index,row);
    const previous=anchors.get(start);
    if(previous&&previous.id!==row.id)
      report(row.id,'seed-conflict',`수역 시작점이 ${previous.id}와 같은 삼각면에 있습니다. 구별되는 시작점을 지정하세요.`);
    else anchors.set(start,row);
  }
  const allOutlets=[];
  const own=row=>{
    for(const ref of row.halves)owners.set(referenceIndex(geometry,ref),row);
  };
  for(const row of source.water){
    const spec=sourceById.get(row?.id);
    if(!spec){
      // Malformed input still receives the normal CTE validation.
      if(!reported.has(row?.id+'/dry-seed'))result.water.push(row);
      continue;
    }
    if(owners.has(spec.start))continue;
    const {visited,segments}=wetMembership(geometry,graph,row,spec.start,spec.refs,anchors,owners,report);
    if([...spec.refs].some(index=>!visited.has(index)))
      report(row.id,'membership-split','시작점에서 분리된 수역은 표시되지 않습니다. 필요한 곳에 새 수역을 지정하세요.');
    const effective=basinRow(geometry,row,spec.seed,visited);
    result.water.push(effective);own(effective);
    const groups=groupOutlets(segments.map(s=>({...s,upperZ:row.level})));
    for(const {segments:group} of groups){
      const serial=group.map(s=>s.index*3+s.edge.i).reduce((a,b)=>Math.min(a,b));
      const baseId=`flow-${row.id}-${serial}`;
      let id=baseId,n=1;
      while(occupiedIds.has(id))id=`${baseId}-${++n}`;
      occupiedIds.add(id);
      allOutlets.push({id,row,segments:group});
    }
  }
  const drained=Array.isArray(source.hydrology.drainedBasins)?source.hydrology.drainedBasins:[];
  const patchByFace=new Map(),spillLimit=geometry.grid.cellMeters*.035;
  const limitFlowHead=source.hydrology.limitFlowHead===true;
  let work=0;
  function trace(outlet,discover) {
    const {row,id,segments}=outlet;
    const fall={id,auto:true,curtain:[],uv:[],impacts:[],spans:[]};
    const targets=new Set(),types=new Set(),visited=new Map(),queue=[];
    let across=0,lowerZ=row.level;
    for(const {edge,range,ends} of segments){
      const width=length(delta(ends[1],ends[0]));
      const head=ends.map(p=>row.level-p[2]);
      queue.push({edge,range,top:ends.map(p=>[p[0],p[1],row.level]),across,first:true,
        depth:clamp(middle(head),.07,.72),previousZ:row.level});
      across+=width;
    }
    function append(index,points,flow,depthSpeed,roughness,type) {
      if(discover||area(points)<=EPS)return;
      const masks=patchByFace.get(index)??[];
      let pieces=[points];
      for(const mask of masks)pieces=pieces.flatMap(p=>difference(p,mask));
      if(!pieces.length)return;
      masks.push(...pieces);patchByFace.set(index,masks);
      for(const polygon of pieces)result.patches.push({id,index,polygon,flow,speed:depthSpeed,roughness});
      types.add(type);
    }
    for(let i=0;i<queue.length;i++){
      if(++work>MAX_TRACE){report(row.id,'trace-limit','자동 물길 계산 한계에 도달했습니다. 유출 경로와 수위를 확인하세요.');break;}
      const q=queue[i],{edge,range,top,depth}=q;
      const next=edge.index;
      if(next<0){
        lowerZ=Math.min(lowerZ,...top.map(p=>p[2]-2.5));
        if(!discover)recordFall(fall,top,top.map(([x,y,z])=>[x,y,z-2.5]),q.across,edge.normal,false);
        continue;
      }
      const info=graph.face(next),inlet=info.edges[edge.side], inRange=forward(range);
      const visitKey=next*3+edge.side;
      const seen=visited.get(visitKey)??[];
      if(seen.some(([a,b])=>inRange[0]>=a-EPS&&inRange[1]<=b+EPS))continue;
      seen.push(inRange);visited.set(visitKey,seen);
      const entry=inRange.map(t=>mix(inlet.a,inlet.b,t));
      const receiving=owners.get(next);
      if(receiving?.id===row.id)continue;
      if(receiving&&receiving.level>=row.level-EPS){
        if(receiving.level>row.level+EPS)report(row.id,'blocked-level',`더 높은 수역 ${receiving.id}로 물길을 연결할 수 없습니다.`);
        continue;
      }
      const contribution=clamp(depth*(1.02-info.grade*.13),.045,.72);
      const enterDepth=q.first&&!edge.cliff?top.toReversed().map((p,k)=>p[2]-entry[k][2]):[depth,depth];
      const base=entry.map((p,k)=>{
        const preferred=receiving&&p[2]<receiving.level?receiving.level:p[2]+enterDepth[k];
        const z=Math.max(p[2],Math.min(top[1-k][2],preferred));
        return [...p.slice(0,2),z,z-p[2]];
      });
      if(receiving){
        targets.add(receiving.id);lowerZ=Math.min(lowerZ,receiving.level);
      }
      if(edge.cliff&&!discover)recordFall(fall,top,base.toReversed(),q.across,edge.normal);
      lowerZ=Math.min(lowerZ,...base.map(p=>p[2]));
      if(receiving&&entry.every(p=>p[2]<=receiving.level+EPS))continue;

      const flat=info.grade<=EPS,flatEdge=flat?graph.flatExit(next):undefined;
      let dir=flat?(flatEdge===undefined?[0,0]:unit(delta(
        mix(info.edges[flatEdge].a,info.edges[flatEdge].b,.5),center(entry)))):unit(info.gradient);
      if(dot(dir,inlet.normal)>=-EPS){
        // A split fan can land on a cross-slope/flat ledge. Spread along the
        // reachable first receiving face, never through the higher fan.
        dir=unit(delta(info.mid,center(entry)));
      }
      const routes=routeSpan(info,inlet,inRange,dir,flatEdge);
      const exits=[];
      const head=limitFlowHead?Math.min(row.level,q.previousZ+spillLimit):row.level;
      for(const route of routes){
        const out=route.edge;
        const descending=graph.descending(out);
        if(out.cliff&&!descending)continue;
        let span=out.cliff?intersect(route.range,descending):route.range;
        // Only carry the portion of a proposed span that the incoming head
        // can actually wet. Testing its minimum after extrusion can send
        // the other endpoint onto a dry high bank and branch up the hill.
        if(limitFlowHead)span=span&&intersect(span,lowerBound(out,head)??[0,0]);
        if(!span||(span[1]-span[0])*out.size<EPS)continue;
        const ends=span.map(t=>mix(out.a,out.b,t));
        const heights=ends.map(p=>Math.min(head,receiving?Math.max(receiving.level,p[2]+contribution):p[2]+contribution));
        const outPoints=ends.map((p,k)=>[p[0],p[1],Math.max(p[2],heights[k]),Math.max(0,heights[k]-p[2])]);
        exits.push(...outPoints);
        if(receiving)continue;
        if(Math.min(...heights)>q.previousZ+spillLimit)continue;
        queue.push({edge:out,range:span,top:outPoints,depth:contribution,across:q.across,
          previousZ:Math.min(q.previousZ,Math.max(...base.map(p=>p[2])))});
      }
      if(!exits.length&&!receiving&&discover&&source.hydrology.autoBasins!==false){
        if(result.generated.length>=MAX_BASINS){
          report(row.id,'pool-count-limit','자동 물받이 개수 한계에 도달했습니다. 필요한 물받이를 직접 지정하세요.');
          continue;
        }
        const candidate=capturedPool(geometry,graph,next,row,owners,report);
        if(candidate){
          const bottom=candidate.halves.reduce((best,ref)=>{
            const z=Math.min(...faceAt(geometry,referenceIndex(geometry,ref)).map(p=>p[2]));
            return z<best.z-EPS?{ref,z}:best;
          },{z:Infinity});
          const baseId=`basin-${bottom.ref.join('-')}`;
          let poolId=baseId,n=1;
          while(occupiedIds.has(poolId))poolId=`${baseId}-${++n}`;
          const excluded=drained.some(row=>{
            if(typeof row==='string')return row===baseId||row===poolId;
            const member=new Set(candidate.halves.map(ref=>referenceIndex(geometry,ref)));
            return seedIndex(geometry,row?.seed,i=>wetPolygon(faceAt(geometry,i),candidate.level),i=>member.has(i))>=0;
          });
          if(!excluded){
            const basin={id:poolId,...candidate};
            occupiedIds.add(poolId);result.generated.push(basin);result.water.push(basin);own(basin);
          }
        }
      }
      let points=hull([...base,...exits,...(!exits.length?[[
        info.mid[0],info.mid[1],Math.min(row.level,info.mid[2]+contribution*.35),
        clamp(row.level-info.mid[2],0,contribution*.35)]]:[])]);
      if(receiving){
        points=clipPolygon(points,p=>graph.bed(next,p)-receiving.level).map(p=>{
          const ground=graph.bed(next,p);
          const d=clamp((ground-receiving.level)*1.6,0,p[3]);
          return [p[0],p[1],ground+d,d];
        });
      }
      if(limitFlowHead){
        // Also clip terminal fans and side polygons. Their centroid can
        // lie above the head even when an incoming span was entirely wet.
        points=clipPolygon(points,p=>head-graph.bed(next,p)).map(([x,y,z])=>{
          const bed=graph.bed(next,[x,y]);
          const surface=Math.max(bed,Math.min(head,z));
          return [x,y,surface,surface-bed];
        });
      }
      const localGrade=Math.max(0,dot(info.gradient,dir));
      const degrees=Math.atan(localGrade)*180/Math.PI;
      const type=degrees<15?'creek':degrees<45?'rapids':'cascade';
      const speed=clamp(.30+6*Math.pow(contribution,.66)*Math.sqrt(localGrade+.025),.32,7);
      const roughness=clamp((degrees-7)/52,0,.98);
      append(next,points,unit(dir),speed,roughness,type);
    }
    if(discover)return;
    if(fall.curtain.length){result.falls.push(fall);types.add('freefall');}
    if(!types.size&&!targets.size)return;
    const to=[...targets];
    result.outlets.push({id,from:row.id,to:to[0]??null,receivers:to,width:across,upperZ:row.level,lowerZ,
      segments:segments.map(({edge,ends})=>({start:ends[0],end:ends[1],flow:edge.normal}))});
    result.reaches.push({id,from:row.id,receivers:to,types:[...types]});
  }
  if(source.hydrology.autoBasins!==false)for(const outlet of allOutlets)trace(outlet,true);
  work=0;
  for(const outlet of allOutlets)trace(outlet,false);
  splitFlowEdges(result.patches,graph,report);
  stitchFlowSurfaces(graph,result,allOutlets,owners);
  if(source.hydrology.flowVersion===2){
    const basins=polishFlowBoundary(result,geometry,graph,owners,allOutlets,difference);
    if(result.boundary.areaBefore-result.boundary.areaAfter>EPS)splitFlowEdges(result.patches,graph,report);
    result.shore=collectWaterShore(result,geometry,graph,basins,allOutlets);
  }
  return result;
}
