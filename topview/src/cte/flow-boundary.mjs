import {area,wetPolygon} from './water.mjs';

const EPS=1e-6;
const xy=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const pointKey=(p,bed)=>[p[0],p[1],bed].map(n=>Math.round(n/EPS)).join(',');
const between=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));

function segmentDistance(p,a,b) {
  const d=xy(b,a),u=xy(p,a),norm=dot(d,d);
  if(norm<=EPS*EPS)return length(p,a);
  const t=between(dot(u,d)/norm,0,1);
  return Math.hypot(u[0]-d[0]*t,u[1]-d[1]*t);
}

function spatialBins({origin,cellMeters}) {
  const bins=new Map();
  function visit(a,b,margin,fn){
    const lx=Math.floor((Math.min(a[0],b[0])-margin-origin[0])/cellMeters),
      ly=Math.floor((Math.min(a[1],b[1])-margin-origin[1])/cellMeters),
      rx=Math.floor((Math.max(a[0],b[0])+margin-origin[0])/cellMeters),
      ry=Math.floor((Math.max(a[1],b[1])+margin-origin[1])/cellMeters);
    for(let y=ly;y<=ry;y++)for(let x=lx;x<=rx;x++)fn(x+','+y);
  }
  return {
    register(a,b,value){
      visit(a,b,EPS,key=>{
        const bin=bins.get(key)??[];
        bin.push(value);bins.set(key,bin);
      });
    },
    nearby(a,b,margin){
      const found=new Set();
      visit(a,b,margin,key=>{for(const row of bins.get(key)??[])found.add(row);});
      return found;
    }
  };
}

function coalesce(spans) {
  const union=[];
  for(const span of spans.sort((a,b)=>a[0]-b[0])){
    const prev=union.at(-1);
    if(prev&&span[0]<=prev[1]+EPS)prev[1]=Math.max(prev[1],span[1]);
    else union.push(span);
  }
  return union;
}

// Subtract opposing parapets using their actual projected spans. This also
// pairs a single Basin edge with several Reach triangles ending on that edge.
function openSpans(start,end,covered) {
  const result=[];
  let a=0,b=covered.length;
  while(a<b){
    const mid=(a+b)>>1;
    if(covered[mid][1]<=start+EPS)a=mid+1;
    else b=mid;
  }
  for(let i=a;i<covered.length&&covered[i][0]<end-EPS;i++){
    const [lo,hi]=covered[i];
    if(lo-start>EPS)result.push([start,Math.min(lo,end)]);
    start=Math.max(start,hi);
  }
  if(end-start>EPS)result.push([start,end]);
  return result;
}

function shoreline(patches,basins,graph,grid) {
  const lines=new Map(),border=[];
  const indexed=[...patches,...basins];
  for(const {index,polygon,id} of indexed){
    const {edges}=graph.face(index);
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length],n=length(a,b);
      if(n<EPS)continue;
      const hard=edges.some(e=>(e.cliff||e.index<0)&&segmentDistance(a,e.a,e.b)<EPS&&segmentDistance(b,e.a,e.b)<EPS);
      if(hard){
        border.push({a,b,index,id,hard:true});
        continue;
      }
      const off=xy(b,a),sign=off[0]<-EPS||Math.abs(off[0])<=EPS&&off[1]<0?-1:1;
      const dir=off.map(v=>v*sign/n),local=xy(a,grid.origin);
      const t0=dot(local,dir),t1=t0+n*sign,lo=Math.min(t0,t1),hi=Math.max(t0,t1);
      const h=graph.bed(index,a),grade=(graph.bed(index,b)-h)/(t1-t0);
      const key=[...dir,cross(dir,local),grade,h-grade*t0].map(v=>Math.round(v*1e5)).join(',');
      const line=lines.get(key)??{entries:[],positive:[],negative:[]};
      line.entries.push({a,b,index,id,sign,t0,t1,lo,hi});
      (sign>0?line.positive:line.negative).push([lo,hi]);
      lines.set(key,line);
    }
  }
  for(const {entries,positive,negative} of lines.values()){
    const opposite=[coalesce(positive),coalesce(negative)];
    for(const {a,b,index,id,sign,t0,t1,lo,hi} of entries)
      for(const span of openSpans(lo,hi,opposite[Number(sign>0)])){
        const [start,end]=(sign>0?span:span.toReversed()).map(t=>mix(a,b,between((t-t0)/(t1-t0),0,1)));
        border.push({a:start,b:end,index,id,hard:false});
      }
  }
  return border;
}

