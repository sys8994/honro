import {buildCtePacket, cteTerrainTopology, cteWaterGeometry, minimumCteConnectorRun} from '../src/cte/map.mjs';
import {containsFootprint, MAX_WALK_SLOPE} from '../src/cte/movement.mjs';
import {previewFlood, waterHalfRefs, wetPolygon} from '../src/cte/water.mjs';
import {fitWaterfall} from './waterfall-fit.mjs';

const EPS=1e-7;
const names={bridge:'교량',stairs:'계단',ramp:'경사로',waterfall:'폭포'};
const point=value=>Array.isArray(value)&&value.length===2&&value.every(Number.isFinite);
const key=({id,kind,message})=>JSON.stringify([id,kind,message]);
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const ground=(packet,x,y)=>packet.editorCollision.support(x,y,Infinity,face=>face.kind==='ground');

function inspect(source,row,original,catalog) {
  const compiled=buildCtePacket(source,catalog,{draft:true});
  const own=compiled.diagnostics.find(issue=>issue.id===row.id&&issue.kind==='structures');
  if(own)return {issue:own};
  const before=new Set(original.diagnostics.filter(issue=>issue.kind==='water').map(key));
  const waterIssue=compiled.diagnostics.find(issue=>issue.kind==='water'&&!before.has(key(issue)));
  if(waterIssue)return {issue:waterIssue};
  if(compiled.hydrology&&original.hydrology){
    const blocking=new Set(['blocked-ramp','blocked-deck','dry-seed','level-conflict','seed-conflict','membership-split']);
    const previous=new Set(original.hydrology.diagnostics.map(key));
    const newIssue=compiled.hydrology.diagnostics.find(issue=>blocking.has(issue.code)&&!previous.has(key(issue)));
    if(newIssue)return {issue:{...newIssue,kind:'water'}};
    const changed=original.hydrology.outlets.find(outlet=>{
      const next=compiled.hydrology.outlets.find(candidate=>candidate.id===outlet.id);
      return !next||Math.abs(next.width-outlet.width)>.01||
        outlet.receivers.some(id=>!next.receivers.includes(id));
    });
    if(changed)return {issue:{id:changed.from,kind:'water',message:'기존 상류 유출구 또는 하류 연결이 바뀝니다.'}};
  }
  if(row.kind==='waterfall')return {};

  const link=compiled.cte.links.find(link=>link.id===row.id);
  if(!link)return {issue:{id:row.id,kind:'structures'}};
  if(row.kind==='bridge'){
    const frame=connectorFrame(row);
    const underside=t=>link.endZ[0]+(link.endZ[1]-link.endZ[0])*t/link.length-.18;
    if(highestWater(compiled,frame,0,link.length,underside)>EPS)
      return {issue:{id:row.id,kind:'structures',message:'상판 아래에 물이 지나갈 여유가 필요합니다.'}};
  }
  const radius=.26;
  const points=[-radius-.05,link.length+radius+.05].map(t=>({
    x:link.start[0]+t*link.dir[0],y:link.start[1]+t*link.dir[1]
  }));
  if(points.every(p=>containsFootprint(compiled.cte.playBounds,p,radius))){
    const movement=compiled.editorMovement;
    const [first,last]=points.map(({x,y})=>movement.surfaceAt(x,y,Infinity,source.terrain.surfaceId));
    if(!first||!last||!movement.walk(first,last,radius).complete||!movement.walk(last,first,radius).complete)
      return {issue:{id:row.id,kind:'entrance'}};
  }
  return {};
}

