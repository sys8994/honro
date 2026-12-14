import {coveredGround} from './terrain-coverage.mjs';
import {buildCtePacket,cteTerrainTopology} from '../src/cte/map.mjs';
import {MAX_WALK_SLOPE} from '../src/cte/movement.mjs';
import {terrainNoise} from './random-terrain.mjs';

const EPS=1e-7;
const RAD=Math.PI/180;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smooth=value=>{
  const t=clamp(value,0,1);
  return t*t*(3-2*t);
};
const interpolate=(a,b,t)=>a+(b-a)*t;
const cross=(ax,ay,bx,by)=>ax*by-ay*bx;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const same=(a,b)=>distance(a,b)<EPS;

function project(segment,x,y) {
  const {a,ux,uy,length,s}=segment;
  const along=clamp((x-a[0])*ux+(y-a[1])*uy,0,length);
  const at=[a[0]+ux*along,a[1]+uy*along];
  return {distance:Math.hypot(x-at[0],y-at[1]),s:s+along,ux,uy,at};
}

function guide(points) {
  const vertices=[],segments=[];
  if(!Array.isArray(points)||points.length>2048)throw Error('가이드 점은 2~2,048개여야 합니다.');
  for(const point of points){
    const [x,y]=Array.isArray(point)?point:[point?.x,point?.y];
    if(![x,y].every(Number.isFinite))throw Error('가이드의 월드 좌표를 확인하세요.');
    const p=[x,y],fixed=Array.isArray(point)?point[2]:point?.height;
    if(fixed!==undefined&&(!Number.isFinite(fixed)||Math.abs(fixed)>100000))throw Error('고정할 가이드 높이를 확인하세요.');
    if(!vertices.length||!same(p,vertices.at(-1).p))vertices.push({p,fixed});
  }
  if(vertices.length<2)throw Error('가이드에 서로 다른 점을 두 개 이상 놓으세요.');
  let length=0;
  for(let i=1;i<vertices.length;i++){
    const a=vertices[i-1].p,b=vertices[i].p,d=distance(a,b);
    segments.push({a,b,ux:(b[0]-a[0])/d,uy:(b[1]-a[1])/d,length:d,s:length});
    length+=d;
  }
  const minX=Math.min(...vertices.map(({p})=>p[0])),minY=Math.min(...vertices.map(({p})=>p[1]));
  const maxX=Math.max(...vertices.map(({p})=>p[0])),maxY=Math.max(...vertices.map(({p})=>p[1]));
  return {segments,vertices,length,bounds:[minX,minY,maxX,maxY],closest(x,y){
    let nearest;
    for(const segment of segments){
      const candidate=project(segment,x,y);
      if(!nearest||candidate.distance<nearest.distance)nearest=candidate;
    }
    return nearest;
  }};
}

export {guide as terrainGuide};

function selection(grid,rect={x:0,y:0,width:grid.width,height:grid.height}) {
  const {x,y,width,height}=rect,{origin,cellMeters}=grid;
  if(![x,y,width,height].every(Number.isInteger)||x<0||y<0||width<1||height<1||x+width>grid.width||y+height>grid.height)
    throw Error('가이드가 적용될 선택 범위를 확인하세요.');
  return {x,y,right:x+width,bottom:y+height,
    world:[origin[0]+x*cellMeters,origin[1]+y*cellMeters,origin[0]+(x+width)*cellMeters,origin[1]+(y+height)*cellMeters]};
}

const inBounds=([x,y],[left,top,right,bottom],radius=0)=>
  x-radius>=left-EPS&&y-radius>=top-EPS&&x+radius<=right+EPS&&y+radius<=bottom+EPS;

function edgesIntersect(a,b,c,d) {
  const orientation=(x,y,p)=>cross(y[0]-x[0],y[1]-x[1],p[0]-x[0],p[1]-x[1]);
  if([0,1].some(i=>Math.max(a[i],b[i])+EPS<Math.min(c[i],d[i])||Math.max(c[i],d[i])+EPS<Math.min(a[i],b[i])))return false;
  const [p,q]=[c,d].map(v=>orientation(a,b,v)),[r,s]=[a,b].map(v=>orientation(c,d,v));
  return !((p>EPS&&q>EPS)||(p< -EPS&&q< -EPS)||(r>EPS&&s>EPS)||(r< -EPS&&s< -EPS));
}

