import {cteTerrainTopology, cteWaterGeometry} from '../src/cte/map.mjs';
import {previewFlood, waterCells, waterHalfRefs, wetPolygon} from '../src/cte/water.mjs';
import {uniqueId} from './document.mjs';

const EPS=1e-7;
const xyKey=p=>p.join(',');
const corners=(x,y)=>[[x,y],[x+1,y],[x,y+1],[x+1,y+1]];
const boundaries=(x,y)=>[
  [[x-1,y],{x,y,axis:'y'}],[[x+1,y],{x:x+1,y,axis:'y'}],
  [[x,y-1],{x,y,axis:'x'}],[[x,y+1],{x,y:y+1,axis:'x'}]
];

function fallLayout({origin,cellMeters:d,width,height},upper,lower,span) {
  const along=Math.abs(lower[0]-upper[0])>=Math.abs(lower[1]-upper[1])?0:1;
  const across=1-along;
  const toGrid=([x,y])=>[(x-origin[0])/d,(y-origin[1])/d];
  const [head,tail]=[upper,lower].map(toGrid);
  const forward=head[along]<tail[along];
  const limit=[width,height];
  const seam=Math.round((head[along]+tail[along])/2);
  if(seam<2||seam+2>limit[along]||seam<Math.min(head[along],tail[along])-EPS||
    seam>Math.max(head[along],tail[along])+EPS)
    throw Error('상류와 하류 사이에 격자 경계가 오도록 두 점을 떨어뜨리고, 지도 가장자리에서 안쪽으로 옮기세요.');
  const center=(head[across]+tail[across])/2;
  const l=center-span/(2*d),r=center+span/(2*d);
  const at=(s,t)=>along===0?[s,t]:[t,s];
  const world=(s,t)=>at(s,t).map((v,i)=>origin[i]+v*d);
  function basin(p,before){
    const edge=Math.floor(p[along]);
    const start=before?Math.min(edge,seam-1):seam;
    const end=before?seam:Math.max(edge+1,seam+1);
    const left=Math.min(Math.floor(l+EPS),Math.floor(p[across]));
    const right=Math.max(Math.ceil(r-EPS),Math.floor(p[across])+1);
    if(start<1||end>=limit[along]||left<1||right>=limit[across])
      throw Error('폭포 수역 둘레에 둑을 만들 공간이 필요합니다. 두 점을 지도 안쪽으로 옮기거나 폭을 줄이세요.');
    const cells=[];
    for(let s=start;s<end;s++)for(let t=left;t<right;t++)cells.push(at(s,t));
    const [x,y]=world(before?seam-.5:seam+.5,Math.max(left+.1,Math.min(right-.1,p[across])));
    return {cells,seed:{x,y}};
  }
  return {pools:[basin(head,forward),basin(tail,!forward)],lip:[world(seam,l),world(seam,r)],
    flow:at(forward ? .45 : -.45,0)};
}

function shapeBasins(map,basins,oldOwners) {
  const {terrain,grid:{width}}=map;
  const prior=cteTerrainTopology(map);
  const rims=new Map(),vertices=new Map();
  const seams=new Map(terrain.cliffEdges.map(edge=>[xyKey([edge.axis,edge.x,edge.y]),edge]));
  const mark=([x,y])=>vertices.set(prior.vertex(x,y),[x,y]);
  for(const [address,pool] of basins){
    const [x,y]=address.split(',').map(Number);
    if(prior.cell(x,y)<0)throw Error('폭포의 수역에는 지면이 필요합니다. 빈 지형에서 조금 안쪽을 선택하세요.');
    corners(x,y).forEach(mark);
    for(const [neighbor,edge] of boundaries(x,y)){
      if(prior.cell(...neighbor)<0)
        throw Error('물이 빈 지형에 닿습니다. 폭포 수역 둘레에 지면 한 셀을 남겨 주세요.');
      const key=xyKey(neighbor),seamKey=xyKey([edge.axis,edge.x,edge.y]);
      const neighborPool=basins.get(key),oldWater=oldOwners.get(key);
      if((neighborPool?.id??oldWater)===pool.id)seams.delete(seamKey);
      else seams.set(seamKey,seams.get(seamKey)??edge);
      if(!neighborPool&&!oldWater){
        rims.set(key,Math.max(rims.get(key)??-Infinity,pool.level+.2));
        corners(...neighbor).forEach(mark);
      }
    }
  }
  terrain.cliffEdges=[...seams.values()];
  const next=cteTerrainTopology(map,{ignoreOverrides:true});
  terrain.splitVertices=terrain.splitVertices.filter(p=>!vertices.has(prior.vertex(p.x,p.y)));
  for(const [index,[x,y]] of vertices){
    const fans=next.fans(x,y);
    const heights=fans.map(fan=>{
      const keys=fan.map(cell=>xyKey([cell%width,Math.floor(cell/width)]));
      const pool=keys.map(key=>basins.get(key)).find(Boolean);
      if(pool)return pool.bed;
      const height=Math.max(...fan.map(c=>prior.corner(x,y,c)[2]));
      // A shared fan on an existing wet bank keeps supporting its original water.
      return keys.some(key=>oldOwners.has(key))?height:
        Math.max(height,...keys.map(key=>rims.get(key)??-Infinity));
    });
    if(!heights.length)continue;
    terrain.heights[index]=heights[0];
    for(let i=1;i<fans.length;i++)if(Math.abs(heights[i]-heights[0])>EPS){
      const cell=fans[i][0];
      terrain.splitVertices.push({x,y,cellX:cell%width,cellY:Math.floor(cell/width),z:heights[i]});
    }
  }
}