function placementError(issue,row) {
  if(issue.kind==='water'&&issue.message)return Error(issue.message);
  if(issue.id===row.id){
    if(row.kind==='waterfall')return Error('낙수면이 다른 구조물과 겹치거나 폭포 주변에 두 수역을 연결할 공간이 부족합니다.');
    if(issue.message?.startsWith('상판'))return Error(issue.message);
    if(issue.message?.includes('connector overlaps'))return Error('구조물의 폭이 기존 구조물과 겹칩니다. 양 끝이나 폭을 조정하세요.');
    if(issue.message?.includes('connector intersects'))return Error('통과 면이 지면이나 물과 겹칩니다. 양 끝을 옮겨 높이 여유를 확보하세요.');
    if(issue.message?.includes('stair tread'))return Error('경사 또는 발디딤 폭이 부족합니다. 양 끝을 더 떨어뜨리세요.');
    return Error(`${names[row.kind]} 양쪽에 접근로를 만들 수 없습니다. 양 끝을 조금 떨어뜨리거나 폭을 줄이세요.`);
  }
  const item={water:'수역',entities:'유닛 또는 장식물',structures:'구조물',locations:'위치'}[issue.kind]??'기존 배치';
  return Error(`${item} ${issue.id}에 영향이 있습니다. 끝점을 해당 항목에서 조금 옮기거나 구조물 폭을 줄이세요.`);
}

/** Position snapping is independent of angle snapping. Once an angle is
 * chosen, keep the requested run and place its end on the actual ray. */
export function connectorEnd(start,end,directions) {
  const steps=Number(directions);
  if(steps!==8&&steps!==16)return end;
  const dx=end[0]-start[0],dy=end[1]-start[1],run=Math.hypot(dx,dy),increment=2*Math.PI/steps;
  const angle=Math.round(Math.atan2(dy,dx)/increment)*increment;
  return [start[0]+Math.cos(angle)*run,start[1]+Math.sin(angle)*run];
}

function connectorFrame(row) {
  const {start,end,width}=row,half=width/2;
  const dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy),cos=dx/length,sin=dy/length;
  return {length,half,
    world:(t,u=0)=>[start[0]+cos*t-sin*u,start[1]+sin*t+cos*u],
    local:([x,y,z=0])=>{
      const u=x-start[0],v=y-start[1];
      return [u*cos+v*sin,-u*sin+v*cos,z];
    }
  };
}

// Clip an actual triangle against the rotated rectangle in its local
// frame. Boundary-touching faces participate so both sides of an oblique
// end line are assigned the same footing plane.
function clipRect(triangle,from,to,half) {
  let polygon=triangle;
  for(const [axis,edge,dir] of [[0,from,1],[0,to,-1],[1,-half,1],[1,half,-1]]){
    const next=[];
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length];
      const za=dir*(a[axis]-edge),zb=dir*(b[axis]-edge);
      if(za>=-EPS)next.push(a);
      if(za>EPS&&zb<-EPS||za<-EPS&&zb>EPS){
        const t=za/(za-zb);
        next.push(a.map((v,k)=>v+(b[k]-v)*t));
      }
    }
    polygon=next;
  }
  return polygon;
}

function worldBox(frame,from,to,half=frame.half) {
  const points=[from,to].flatMap(t=>[-half,half].map(u=>frame.world(t,u)));
  const x=points.map(p=>p[0]),y=points.map(p=>p[1]);
  return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];
}

function highestWater(packet,frame,from,to,reference=()=>0) {
  let peak=-Infinity;
  for(const face of packet.editorCollision.faces(...worldBox(frame,from,to))){
    if(face.kind!=='water'||face.n.z<=EPS)continue;
    const polygon=clipRect(face.vertices.map(p=>frame.local([p.x,p.y,p.z])),from,to,frame.half);
    for(const p of polygon)peak=Math.max(peak,p[2]-reference(p[0]));
  }
  return peak;
}

export function connectorPlacementIssue(source,row,bounds) {
  const frame=connectorFrame(row),{length,half,world}=frame;
  if(length<source.grid.cellMeters/2)return '시작점과 끝점을 조금 더 떨어뜨리세요.';
  if(!Number.isFinite(half)||half<.4)return '구조물 폭은 0.8m 이상이어야 합니다.';
  if([0,length].some(t=>[-half,half].some(u=>{
    const [x,y]=world(t,u);return !containsFootprint(bounds,{x,y});
  })))return '구조물 전체 폭이 들어오도록 지도 안쪽에서 양 끝을 지정하세요.';
  if(row.kind!=='bridge'&&row.drop!==undefined){
    if(!Number.isFinite(row.drop)||row.drop<=0)return '높이 차이는 0m보다 크게 입력하세요.';
    const minimum=minimumCteConnectorRun(row.kind,row.drop);
    if(length+EPS<minimum)
      return `높이 차이 ${row.drop}m에는 양 끝 사이가 최소 ${Math.ceil(minimum*100)/100}m 필요합니다. 아래쪽 지점을 더 멀리 지정하세요.`;
  }
  return '';
}