function segmentGap(segment,c,d) {
  const {a,b}=segment;
  if(edgesIntersect(a,b,c,d))return 0;
  const span=distance(c,d);
  if(span<EPS)return project(segment,...c).distance;
  const other={a:c,ux:(d[0]-c[0])/span,uy:(d[1]-c[1])/span,length:span,s:0};
  return Math.min(project(segment,...c).distance,project(segment,...d).distance,
    project(other,...a).distance,project(other,...b).distance);
}

function convexContains([x,y],points) {
  let left=false,right=false;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length];
    const side=cross(b[0]-a[0],b[1]-a[1],x-a[0],y-a[1]);
    left||=side>EPS;right||=side< -EPS;
    if(left&&right)return false;
  }
  return true;
}

function hitsPolygon(segment,points,radius) {
  return convexContains(segment.a,points)||convexContains(segment.b,points)||
    points.some((p,i)=>segmentGap(segment,p,points[(i+1)%points.length])<=radius+EPS);
}

const issue=(code,message,points,extra)=>({code,message,points,...extra});
const result=(map,path,affected=0,issues=[],extra)=>({map,affected,length:path.length,issues,
  completedSpans:Number(!!map),skippedSpans:issues.length,...extra});

const corners=(x,y)=>[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];

function candidateCells(path,topology,radius) {
  const {grid:{width,height,origin,cellMeters},xy,cell}=topology;
  const candidates=new Map();
  // Segment-local rasterization keeps long winding guides off unrelated terrain.
  for(const segment of path.segments){
    const axisRange=(axis,max)=>[
      Math.max(0,Math.floor((Math.min(segment.a[axis],segment.b[axis])-radius-origin[axis])/cellMeters)),
      Math.min(max-1,Math.floor((Math.max(segment.a[axis],segment.b[axis])+radius-origin[axis])/cellMeters))];
    const [left,right]=axisRange(0,width),[top,bottom]=axisRange(1,height);
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
      const key=y*width+x,existing=candidates.get(key);
      const polygon=existing?.polygon??corners(x,y).map(([a,b])=>xy(a,b));
      if(!hitsPolygon(segment,polygon,radius))continue;
      if(existing)existing.segments.push(segment);
      else candidates.set(key,{x,y,cell:cell(x,y),polygon,segments:[segment]});
    }
  }
  return candidates;
}

function protectedCrossing(topology,path,region,radius) {
  for(const segment of path.segments){
    if(!inBounds(segment.a,region.world,radius)||!inBounds(segment.b,region.world,radius))
      return issue('bounds','가이드와 폭 전체를 편집 가능 영역 안에 놓으세요.',[segment.a,segment.b]);
  }
  const cells=candidateCells(path,topology,radius);
  for(const {x,y,segments} of cells.values()){
    for(const id of [`cliff:x:${x}:${y}`,`cliff:x:${x}:${y+1}`,`cliff:y:${x}:${y}`,`cliff:y:${x+1}:${y}`]){
      const edge=topology.edges.get(id);
      if(!edge)continue;
      const ends=edge.ends.map(p=>topology.xy(...p));
      if(segments.some(segment=>segmentGap(segment,...ends)<=radius+EPS))
        return issue('cliff','가이드가 기존 절벽과 만나는 구간입니다.',ends);
    }
  }
  const hole=[...cells.values()].find(cell=>cell.cell<0);
  if(hole)return issue('void','가이드에 지표가 없는 구간입니다.',hole.polygon);
}

function guideMask(path,topology,region,reach,{trimEnds=false,protect}={}) {
  const candidates=candidateCells(path,topology,reach),accepted=new Set(),queue=[];
  const {x:left,y:top,right,bottom}=region;
  const eligible=item=>item?.cell>=0&&item.x>=left&&item.x<right&&item.y>=top&&item.y<bottom;
  for(const item of candidates.values()){
    if(eligible(item)&&item.segments.some(segment=>hitsPolygon(segment,item.polygon,0))){
      accepted.add(item.cell);queue.push(item);
    }
  }
  const {width}=topology.grid;
  for(let i=0;i<queue.length;i++){
    const {x,y}=queue[i];
    for(const [dx,dy,axis,ex,ey] of [[-1,0,'y',x,y],[1,0,'y',x+1,y],[0,-1,'x',x,y],[0,1,'x',x,y+1]]){
      const next=candidates.get((y+dy)*width+x+dx);
      if(!eligible(next)||next.x!==x+dx||next.y!==y+dy||accepted.has(next.cell)||topology.edges.has(`cliff:${axis}:${ex}:${ey}`))continue;
      accepted.add(next.cell);queue.push(next);
    }
  }
  const vertices=new Map();
  for(const {x,y} of queue)for(const [vx,vy] of corners(x,y)){
    const index=topology.vertex(vx,vy);
    if(vertices.has(index)||topology.groups.has(index))continue;
    const inside=Math.min(vx-left,vy-top,right-vx,bottom-vy);
    if(inside<=0)continue;
    const fans=topology.fans(vx,vy).flat();
    if(fans.length!==4||!fans.every(c=>accepted.has(c)))continue;
    const xy=topology.xy(vx,vy);
    if(!inBounds(xy,region.world)||protect?.(xy,fans))continue;
    const at=path.closest(...xy);
    const tangent=(xy[0]-at.at[0])*at.ux+(xy[1]-at.at[1])*at.uy;
    if(trimEnds&&(at.s<EPS&&tangent< -EPS||at.s>path.length-EPS&&tangent>EPS))continue;
    vertices.set(index,{xy,at,border:inside});
  }
  return vertices;
}