function corners(border,graph,grid,anchors) {
  const nodes=new Map(),nearest=spatialBins(grid),protectedSpans=spatialBins(grid);
  const nodeAt=(p,index)=>nodes.get(pointKey(p,graph.bed(index,p)));
  for(const [a,b] of anchors)protectedSpans.register(a,b,[a,b]);
  for(const row of border){
    const {a,b,index}=row;
    nearest.register(a,b,row);
    const ends=[a,b].map(p=>{
      const id=pointKey(p,graph.bed(index,p)),node=nodes.get(id)??{at:p,in:[],out:[]};
      nodes.set(id,node);
      return node;
    });
    ends[0].out.push(row);
    ends[1].in.push(row);
  }
  const cuts=[];
  let guarded=0,thin=0,maxInset=0;
  const step=grid.cellMeters;
  function straightRun(row,backwards) {
    const heading=xy(row.b,row.a),normal=dot(heading,heading);
    const path=new Set();
    const segments=[];
    let sum=0;
    while(row&&!path.has(row)&&sum<step*1.1){
      const a=backwards?row.b:row.a,b=backwards?row.a:row.b;
      const size=length(a,b);
      path.add(row);segments.push({a,b,size});sum+=size;
      const next=nodeAt(b,row.index);
      if(!next||next.in.length!==1||next.out.length!==1)break;
      const neighbor=(backwards?next.in:next.out)[0],direction=xy(neighbor.b,neighbor.a);
      if(neighbor.hard||neighbor.id!==row.id||dot(direction,heading)<.999*Math.sqrt(normal*dot(direction,direction)))break;
      row=neighbor;
    }
    function point(distance) {
      for(const {a,b,size} of segments){
        if(distance<=size)return mix(a,b,distance/size).slice(0,2);
        distance-=size;
      }
      return segments.at(-1).b.slice(0,2);
    }
    return {path,point,size:sum};
  }
  for(const {at:p,in:incoming,out:outgoing} of nodes.values()){
    if(incoming.length!==1||outgoing.length!==1)continue;
    const a=incoming[0],b=outgoing[0],u=length(a.a,p),v=length(b.b,p);
    if(!a.id||a.id!==b.id||u<EPS||v<EPS)continue;
    const turn=cross(xy(p,a.a),xy(b.b,p))/(u*v);
    if(turn<.14)continue;
    // Keep authored geometry joins and the real discontinuities of a ground fan.
    const fixed=a.hard||b.hard||[a.index,b.index].some(index=>graph.face(index).edges
      .some(e=>(e.cliff||e.index<0)&&segmentDistance(p,e.a,e.b)<EPS))||
      [...protectedSpans.nearby(p,p,EPS)].some(([a,b])=>segmentDistance(p,a,b)<EPS);
    if(fixed){guarded++;continue;}
    const leftRun=straightRun(a,true),rightRun=straightRun(b,false);
    let reach=Math.min(step*.54,leftRun.size*.42,rightRun.size*.42);
    for(const other of nearest.nearby(p,p,step)){
      if(leftRun.path.has(other)||rightRun.path.has(other))continue;
      const otherBed=graph.bed(other.index,p),ownBed=graph.bed(a.index,p);
      if(Math.abs(otherBed-ownBed)>step*2)continue;
      // Both banks may round toward the same narrow channel. Leave a minimum
      // center strip even when both trims are applied together.
      const gap=segmentDistance(p,other.a,other.b);
      if(gap>EPS)reach=Math.min(reach,gap*.42);
    }
    if(reach<step*.006){thin++;continue;}
    const left=leftRun.point(reach),right=rightRun.point(reach);
    const vertex=p.slice(0,2);
    const curve=[.25,.5,.75].map(t=>mix(mix(left,vertex,t),mix(vertex,right,t),t));
    const mask=[left,vertex,right,...curve.toReversed()];
    if(area(mask)<=EPS*EPS)continue;
    maxInset=Math.max(maxInset,...curve.map(q=>Math.min(segmentDistance(q,left,p),segmentDistance(q,p,right))));
    cuts.push({id:a.id,mask});
  }
  return {cuts,guarded,thin,maxInset};
}

function fan(patch) {
  const {polygon,subdivided}=patch;
  const anchor=subdivided?polygon[0].map((_,j)=>polygon.reduce((sum,p)=>sum+p[j],0)/polygon.length):polygon[0];
  const faces=[];
  for(let i=subdivided?0:1;i<(subdivided?polygon.length:polygon.length-1);i++)
    faces.push([anchor,polygon[i],polygon[(i+1)%polygon.length]]);
  return faces;
}