function refitWater(map,changedCells,waterIds) {
  const area=new Set(changedCells.map(p=>p.join(',')));
  const geometry=cteWaterGeometry(map);
  for(const row of map.water.filter(row=>waterIds.has(row.id))){
    const outside=row.cells.filter(p=>!area.has(p.join(',')));
    let ref;
    for(const p of waterHalfRefs(row)){
      const stable=!area.has(p.slice(0,2).join(','));
      if(ref&&!stable)continue;
      const i=geometry.cell(...p.slice(0,2));
      const polygon=wetPolygon(geometry.cells[i]?.[p[2]],row.level);
      if(!polygon.length)continue;
      ref={x:polygon.reduce((sum,v)=>sum+v[0],0)/polygon.length,
        y:polygon.reduce((sum,v)=>sum+v[1],0)/polygon.length,triangle:p};
      if(stable)break;
    }
    if(!ref)return false;
    const options={excludeId:row.id};
    const outsideKeys=new Set(outside.map(p=>p.join(',')));
    let fill;
    for(const seed of [row.seed,ref].filter(Boolean)){
      try{
        const candidate=previewFlood(geometry,map.water,seed,row.level,options);
        const kept=new Set(candidate.cells.map(p=>p.join(',')));
        if(outside.some(p=>!kept.has(p.join(',')))||
          candidate.cells.some(p=>!area.has(p.join(','))&&!outsideKeys.has(p.join(',')))||
          candidate.contacts.some(c=>c.kind!=='cliff'))continue;
        fill=candidate;
        break;
      }catch{}
    }
    if(!fill)return false;
    row.cells=fill.cells;
    if(depthWater(map)){
      row.halves=fill.halves;row.seed=fill.seed;
    }
  }
  return true;
}