function sketchSpan(source,path,{kind,width,amount,hardness,seed,detail,topology,region,protectedVertex}) {
  const half=width/2,{cellMeters}=source.grid,scale=Math.max(width*.7,cellMeters*3);
  const end=Math.min(path.length*.4,Math.max(cellMeters,half*.7));
  const map=structuredClone(source);
  let affected=0,tooHigh;
  for(const [index,{xy,at,border}] of guideMask(path,topology,region,half,{protect:protectedVertex})){
    if(at.distance>=half)continue;
    const side=at.distance/half;
    const shape=hardness==='hard'?(1-side)*smooth((1-side)*4):(1-side*side)**2;
    const taper=smooth(at.s/end)*smooth((path.length-at.s)/end)*smooth(border/2);
    const grain=terrainNoise(seed,xy[0]/scale,xy[1]/scale);
    const delta=(kind==='ridge'?1:-1)*amount*shape*taper*(1+detail*grain);
    if(Math.abs(delta)<=EPS)continue;
    const height=source.terrain.heights[index]+delta;
    if(Math.abs(height)>100000){tooHigh??=xy;continue;}
    map.terrain.heights[index]=height;affected++;
  }
  const skipped=tooHigh?[issue('height','허용 고도를 넘는 정점은 건너뛰었습니다.',[tooHigh])]:[];
  if(!affected&&skipped.length)return result(null,path,0,skipped);
  if(!affected)return result(null,path,0,[issue('empty','공유 경계와 절벽을 유지할 내부 정점이 없습니다. 폭이나 선택 영역을 넓히세요.',path.vertices.map(v=>v.p))]);
  return result(map,path,affected,skipped);
}

function pathSamples(path,spacing) {
  const samples=[];
  for(const [i,segment] of path.segments.entries()){
    const {a,b,s,length,ux,uy}=segment,n=Math.ceil(length/spacing);
    for(let j=0;j<n;j++)samples.push({p:a.map((v,k)=>interpolate(v,b[k],j/n)),s:s+j/n*length,ux,uy,
      vertex:j===0?path.vertices[i]:undefined});
  }
  const end=path.segments.at(-1);
  samples.push({p:end.b,s:path.length,ux:end.ux,uy:end.uy,vertex:path.vertices.at(-1)});
  return samples;
}

function splitGuide(path,spacing,blocker) {
  const samples=pathSamples(path,spacing),spans=[],skipped=[];
  let start=-1,prior;
  function keep(end) {
    if(start<0||start===end)return;
    const points=[];
    for(let i=start;i<=end;i++){
      const {p,vertex}=samples[i],fixed=i>0&&i<samples.length-1?vertex?.fixed:undefined;
      if(i===start||i===end||vertex)points.push(fixed===undefined?p:[...p,fixed]);
    }
    spans.push(guide(points));
  }
  for(let i=1;i<samples.length;i++){
    const {p:a,s}=samples[i-1],{p:b,s:end}=samples[i],length=end-s;
    const segment={a,b,s,length,ux:(b[0]-a[0])/length,uy:(b[1]-a[1])/length};
    const blocked=blocker({segments:[segment]},s,end);
    if(blocked){
      keep(i-1);start=-1;
      if(prior?.code===blocked.code&&prior.message===blocked.message)prior.points[1]=b;
      else{
        prior={...blocked,points:[a,b]};
        skipped.push(prior);
      }
    }else{
      if(start<0)start=i-1;
      prior=null;
    }
  }
  keep(samples.length-1);
  return {spans,skipped};
}

