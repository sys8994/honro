const EPS=1e-7;
const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const same=(a,b)=>length(a,b)<=EPS;
const mix=(a,b,t)=>t===0?a:t===1?b:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const key=([x,y])=>x+','+y;

// Intersect a segment's parameter interval with the positive half of a
// linear condition. Endpoints by themselves have no waterfall width.
function intersectPositive(range,a,b) {
  if(a<=0&&b<=0)return null;
  if(a<0)range[0]=Math.max(range[0],a/(a-b));
  if(b<0)range[1]=Math.min(range[1],a/(a-b));
  return range[1]-range[0]>EPS?range:null;
}

/** Return the supported portions of authored cliff edges. The two half
 * triangle owners and the two cliff fans are evaluated independently. */
export function waterfallCandidates(geometry,regions) {
  const owners=new Map(),candidates=[];
  for(const row of regions.values()){
    if(row.triangleMembers){
      for(const member of row.triangleMembers)owners.set(member,row);
    }else{
      for(const cell of row.members){owners.set(cell*2,row);owners.set(cell*2+1,row);}
    }
  }
  if(owners.size===0)return candidates;
  for(const edge of geometry.edges.values()){
    const {id,cells:[a,b],ends,horizontal}=edge;
    const first=owners.get(a*2+Number(horizontal)),second=owners.get(b*2+Number(!horizontal));
    if(!first||!second||Math.abs(first.level-second.level)<=EPS)continue;
    const forward=first.level>second.level;
    const [upper,lower]=forward?[first,second]:[second,first];
    const [highCell,lowCell]=forward?[a,b]:[b,a];
    const crest=ends.map(p=>geometry.corner(...p,highCell)[2]);
    const bed=ends.map(p=>geometry.corner(...p,lowCell)[2]);
    // Both sides must be wet along the lip. The upper side also has to be
    // the wall's crest and reach the lower pool's height.
    let range=intersectPositive([0,1],...crest.map(z=>upper.level-z-EPS));
    if(range)range=intersectPositive(range,...bed.map(z=>lower.level-z-EPS));
    if(range)range=intersectPositive(range,...crest.map(z=>z-lower.level+EPS));
    if(!range)continue;
    const [left,right]=ends.map(p=>geometry.corner(...p,highCell).slice(0,2));
    const [start,end]=range.map(t=>mix(left,right,t));
    if(length(start,end)<=EPS)continue;
    const side=forward?1:-1,normal=horizontal?[0,side]:[side,0];
    candidates.push({edgeId:id,start,end,from:upper.id,to:lower.id,upperZ:upper.level,lowerZ:lower.level,normal});
  }
  return candidates;
}

