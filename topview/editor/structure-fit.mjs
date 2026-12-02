import {buildCtePacket, cteWaterGeometry, minimumCteConnectorRun} from '../src/cte/map.mjs';
import {containsFootprint} from '../src/cte/movement.mjs';
import {previewFlood, waterHalfRefs, wetPolygon} from '../src/cte/water.mjs';
import {fitWaterfall} from './waterfall-fit.mjs';
import {createTerrainStroke} from './terrain-edit.mjs';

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
  if(row.kind==='waterfall')return {};

  const link=compiled.cte.links.find(link=>link.id===row.id);
  if(!link)return {issue:{id:row.id,kind:'structures'}};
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
  if(issue.id===row.id){
    if(row.kind==='waterfall')return Error('낙수면이 다른 구조물과 겹치거나 폭포 주변에 두 수역을 연결할 공간이 부족합니다.');
    return Error(`${names[row.kind]} 양쪽에 접근로를 만들 수 없습니다. 양 끝을 조금 떨어뜨리거나 폭을 줄이세요.`);
  }
  const item={water:'수역',entities:'유닛 또는 장식물',structures:'구조물',locations:'위치'}[issue.kind]??'기존 배치';
  return Error(`${item} ${issue.id}에 영향이 있습니다. 끝점을 해당 항목에서 조금 옮기거나 구조물 폭을 줄이세요.`);
}

function axisFor(grid,start,end) {
  const a=Math.abs(end[0]-start[0])>=Math.abs(end[1]-start[1])?0:1,b=1-a;
  const {cellMeters:step,origin}=grid;
  const limits=[grid.width,grid.height];
  const gridIndex=(axis,value)=>Math.round((value-origin[axis])/step);
  const xy=(along,cross)=>a===0?[origin[0]+along*step,origin[1]+cross*step]
    :[origin[0]+cross*step,origin[1]+along*step];
  const vertex=(along,cross)=>a===0?[along,cross]:[cross,along];
  const first=gridIndex(a,start[a]),last=gridIndex(a,end[a]);
  const cross=((start[b]+end[b])/2-origin[b])/step;
  return {axis:a,first,last,lo:Math.min(first,last),hi:Math.max(first,last),
    cross,step,xy,vertex,alongLimit:limits[a],acrossLimit:limits[b]};
}

function cellsIn(axis,alongStart,alongEnd,crossStart,crossEnd) {
  const cells=[];
  for(let t=alongStart;t<alongEnd;t++)
    for(let u=crossStart;u<crossEnd;u++)cells.push(axis.vertex(t,u));
  return cells;
}

function stamp(map,cells,options) {
  const stroke=createTerrainStroke(map);
  stroke.apply(cells,options);
  stroke.finish();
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
  const axis=axisFor(source.grid,row.start,row.end);
  const {first,last,lo,hi,cross,step,xy,vertex,alongLimit,acrossLimit}=axis;
  const half=row.width/(2*step);
  const left=Math.floor(cross-half),right=Math.ceil(cross+half);
  if(lo<1||hi>=alongLimit||left<0||right>acrossLimit||hi-lo<2)
    throw Error(`격자 축에 맞춰 ${names[row.kind]}을 놓으려면 끝점 사이가 두 셀 이상이고, 양 끝 바깥쪽에 발판 한 셀씩이 필요합니다.`);

  const map=structuredClone(source),{terrain}=map,{width}=map.grid;
  const direction=Math.sign(last-first),length=(hi-lo)*step;
  const start=xy(first,cross),end=xy(last,cross);
  const initial=map.authoring?.initialHeight??0;
  const ends=[start,end].map(p=>ground(base,...p)?.z??initial);
  let wetPeak=-Infinity;
  for(let i=0,n=2*(hi-lo);i<=n;i++)for(const across of [-half,0,half]){
    const p=xy(first+(last-first)*i/n,cross+across);
    wetPeak=Math.max(wetPeak,base.editorCollision.support(...p,Infinity,face=>face.kind==='water')?.z??-Infinity);
  }
  let rise=ends[1]-ends[0];
  let z0=ends[0];
  if(row.kind!=='bridge'&&row.drop!==undefined){
    if(!Number.isFinite(row.drop)||row.drop<=0)throw Error('높이 차이는 0m보다 크게 입력하세요.');
    const minimum=minimumCteConnectorRun(row.kind,row.drop);
    if(length+1e-7<minimum)
      throw Error(`높이 차이 ${row.drop}m에는 양 끝 사이가 최소 ${Math.ceil(minimum*100)/100}m 필요합니다. 아래쪽 지점을 더 멀리 지정하세요.`);
    rise=-row.drop;
  }else{
    const highLimit=row.kind==='stairs'?Math.max(.24,Math.floor(length/.38-1)*.24):length*.4;
    if(row.kind!=='bridge'&&Math.abs(rise)<.12)rise=Math.min(1.2,highLimit,length*.25);
    rise=clamp(rise,-highLimit,highLimit);
    z0=(ends[0]+ends[1]-rise)/2;
  }
  let z1=z0+rise;
  const clearance=Math.max(0,wetPeak+.15-Math.min(z0,z1));
  z0+=clearance;z1+=clearance;
  const treads=Math.ceil(Math.abs(rise)/.24)+1;
  const cut=row.kind==='stairs'?Math.max(.65,Math.abs(rise)*(step/length+treads*step/length)+.2)
    :Math.min(1.4,Math.max(.65,length*.12));

  const cells=cellsIn(axis,lo-1,hi+1,left,right);
  if(terrain.cliffEdges.length)stamp(map,cells,{tool:'eraseCliff'});
  // Make both approaches dry and walkable. The interior is lowered so
  // the authored surface, rather than its old ground, carries movement.
  for(const [x,y] of [...cellsIn(axis,lo-1,lo,left,right),...cellsIn(axis,hi,hi+1,left,right)])
    map.terrain.voidMask[y*width+x]=false;
  for(let u=left;u<=right;u++)for(let t=lo-1;t<=hi+1;t++){
    const [x,y]=vertex(t,u),i=y*(width+1)+x;
    const ratio=clamp((t-first)*direction/(hi-lo),0,1);
    const z=z0+(z1-z0)*ratio;
    map.terrain.heights[i]=t<=lo||t>=hi?z:Math.min(map.terrain.heights[i],z-cut);
  }
  const fitted={...row,start,end,...(row.kind==='bridge'?{deckLift:row.deckLift??.025}:{})};
  map.structures.push(fitted);
  const changed=cellsIn(axis,Math.max(0,lo-2),Math.min(alongLimit,hi+2),
    Math.max(0,left-1),Math.min(acrossLimit,right+1));
  return {map,row:fitted,changed};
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
    const candidate={...source,structures:[...source.structures,row]};
    if(!inspect(candidate,row,original,catalog).issue)return candidate;
  }

  try{
    const fitted=row.kind==='waterfall'?fitWaterfall(source,row,original):connectorFooting(source,row,original);
    let {issue}=inspect(fitted.map,fitted.row,original,catalog);
    if(issue?.kind==='water'&&fitted.changed){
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