function obstacleCache(packet,topology,terrainSurfaceId,{allWater=false}={}) {
  const wet=new Map(),foundations=[];
  if(packet){
    const polygons=allWater||packet.cte.waterDepthLimit===undefined
      ?[...packet.editorWaters.values()].flatMap(row=>[...row.wetFaces.values()])
      :packet.cte.deepWater.map(row=>row.points);
    const {grid:{origin,cellMeters},cell}=topology;
    for(const polygon of polygons){
      // Every clipped water polygon belongs to one CTE triangle. Its
      // centroid is inside the source cell even when its first point is not.
      const xy=[0,1].map(axis=>polygon.reduce((sum,p)=>sum+p[axis],0)/polygon.length);
      const key=cell(...xy.map((value,i)=>Math.floor((value-origin[i])/cellMeters)));
      if(key<0)continue;
      if(!wet.has(key))wet.set(key,[]);
      wet.get(key).push(polygon);
    }
    for(const prop of packet.placements){
      if(!prop.blocksMovement)continue;
      const floor=packet.editorMovement.surfaceAt(prop.x,prop.y,Infinity,terrainSurfaceId);
      if(!floor||Math.abs(floor.z-prop.z)>=1.9)continue;
      foundations.push({prop,rings:prop.foundations?.map(ring=>ring.map(({x,y})=>[x,y]))});
    }
  }
  return {wet,foundations};
}

function waterIssue(cache,topology,path,half) {
  if(!cache.wet.size)return;
  for(const {cell,segments} of candidateCells(path,topology,half).values())
    for(const polygon of cache.wet.get(cell)??[]){
      const segment=segments.find(row=>hitsPolygon(row,polygon,half));
      if(segment)return issue('water','가이드가 보호한 수역과 겹치는 구간입니다.',[segment.a,segment.b]);
    }
}

function foundationIssue(cache,path,half) {
  for(const {prop,rings} of cache.foundations)for(const segment of path.segments){
    const overlaps=rings?rings.some(ring=>hitsPolygon(segment,ring,half)):
      project(segment,prop.x,prop.y).distance<=half+prop.radius+EPS;
    if(overlaps)return issue('foundation',`${prop.id}의 기초와 겹치는 구간입니다.`,[segment.a,segment.b]);
  }
}

function vertexProtection(cache,topology) {
  if(!cache.wet.size&&!cache.foundations.length)return undefined;
  const margin=topology.grid.cellMeters*Math.SQRT2;
  return (xy,cells)=>cells.some(cell=>cache.wet.has(cell))||
    cache.foundations.some(({prop,rings})=>{
      if(!rings)return Math.hypot(xy[0]-prop.x,xy[1]-prop.y)<=prop.radius+margin;
      return rings.some(ring=>hitsPolygon({a:xy,b:xy,ux:1,uy:0,length:0,s:0},ring,margin));
    });
}

function summarizeSpans(source,current,path,completedSpans,issues,extra) {
  let affected=0;
  const {materials,heights}=source.terrain;
  for(let i=0;i<heights.length;i++)if(Math.abs(current.terrain.heights[i]-heights[i])>EPS)affected++;
  for(let i=0;i<materials.length;i++)if(materials[i]!==current.terrain.materials[i])affected++;
  return result(affected?current:null,path,affected,issues,{completedSpans,skippedSpans:issues.length,...extra});
}

export function sketchTerrain(source,points,{kind='ridge',width=6,amount=3,hardness='soft',seed=1,detail=.15,rect,catalog={}}={}) {
  if(!['ridge','valley'].includes(kind)||!['soft','hard'].includes(hardness)||![width,amount,detail].every(Number.isFinite)||
      width<=0||width>200||amount<=0||amount>200||detail<0||detail>1||!Number.isInteger(seed)||seed<0||seed>0xffffffff)
    throw Error('능선·골짜기 폭과 고도, 가장자리, Seed 값을 확인하세요.');
  const path=guide(points),topology=cteTerrainTopology(source),region=selection(source.grid,rect);
  const shouldProtect=source.water.length||source.entities.some(row=>row.kind==='doodad');
  const packet=shouldProtect?buildCtePacket(source,catalog,{draft:true}):null;
  const cache=obstacleCache(packet,topology,source.terrain.surfaceId,{allWater:true});
  const blocker=path=>protectedCrossing(topology,path,region,0)??waterIssue(cache,topology,path,0)??foundationIssue(cache,path,0);
  const settings={kind,width,amount,hardness,seed,detail,topology,region,protectedVertex:vertexProtection(cache,topology)};
  const blocked=blocker(path);
  if(!blocked)return sketchSpan(source,path,settings);
  const spacing=Math.min(.55,source.grid.cellMeters*.42);
  if(path.length/spacing+path.segments.length>16000)return result(null,path,0,[blocked]);
  const {spans,skipped}=splitGuide(path,spacing,blocker);
  let current=source,completed=0;
  for(const span of spans){
    const changed=sketchSpan(current,span,settings);
    if(changed.map){current=changed.map;completed++;}
    skipped.push(...changed.issues);
  }
  return summarizeSpans(source,current,path,completed,skipped);
}