function wetSeed(geometry,ref,level) {
  const [x,y,half]=ref;
  const polygon=wetPolygon(geometry.cells[geometry.cell(x,y)]?.[half],level);
  return polygon.length?{x:polygon.reduce((sum,p)=>sum+p[0],0)/polygon.length,
    y:polygon.reduce((sum,p)=>sum+p[1],0)/polygon.length,triangle:ref}:null;
}

function fitWaterRows(map,basins,pools,flow) {
  const geometry=cteWaterGeometry(map),byId=new Map(pools.map(pool=>[pool.id,pool]));
  const affected=new Set();
  map.water=map.water.flatMap(row=>{
    if(!row.cells.some(p=>basins.has(xyKey(p)))&&!byId.has(row.id))return [row];
    affected.add(row.id);
    const refs=waterHalfRefs(row).filter(p=>!basins.has(xyKey(p.slice(0,2)))&&wetSeed(geometry,p,row.level));
    if(!refs.length)return [];
    return [{...row,cells:waterCells(refs),halves:refs,seed:wetSeed(geometry,refs[0],row.level)}];
  });
  const existing=new Map(map.water.map(row=>[row.id,row]));
  for(const pool of pools){
    const prior=existing.get(pool.id);
    const area=new Set([...pool.cells,...prior?.cells??[]].map(xyKey));
    const fill=previewFlood(geometry,map.water,pool.seed,pool.level,{excludeId:pool.id});
    const faces=new Set(fill.halves.map(xyKey));
    if(fill.openEdges.length||fill.cells.some(p=>!area.has(xyKey(p)))||
      fill.contacts.some(contact=>contact.kind!=='cliff')||prior?.halves.some(ref=>!faces.has(xyKey(ref))))
      throw Error('폭포 수역이 기존 물길을 가르거나 넘칩니다. 두 점을 옮기거나 폭을 줄여 주세요.');
    const row={...pool.reuse,id:pool.id,level:pool.level,flow:pool.reuse?.flow??flow,
      cells:fill.cells,halves:fill.halves,seed:fill.seed};
    map.water=[...map.water.filter(water=>water.id!==row.id),row];
    affected.delete(row.id);
  }
  for(const row of map.water)if(affected.has(row.id)){
    const fill=previewFlood(geometry,map.water,row.seed,row.level,{excludeId:row.id});
    const cells=new Set(row.cells.map(xyKey)),faces=new Set(fill.halves.map(xyKey));
    if(fill.cells.every(p=>cells.has(xyKey(p)))&&row.halves.every(p=>faces.has(xyKey(p)))&&
      fill.contacts.every(contact=>contact.kind==='cliff'))Object.assign(row,{cells:fill.cells,halves:fill.halves,seed:fill.seed});
  }
}

/** Shape the clicked upper and lower pool, then find the actual wet lip. */
export function fitWaterfall(source,row,base) {
  if(!Number.isFinite(row.width)||row.width<.8||!Number.isFinite(row.drop)||row.drop<.05)
    throw Error('폭포의 폭은 0.8m 이상, 높이차는 0.05m 이상으로 지정하세요.');
  const {pools,lip,flow}=fallLayout(source.grid,row.start,row.end,row.width);
  const originalWater=new Map(source.water.map(water=>[water.id,water]));
  const waterAt=([x,y])=>originalWater.get(base.editorCollision.support(x,y,Infinity,
    face=>face.kind==='water'&&originalWater.has(face.id))?.id);
  const upper=waterAt(row.start),lower=waterAt(row.end);
  const upperLevel=upper?.level??(lower?lower.level+row.drop:
    base.editorCollision.support(...row.start,Infinity,face=>face.kind==='ground')?.z??source.authoring?.initialHeight??0);
  const requestedLower=upperLevel-row.drop;
  const lowerLevel=lower&&Math.abs(lower.level-requestedLower)<=EPS?lower.level:requestedLower;
  if(upperLevel+.2>1e5||lowerLevel-.34< -1e5)
    throw Error('폭포 수위가 지도에서 지원하는 높이 범위를 넘습니다.');

  const map=structuredClone(source);
  const levels=[upperLevel,lowerLevel];
  for(const [i,pool] of pools.entries()){
    const old=i===0?upper:lower;
    if(old&&Math.abs(old.level-levels[i])<=EPS)pool.reuse=old;
    Object.assign(pool,{id:pool.reuse?.id??uniqueId(map,i===0?'fall-upper':'fall-lower'),level:levels[i],
      bed:levels[i]-(i===0?Math.min(.24,row.drop*.5):.34)});
  }
  const owners=new Map();
  for(const region of base.editorWaters.values())for(const i of region.members)
    owners.set(xyKey([i%map.grid.width,Math.floor(i/map.grid.width)]),region.id);
  const basins=new Map(pools.flatMap(pool=>pool.cells.map(p=>[xyKey(p),pool])));
  shapeBasins(map,basins,owners);
  fitWaterRows(map,basins,pools,flow);
  const fitted={...row,start:lip[0],end:lip[1],lip,from:pools[0].id,to:pools[1].id,
    upperPoint:[...row.start],lowerPoint:[...row.end]};
  map.structures.push(fitted);
  return {map,row:fitted};
}