function connectorFooting(source,row,base) {
  const frame=connectorFrame(row),{length,half,world,local}=frame;
  const {width,height,origin,cellMeters:step}=source.grid;
  const reach=Math.max(.62,step*.68),outer=.28;
  // At least this much solid approach is needed outside each end. The
  // actual full-width support is checked with the existing compiler.
  if([-reach,length+reach].some(t=>[-half,half].some(u=>{
    const [x,y]=world(t,u);return !containsFootprint(base.bounds,{x,y});
  })))throw Error('양 끝 바깥쪽에 발판 한 셀씩이 필요합니다. 끝점을 지도 안쪽으로 옮기세요.');

  const map=structuredClone(source),{terrain}=map;
  const topology=cteTerrainTopology(source),heights=source.terrain.heights;
  const ends=[row.start,row.end].map(p=>ground(base,...p)?.z??(map.authoring?.initialHeight??0));
  const [first,last]=ends;
  const fitted={...row,...(row.kind==='bridge'?{deckLift:row.deckLift??.025}:{})};
  const limit=length*.40;
  let rise=row.drop!==undefined?-row.drop:clamp(last-first,-limit,limit);
  if(row.kind!=='bridge'&&row.drop===undefined&&Math.abs(rise)<.12)
    rise=-Math.min(1.2,length*.25,limit);
  let z0=row.drop!==undefined?first:(first+last-rise)/2;
  const wet=highestWater(base,frame,0,length);
  // Keep the river bed if its existing surface fits under the deck.
  // Vertical waterfall faces are separate and checked after compilation.
  const lift=fitted.deckLift??0;
  z0+=Math.max(0,wet+(row.kind==='bridge'?.21:.10)-Math.min(z0,z0+rise)-lift);
  const z1=z0+rise;
  const grade=rise/length;
  const walkLimit=Math.tan(MAX_WALK_SLOPE)-.015;
  const entrySlope=Math.min(-.22,grade-.04),exitSlope=Math.max(.22,grade+.04);
  if(row.kind!=='bridge'&&Math.max(-entrySlope,exitSlope)>walkLimit+EPS)
    throw Error('끝점의 진입 경사를 확보하기 어렵습니다. 양 끝을 조금 더 떨어뜨리세요.');
  const startPlane=t=>z0+Math.max(-walkLimit,entrySlope)*t;
  const endPlane=t=>z1+Math.min(walkLimit,exitSlope)*(t-length);

  const box=worldBox(frame,-reach-step,length+reach+step,half+outer+step);
  const grid=(world,axis)=>Math.floor((world-origin[axis])/step);
  const x0=clamp(grid(box[0],0),0,width-1),y0=clamp(grid(box[1],1),0,height-1);
  const x1=clamp(grid(box[2],0),0,width-1),y1=clamp(grid(box[3],1),0,height-1);
  const planned=new Map(),changed=new Set();
  function assign(index,value,end=0) {
    const prior=planned.get(index);
    if(prior?.end&&end&&prior.end!==end&&Math.abs(prior.value-value)>EPS)
      throw Error('회전한 두 발판 사이에 공간이 부족합니다. 양 끝을 더 떨어뜨리세요.');
    if(!prior||end)planned.set(index,{value,end});
    else if(!prior.end&&value<prior.value)prior.value=value;
  }
  // An axis-aligned footing on a grid line already has a complete
  // outside fan. Do not claim the cell on the interior of both ends.
  const axis=row.start[0]===row.end[0]?1:row.start[1]===row.end[1]?0:-1;
  const aligned=row.drop!==undefined&&axis>=0&&[row.start,row.end].every(p=>{
    const u=(p[axis]-origin[axis])/step;
    return Math.abs(u-Math.round(u))<EPS;
  });
  const field=(t,z)=>{
    const deck=z0+grade*t+lift;
    const clearance=row.kind==='stairs'?.31:row.kind==='bridge'?.195:.14;
    return Math.min(z,(aligned?Math.min(z0,z1):deck)-clearance);
  };
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    if(topology.cell(x,y)<0)continue;
    const corners=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
    for(const fan of [[0,1,2],[0,2,3]]){
      const vertices=fan.map(i=>corners[i]),inds=vertices.map(p=>topology.vertex(...p));
      const triangle=vertices.map(p=>local(topology.xy(...p)));
      const atStart=(!aligned||triangle.every(([t])=>t<=EPS))&&clipRect(triangle,-reach,.025,half+outer).length>0;
      const atEnd=(!aligned||triangle.every(([t])=>t>=length-EPS))&&clipRect(triangle,length-.025,length+reach,half+outer).length>0;
      const interior=clipRect(triangle,0,length,half).length>0;
      if(!atStart&&!atEnd&&!interior)continue;
      for(const [i,[t]] of triangle.entries()){
        const index=inds[i];
        if(atStart)assign(index,aligned?z0:startPlane(t),-1);
        if(atEnd)assign(index,aligned?z1:endPlane(t),1);
        if(interior&&!atStart&&!atEnd)assign(index,field(t,heights[index]));
      }
    }
  }
  // The exact plane ends at its outermost triangle. Feather its dry
  // neighboring vertices without moving the footing or touching a fan.
  const blend=new Map();
  for(const [index,{value,end}] of planned){
    if(!end||Math.abs(value-heights[index])<=EPS||topology.groups.has(index))continue;
    const x=index%(width+1),y=Math.floor(index/(width+1));
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const u=x+dx,v=y+dy,j=topology.vertex(u,v);
      if(u<0||v<0||u>width||v>height||planned.has(j)||topology.groups.has(j))continue;
      const active=dx?[topology.cell(Math.min(x,u),y-1),topology.cell(Math.min(x,u),y)]:
        [topology.cell(x-1,Math.min(y,v)),topology.cell(x,Math.min(y,v))];
      if(active.every(c=>c<0))continue;
      const edge=topology.xy(u,v);
      const [t]=local(edge);
      if(end<0?t>=0:t<=length)continue;
      const water=base.editorCollision.support(...edge,Infinity,face=>face.kind==='water');
      if(water?.z>heights[j]+EPS)continue;
      const [sum,count]=blend.get(j)??[0,0];
      blend.set(j,[sum+(value-heights[index]),count+1]);
    }
  }
  for(const [index,[sum,count]] of blend)assign(index,heights[index]+sum/count*.3);
  for(const [index,{value}] of planned){
    if(Math.abs(value-heights[index])<=EPS)continue;
    if(topology.groups.has(index))
      throw Error('접근로가 기존 절벽과 겹칩니다. 절벽을 피해 양 끝을 옮기세요.');
    const x=index%(width+1),y=Math.floor(index/(width+1));
    terrain.heights[index]=value;
    for(const dy of [-1,0])for(const dx of [-1,0])
      if(topology.cell(x+dx,y+dy)>=0)changed.add((y+dy)*width+x+dx);
  }
  map.structures.push(fitted);
  return {map,row:fitted,changed:[...changed].map(cell=>[cell%width,Math.floor(cell/width)])};
}