function gradeProfile(samples,slope,{fragment=false}={}) {
  const last=samples.length-1;
  const pins=[0,...samples.flatMap((sample,index)=>index>0&&index<last&&sample.vertex?.fixed!==undefined?[index]:[]),last];
  const heights=samples.map((sample,i)=>{
    if(i===0||i===last)return fragment?sample.vertex?.fixed??sample.floor.z:sample.floor.z;
    if(sample.vertex?.fixed!==undefined)return sample.vertex.fixed;
    let sum=0,weight=0;
    for(let j=Math.max(0,i-2);j<=Math.min(last,i+2);j++){
      const w=3-Math.abs(j-i);
      sum+=samples[j].floor.z*w;weight+=w;
    }
    return sum/weight;
  });
  const issues=[];
  let minLength=0;
  for(let i=1;i<pins.length;i++){
    const a=pins[i-1],b=pins[i];
    const span=samples[b].s-samples[a].s,required=Math.abs(heights[b]-heights[a])/slope;
    minLength+=required;
    if(required>span+EPS){
      const terrainDriven=Math.abs(samples[a].floor.z-heights[a])<EPS&&Math.abs(samples[b].floor.z-heights[b])<EPS;
      const steep=[];
      if(terrainDriven)for(let j=a+1;j<=b;j++){
        const from=samples[j-1],to=samples[j];
        if(Math.abs(to.floor.z-from.floor.z)<=slope*(to.s-from.s)+EPS)continue;
        const lastRange=steep.at(-1);
        if(lastRange?.[1]===from.s)lastRange[1]=to.s;
        else steep.push([from.s,to.s]);
      }
      issues.push(issue('length',`고정 높이 사이 ${span.toFixed(1)}m에 최소 ${required.toFixed(1)}m가 필요합니다.`,
        samples.slice(a,b+1).map(sample=>sample.p),{minLength:required,range:[samples[a].s,samples[b].s],steep}));
      continue;
    }
    // Keep a little slope budget for triangulation and turns when the two
    // fixed ends leave room. Every constrained interval stays reachable.
    const limit=Math.max(Math.abs(heights[b]-heights[a])/span,slope*.86);
    for(let j=a+1;j<b;j++){
      const left=(samples[j].s-samples[a].s)*limit,right=(samples[b].s-samples[j].s)*limit;
      heights[j]=clamp(heights[j],Math.max(heights[a]-left,heights[b]-right),Math.min(heights[a]+left,heights[b]+right));
      const delta=(samples[j].s-samples[j-1].s)*limit;
      heights[j]=clamp(heights[j],heights[j-1]-delta,heights[j-1]+delta);
    }
  }
  function at(s){
    let a=0,b=last;
    while(b-a>1){const mid=(a+b)>>1;if(samples[mid].s>s)b=mid;else a=mid;}
    return interpolate(heights[a],heights[b],clamp((s-samples[a].s)/(samples[b].s-samples[a].s),0,1));
  }
  return {at,pins:pins.map(i=>({...samples[i],z:heights[i]})),issues,minLength};
}

function surfaceConstraint(point,grid) {
  const [,index,half]=point.floor.triangleId.match(/\/cell\/(\d+)\/(\d+)$/)??[];
  // A remeshed face can cover several source halves. Pins constrain the
  // actual source triangle at the picked XY, not the replacement face ID.
  const {origin,cellMeters}=grid;
  const at=i=>(point.p[i]-origin[i])/cellMeters;
  const x=index===undefined?clamp(Math.floor(at(0)),0,grid.width-1):Number(index)%grid.width;
  const y=index===undefined?clamp(Math.floor(at(1)),0,grid.height-1):Math.floor(Number(index)/grid.width);
  const dx=clamp((point.p[0]-origin[0])/cellMeters-x,0,1),dy=clamp((point.p[1]-origin[1])/cellMeters-y,0,1);
  const ids=[y*(grid.width+1)+x,y*(grid.width+1)+x+1,(y+1)*(grid.width+1)+x+1,(y+1)*(grid.width+1)+x];
  return (half===undefined?dy>dx:Number(half))?[[ids[0],1-dy],[ids[2],dx],[ids[3],dy-dx]]:[[ids[0],1-dx],[ids[1],dx-dy],[ids[2],dy]];
}