function box(points) {
  return [[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))],
    [Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]];
}

function boxesOverlap([[ax,ay],[bx,by]],[[cx,cy],[dx,dy]]) {
  return ax<dx+EPS&&cx<bx+EPS&&ay<dy+EPS&&cy<by+EPS;
}

function overlaps(a,b) {
  function separates(hull,other) {
    return hull.some((p,i)=>{
      const q=hull[(i+1)%hull.length],dir=xy(q,p);
      return other.every(v=>cross(dir,xy(v,p))<=EPS*EPS);
    });
  }
  return !separates(a,b)&&!separates(b,a);
}

// Round only inward. Local convex clips cannot wet a dry rock, alter the
// authored bed, or produce a water sample outside the original wetted triangles.
export function polishFlowBoundary(result,geometry,graph,owners,allOutlets,difference) {
  const basins=[];
  for(const [index,row] of owners)basins.push({index,polygon:wetPolygon(graph.face(index).points,row.level)});
  const initial=shoreline(result.patches,basins,graph,geometry.grid);
  const anchors=allOutlets.flatMap(outlet=>outlet.segments.map(segment=>segment.ends));
  for(const fall of result.falls)for(const span of fall.spans)anchors.push(span.top,span.bottom);
  const {cuts,guarded,thin,maxInset}=corners(initial,graph,geometry.grid,anchors);
  const local=spatialBins(geometry.grid);
  for(const cut of cuts){
    cut.bounds=box(cut.mask);
    local.register(...cut.bounds,cut);
  }
  let areaBefore=0,areaAfter=0;
  const patches=[];
  for(const patch of result.patches){
    const before=area(patch.polygon),bounds=box(patch.polygon);
    areaBefore+=before;
    const candidates=[...local.nearby(...bounds,EPS)].filter(cut=>cut.id===patch.id&&boxesOverlap(bounds,cut.bounds));
    if(!candidates.length){patches.push(patch);areaAfter+=before;continue;}
    // Locate actual overlap first. A neighboring polygon's bounding box can
    // touch the corner without being in the fan affected by its clip.
    const clipped=fan(patch).flatMap(face=>{
      let parts=[face];
      for(const {mask} of candidates)
        parts=parts.flatMap(polygon=>overlaps(polygon,mask)?difference(polygon,mask):[polygon]);
      return parts;
    });
    const after=clipped.reduce((sum,polygon)=>sum+area(polygon),0);
    if(before-after<=EPS*EPS){patches.push(patch);areaAfter+=before;continue;}
    for(const polygon of clipped)patches.push({...patch,polygon,subdivided:false});
    areaAfter+=after;
  }
  result.patches=patches;
  result.boundary={roundedCorners:cuts.length,guardedCorners:guarded,thinCorners:thin,areaBefore,areaAfter,maxInset};
  return basins;
}

export function collectWaterShore(result,geometry,graph,basins,allOutlets) {
  const border=shoreline(result.patches,basins,graph,geometry.grid);
  const bins=spatialBins(geometry.grid),range=geometry.grid.cellMeters*.20;
  const fixed=spatialBins(geometry.grid);
  for(const {segments} of allOutlets)for(const {ends:[a,b]} of segments)fixed.register(a,b,[a,b]);
  for(const {spans} of result.falls)for(const {top,bottom} of spans){
    for(const [a,b] of [top,bottom])fixed.register(a,b,[a,b]);
  }
  const banks=[];
  for(const {index,a,b,hard} of border){
    // The ends of the flow can share the same XY with a vertical fall or
    // with the source lip. Those are water joins, rather than dry banks.
    const middle=mix(a,b,.5);
    if([...fixed.nearby(middle,middle,EPS)].some(([x,y])=>segmentDistance(middle,x,y)<EPS))continue;
    const start=[a[0],a[1],graph.bed(index,a)],end=[b[0],b[1],graph.bed(index,b)];
    const row={index,start,end,hard};
    banks.push(row);bins.register(start,end,row);
  }
  const sampled=new WeakMap();
  return {banks,at(index,p){
    const old=sampled.get(p);
    if(old?.index===index)return old.factor;
    let distance=range;
    const bed=graph.bed(index,p);
    for(const row of bins.nearby(p,p,range)){
      if(row.hard&&row.index!==index||Math.abs(graph.bed(row.index,p)-bed)>range*3)continue;
      distance=Math.min(distance,segmentDistance(p,row.start,row.end));
      if(distance<EPS){distance=0;break;}
    }
    const factor=distance/range;
    sampled.set(p,{index,factor});
    return factor;
  }};
}