function depthWater(source) {
  return source.waterPolicy==='depth'||source.water.some(row=>row.halves!==undefined)||
    source.structures.some(row=>row.kind==='waterfall'&&row.lip!==undefined);
}

/** Install a validated structure and its support as one editable change. */
export function fitStructure(source,row,catalog={},original=buildCtePacket(source,catalog,{draft:true})) {
  if(!Object.hasOwn(names,row?.kind)||typeof row.id!=='string'||!point(row.start)||!point(row.end))
    throw Error('구조물 종류와 시작점·끝점을 확인하세요.');
  const len=Math.hypot(row.end[0]-row.start[0],row.end[1]-row.start[1]);
  if(len<source.grid.cellMeters/2)throw Error('시작점과 끝점을 조금 더 떨어뜨리세요.');
  if([row.start,row.end].some(([x,y])=>!containsFootprint(original.bounds,{x,y})))
    throw Error('지도 안에서 양 끝점을 선택하세요.');
  if(!Number.isFinite(row.width)||row.width<.8||
    row.width>Math.min(original.bounds[2]-original.bounds[0],original.bounds[3]-original.bounds[1]))
    throw Error('구조물 폭은 0.8m 이상이며 지도 너비 안에 들어와야 합니다.');

  if(row.kind!=='waterfall'){
    const issue=connectorPlacementIssue(source,row,original.bounds);
    if(issue)throw Error(issue);
  }

  if(row.kind!=='waterfall'){
    const candidate={...source,structures:[...source.structures,row]};
    if(!inspect(candidate,row,original,catalog).issue)return candidate;
  }

  try{
    const fitted=row.kind==='waterfall'?fitWaterfall(source,row,original):connectorFooting(source,row,original);
    let {issue}=inspect(fitted.map,fitted.row,original,catalog);
    if(issue?.kind==='water'&&fitted.changed&&source.hydrology?.mode!=='auto'){
      const area=new Set(fitted.changed.map(p=>p.join(',')));
      const wetIds=new Set(source.water.filter(w=>w.cells.some(p=>area.has(p.join(',')))).map(w=>w.id));
      if(refitWater(fitted.map,fitted.changed,wetIds))
        ({issue}=inspect(fitted.map,fitted.row,original,catalog));
    }
    if(issue)throw placementError(issue,fitted.row);
    return fitted.map;
  }catch(error){
    if(/^(cliff:|cliff vertex|splitVertices|cliffEdges )/.test(error.message))
      throw Error('기존 절벽 접합부와 구조물의 경계가 겹칩니다. 구조물 위치를 한 셀 옮겨 보세요.');
    throw error;
  }
}