function keepPins(map,mask,pins) {
  const constraints=pins.map(point=>({point,vertices:surfaceConstraint(point,map.grid)}));
  const heights=map.terrain.heights;
  const actual=vertices=>vertices.reduce((sum,[i,w])=>sum+heights[i]*w,0);
  // Match the source height at the actual XY, even when a pin lies inside
  // a triangle rather than precisely on one of the grid vertices.
  for(let pass=0;pass<24;pass++){
    let done=true;
    for(const {point,vertices} of constraints){
      const error=point.z-actual(vertices);
      if(Math.abs(error)<EPS)continue;
      done=false;
      const adjust=vertices.filter(([i,w])=>w>EPS&&mask.has(i));
      const weight=adjust.reduce((sum,[,w])=>sum+w*w,0);
      if(weight>EPS)for(const [i,w] of adjust)heights[i]+=error*w/weight;
    }
    if(done)break;
  }
  return constraints.filter(({point,vertices})=>Math.abs(point.z-actual(vertices))>1e-5).map(({point})=>
    issue('pin','공유 경계를 유지하면서 지정한 정확한 고도를 고정할 수 없습니다.',[point.p]));
}

function verifyGrade(packet,{path,cells,half,radius,slope,samples,pins,terrainSurfaceId,topology},cache) {
  const {editorCollision:collision,editorMovement:movement}=packet;
  const obstruction=waterIssue(cache,topology,path,half)??foundationIssue(cache,path,half);
  if(obstruction)return {issues:[obstruction]};
  for(const {p,z} of pins){
    const current=movement.surfaceAt(...p,Infinity,terrainSurfaceId);
    if(!current||Math.abs(current.z-z)>1e-5)
      return {issues:[issue('pin','고정 높이를 유지할 수 없는 지점입니다.',[p])]};
  }
  let measuredSlope=0;
  for(const field of cells.values()){
    const polygon=field.polygon,left=polygon[0][0],top=polygon[0][1],right=polygon[2][0],bottom=polygon[2][1];
    for(const face of collision.faces(left,top,right,bottom)){
      if(face.kind!=='ground')continue;
      const owner=Number(face.triangleId.split('/').at(-2));
      if(Number.isInteger(owner)&&owner!==field.cell)continue;
      if(!Number.isInteger(owner)&&!([...coveredGround(face.vertices,face.triangleId,packet.cte.grid)]
        .some(([i])=>i===field.cell)))continue;
      const xy=face.vertices.map(p=>[p.x,p.y]);
      if(!field.segments.some(segment=>hitsPolygon(segment,xy,half)))continue;
      const x=(xy[0][0]+xy[1][0]+xy[2][0])/3,y=(xy[0][1]+xy[1][1]+xy[2][1])/3;
      const {ux,uy}=path.closest(x,y),gx=-face.n.x/face.n.z,gy=-face.n.y/face.n.z;
      const longitudinal=Math.abs(gx*ux+gy*uy),transverse=Math.abs(-gx*uy+gy*ux);
      const angle=Math.atan(Math.max(longitudinal,transverse))/RAD;
      measuredSlope=Math.max(angle,measuredSlope);
      if(Math.max(longitudinal,transverse)>slope+EPS||Math.hypot(gx,gy)>Math.tan(MAX_WALK_SLOPE)+EPS){
        const text=`길 폭의 실제 삼각면 경사가 ${angle.toFixed(1)}°입니다. 길을 늘리거나 주변 지형을 다듬으세요.`;
        return {issues:[issue('slope',text,xy)],measuredSlope};
      }
    }
  }
  // Trace the center and lateral lanes with the actual movement solver and
  // actor footprint. A route around an obstruction is deliberately not accepted.
  const extent=half-radius,n=Math.min(16,Math.ceil(extent/Math.max(radius*1.65,.18)));
  for(let lane=-n;lane<=n;lane++){
    const offset=n?extent*lane/n:0;
    let prior;
    for(const sample of samples){
      const [x,y]=sample.p,p=[x-sample.uy*offset,y+sample.ux*offset];
      const support=movement.surfaceAt(...p,Infinity,terrainSurfaceId);
      const why=movement.standIssue(support,radius);
      if(why)return {issues:[issue('walk',`길 폭에서 보행이 막힙니다 (${why}).`,[p])],measuredSlope};
      if(prior){
        const walk=movement.walk(prior,support,radius);
        if(!walk.complete)return {issues:[issue('walk','길 폭 안에서 연속 보행 경로가 끊깁니다.',[[walk.point.x,walk.point.y],p])],measuredSlope};
      }
      prior=support;
    }
  }
  return {issues:[],measuredSlope};
}