function projection(a,b,p) {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  return ((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy);
}

export function nearestWaterfallCandidate(candidates,position,{from,to,maxDistance=.35}={}) {
  if(!point(position))return null;
  let nearest;
  for(const candidate of candidates){
    if((from&&candidate.from!==from)||(to&&candidate.to!==to))continue;
    const t=Math.max(0,Math.min(1,projection(candidate.start,candidate.end,position)));
    const hit=mix(candidate.start,candidate.end,t),distance=length(position,hit);
    if(distance<=maxDistance&&(!nearest||distance<nearest.distance))nearest={candidate,point:hit,distance};
  }
  return nearest??null;
}

/** Work across actual adjoining cliff edges, including corners. Each bend
 * stays in the source so reopening never discovers a new route. */
export function traceWaterfall(candidates,start,end,{from,to,maxDistance=.35}={}) {
  const first=nearestWaterfallCandidate(candidates,start,{from,to,maxDistance});
  if(!first)throw Error('상류와 하류가 맞닿는 절벽 입술을 클릭하세요.');
  const upper=first.candidate;
  const last=nearestWaterfallCandidate(candidates,end,{from:upper.from,to:upper.to,maxDistance});
  if(!last)throw Error('같은 두 수역 사이에서 폭포의 끝을 고르세요.');
  const lower=last.candidate;
  let joints=[];
  if(upper!==lower){
    const graph=new Map();
    for(const candidate of candidates){
      if(candidate===upper||candidate===lower||candidate.from!==upper.from||candidate.to!==upper.to)continue;
      for(const [a,b] of [[candidate.start,candidate.end],[candidate.end,candidate.start]]){
        const id=key(a);
        if(!graph.has(id))graph.set(id,[]);
        graph.get(id).push(b);
      }
    }
    const queue=[upper.start,upper.end].sort((a,b)=>length(a,first.point)-length(b,first.point));
    const previous=new Map(queue.map(p=>[key(p),null]));
    let tail;
    for(let i=0;i<queue.length;i++){
      const at=queue[i];
      if(same(at,lower.start)||same(at,lower.end)){tail=at;break;}
      for(const next of graph.get(key(at))??[]){
        const id=key(next);
        if(previous.has(id))continue;
        previous.set(id,at);
        queue.push(next);
      }
    }
    if(!tail)throw Error('선택한 수역 사이의 젖은 절벽이 이어지지 않습니다.');
    for(let at=tail;at;at=previous.get(key(at)))joints.push(at);
    joints.reverse();
  }
  const lip=[];
  for(const p of [first.point,...joints,last.point])if(!lip.length||!same(lip.at(-1),p))lip.push(p);
  if(lip.length<2)throw Error('떨어지는 물의 너비를 지정하세요.');
  return {from:upper.from,to:upper.to,start:lip[0],end:lip.at(-1),lip,
    upperZ:upper.upperZ,lowerZ:upper.lowerZ};
}

function collinearSpan(a,b,c,d) {
  const width=length(a,b),dx=b[0]-a[0],dy=b[1]-a[1];
  const off=p=>Math.abs((p[0]-a[0])*dy-(p[1]-a[1])*dx)/width;
  if(off(c)>EPS||off(d)>EPS)return null;
  const [l,r]=[projection(a,b,c),projection(a,b,d)].sort((u,v)=>u-v);
  const lo=Math.max(0,l),hi=Math.min(1,r);
  return (hi-lo)*width>EPS?[lo,hi]:null;
}

export function connectorOverlap(segment,link) {
  if(link.kind!=='deck')return false;
  const local=(p,axis)=>(p[0]-link.start[0])*axis[0]+(p[1]-link.start[1])*axis[1];
  const travel=p=>local(p,link.dir),lateral=p=>local(p,link.across);
  const rise=p=>link.endZ[0]+travel(p)*(link.endZ[1]-link.endZ[0])/link.length;
  const tests=[travel,p=>link.length-travel(p),p=>link.width/2-lateral(p),p=>link.width/2+lateral(p),
    p=>rise(p)-segment.lowerZ,p=>segment.upperZ+.18-rise(p)];
  let range=[0,1];
  for(const fn of tests){
    range=intersectPositive(range,fn(segment.start),fn(segment.end));
    if(!range)return false;
  }
  return true;
}

/** Validate the authored path itself. A missing or newly dry lip must be
 * reported, even when a different valid route exists nearby. */
export function validateWaterfall(row,candidates,{links=[],falls=[]}={}) {
  const fail=message=>{throw Error(row.id+': '+message);};
  const lip=row.lip??[row.start,row.end];
  if(!point(row.start)||!point(row.end)||!Array.isArray(lip)||lip.length<2||!lip.every(point)||
    !same(row.start,lip[0])||!same(row.end,lip.at(-1)))fail('폭포 시작점·끝점과 입술이 일치해야 합니다.');
  const choices=candidates.filter(edge=>edge.from===row.from&&edge.to===row.to);
  if(!choices.length)fail('상류에서 하류로 떨어지는 젖은 절벽이 없습니다.');
  const segments=[],curtain=[];
  for(let i=1;i<lip.length;i++){
    const [a,b]=[lip[i-1],lip[i]],width=length(a,b);
    if(width<=EPS)fail('너비가 없는 폭포 구간입니다.');
    const spans=[];
    for(const edge of choices){
      const span=collinearSpan(a,b,edge.start,edge.end);
      if(span)spans.push({edge,span});
    }
    spans.sort((left,right)=>left.span[0]-right.span[0]);
    let covered=0;
    for(const {edge,span:[lo,hi]} of spans){
      if((lo-covered)*width>EPS)break;
      if((hi-covered)*width<=EPS)continue;
      const {edgeId,lowerZ,upperZ,normal}=edge;
      const start=mix(a,b,Math.max(lo,covered)),end=mix(a,b,hi);
      const segment={edgeId,start,end,upperZ,lowerZ,normal};
      if(links.some(link=>connectorOverlap(segment,link)))fail('폭포가 교량을 가로막습니다.');
      const overlap=other=>other.edgeId===edgeId&&other.lowerZ<upperZ-EPS&&other.upperZ>lowerZ+EPS&&
        collinearSpan(start,end,other.start,other.end);
      if(segments.some(overlap)||falls.some(fall=>fall.segments?.some(overlap)))fail('폭포가 기존 낙수 구간과 겹칩니다.');
      segments.push(segment);
      const [ax,ay]=start,[bx,by]=end;
      curtain.push(ax,lowerZ,ay,bx,lowerZ,by,bx,upperZ,by,ax,lowerZ,ay,bx,upperZ,by,ax,upperZ,ay);
      covered=hi;
    }
    if((1-covered)*width>EPS)fail('폭포 너비 전체가 젖은 절벽에 닿아야 합니다.');
  }
  return {id:row.id,curtain,segments};
}