function gradeSpan(source,path,settings,fragment=false) {
  const {half,slope,spacing,terrainSurfaceId,original,region,topology,catalog,paint,actorRadius,protectedVertex}=settings;
  const {cellMeters}=source.grid;
  const samples=pathSamples(path,spacing);
  for(const sample of samples){
    sample.floor=original.editorMovement.surfaceAt(...sample.p,Infinity,terrainSurfaceId);
    if(!sample.floor)return result(null,path,0,[issue('support','가이드에 공통 지표 지지면이 없습니다.',[sample.p])],{minLength:0});
  }
  const profile=gradeProfile(samples,slope,{fragment}),{minLength}=profile;
  if(profile.issues.length)return result(null,path,0,profile.issues,{minLength});
  const core=half+cellMeters*Math.SQRT2,shoulder=cellMeters*1.2;
  const mask=guideMask(path,topology,region,core+shoulder+cellMeters,
    fragment?{trimEnds:true,protect:protectedVertex}:undefined),map=structuredClone(source);
  for(const [index,{at,border}] of mask){
    const weight=(1-smooth((at.distance-core)/shoulder))*smooth(border/1.5);
    if(weight<=EPS)continue;
    const before=map.terrain.heights[index],height=interpolate(before,profile.at(at.s),weight);
    map.terrain.heights[index]=height;
  }
  if(!paint)for(const {p} of profile.pins)
    (map.terrain.supportPads??=[]).push([...p.slice(0,2),EPS]);
  const pinIssues=keepPins(map,mask,profile.pins);
  if(pinIssues.length)return result(null,path,0,pinIssues,{minLength});
  let affected=0;
  for(const [index,{xy}] of mask){
    const height=map.terrain.heights[index];
    if(Math.abs(height)>100000)return result(null,path,0,[issue('height','생성 높이가 지형 허용 범위를 넘습니다.',[xy])],{minLength});
    if(Math.abs(height-source.terrain.heights[index])>EPS)affected++;
  }
  const cells=candidateCells(path,topology,half);
  if(paint)for(const {x,y,cell} of cells.values()){
    const center=topology.xy(x+.5,y+.5);
    if(cell>=0&&inBounds(center,region.world)&&path.closest(...center).distance<=half+EPS&&map.terrain.materials[cell]!=='path'){
      map.terrain.materials[cell]='path';affected++;
    }
  }
  let compiled=buildCtePacket(map,catalog,{draft:true});
  if(!paint){
    // Unpainted paths still use the curved physical surface. Correct the
    // authored control heights against the actual pin heights after baking.
    for(let pass=0;pass<8;pass++){
      const pins=profile.pins.flatMap(point=>{
        const floor=compiled.editorMovement.surfaceAt(...point.p,Infinity,terrainSurfaceId);
        if(!floor||Math.abs(floor.z-point.z)<1e-5)return [];
        const reference=surfaceConstraint(point,map.grid).reduce((sum,[i,w])=>sum+map.terrain.heights[i]*w,0);
        return [{...point,z:reference+point.z-floor.z}];
      });
      if(!pins.length||keepPins(map,mask,pins).length)break;
      compiled=buildCtePacket(map,catalog,{draft:true});
    }
  }
  const preexisting=new Set(original.diagnostics.filter(row=>row.kind==='water').map(row=>row.id));
  const invalid=compiled.diagnostics.filter(row=>row.kind==='water'&&!preexisting.has(row.id));
  if(invalid.length)return result(null,path,0,invalid.map(row=>{
    const seed=source.water.find(({id})=>id===row.id)?.seed;
    return issue('domain',row.message,seed?[[seed.x,seed.y]]:[]);
  }),{minLength});
  const proof={path,cells,half,radius:actorRadius,slope,samples,pins:profile.pins,terrainSurfaceId,topology};
  const cache=obstacleCache(compiled,topology,terrainSurfaceId);
  const verification=verifyGrade(compiled,proof,cache);
  return result(verification.issues.length?null:map,path,verification.issues.length?0:affected,verification.issues,
    {minLength,measuredSlope:verification.measuredSlope,...(verification.issues.length?{}:{proof,compiled,cache})});
}

function failureWindows(issues,path,margin){
  return issues.flatMap(error=>{
    if(error.steep?.length)return error.steep.map(([start,end])=>({error,range:[start-margin,end+margin]}));
    if(error.range)return [{error,range:error.range}];
    if(!['slope','walk','pin','support','height','domain'].includes(error.code)||!error.points.length)return [];
    const distances=error.points.map(p=>path.closest(...p).s);
    return [{error,range:[Math.min(...distances)-margin,Math.max(...distances)+margin]}];
  });
}

export function gradeTerrain(source,points,{width=4,maxSlope=22,paint=true,rect,catalog={},actorRadius}={}) {
  actorRadius??=source.entities.reduce((widest,actor)=>actor?.kind==='unit'&&!actor.airborne
    ?Math.max(widest,Number.isFinite(actor.radius)?actor.radius:.36):widest,.28);
  if(![width,maxSlope,actorRadius].every(Number.isFinite)||width<actorRadius*2||width>40||actorRadius<=0||
      maxSlope<=0||maxSlope>MAX_WALK_SLOPE/RAD)
    throw Error('길 폭은 캐릭터 지름 이상이어야 하며 목표 경사는 0° 초과 35° 이하여야 합니다.');
  const path=guide(points),topology=cteTerrainTopology(source),region=selection(source.grid,rect);
  const half=width/2,{cellMeters}=source.grid,bounds=source.playBounds??selection(source.grid).world;
  const spacing=Math.min(.55,cellMeters*.42),slope=Math.tan(maxSlope*RAD),margin=half+cellMeters;
  if(path.length/spacing+path.segments.length>16000)throw Error('길 가이드가 너무 깁니다. 나눠서 평탄화하세요.');
  region.world=region.world.map((v,i)=>i<2?Math.max(v,bounds[i]):Math.min(v,bounds[i]));
  const original=buildCtePacket(source,catalog,{draft:true}),terrainSurfaceId=source.terrain.surfaceId;
  const cache=obstacleCache(original,topology,terrainSurfaceId);
  const blocker=path=>protectedCrossing(topology,path,region,half)
    ??waterIssue(cache,topology,path,half)??foundationIssue(cache,path,half);
  const settings={half,slope,spacing,terrainSurfaceId,original,region,topology,catalog,paint,actorRadius,
    protectedVertex:vertexProtection(cache,topology)};
  const blocked=blocker(path);
  const {proof,compiled,cache:verifiedCache,...whole}=blocked?result(null,path,0,[blocked],{minLength:0}):gradeSpan(source,path,settings);
  if(whole.map)return whole;
  const windows=failureWindows(whole.issues,path,margin);
  if(!blocked&&!windows.length)return whole;
  const split=(span,localWindows,check)=>splitGuide(span,spacing,(part,a,b)=>
    check?.(part)??localWindows.find(({range:[start,end]})=>a<end-EPS&&b>start+EPS)?.error);
  const {spans,skipped}=split(path,windows,blocked?blocker:undefined);
  if(!spans.length)return {...whole,skippedSpans:skipped.length,issues:blocked?skipped:whole.issues};
  let current=source,measuredSlope=0;
  const proofs=[];
  function trySpan(span){
    const trial=gradeSpan(current,span,settings,true);
    if(trial.map){
      const previous=proofs.map(proof=>verifyGrade(trial.compiled,proof,trial.cache));
      const broken=previous.find(row=>row.issues.length);
      if(!broken){
        current=trial.map;
        measuredSlope=Math.max(trial.measuredSlope,...previous.map(row=>row.measuredSlope));
        proofs.push(trial.proof);
        return;
      }
      skipped.push(issue('overlap','이 구간의 다듬기가 앞서 맞춘 길을 바꿉니다.',span.vertices.map(v=>v.p)));
      return;
    }
    const localWindows=failureWindows(trial.issues,span,margin);
    if(localWindows.length){
      const next=split(span,localWindows);
      if(next.skipped.length&&next.spans.length){
        skipped.push(...next.skipped);
        return next.spans;
      }
    }
    skipped.push(...trial.issues);
  }
  // A later localized check can expose another problem inside an already
  // shortened span. Keep the remaining pieces in their original order.
  const pending=spans.reverse();
  while(pending.length){
    const smaller=trySpan(pending.pop());
    if(smaller)pending.push(...smaller.reverse());
  }
  return summarizeSpans(source,current,path,proofs.length,skipped,{minLength:whole.minLength,measuredSlope});
}
