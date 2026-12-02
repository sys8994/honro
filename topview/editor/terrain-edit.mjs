import {CTE_SCHEMA, GROUND_MATERIALS, cteTerrainTopology} from '../src/cte/map.mjs';
import {uniqueId} from './document.mjs';

const EPS=1e-7;
const cellKey=(x,y)=>x+','+y;
const edgeKey=({x,y,axis})=>axis+':'+cellKey(x,y);
const gridIndex=({width},x,y)=>y*width+x;
const vertexIndex=({width},x,y)=>y*(width+1)+x;
const cellXY=({width},i)=>[i%width,Math.floor(i/width)];
const covered=({width,height},x,y)=>x>=0&&y>=0&&x<width&&y<height;
const allCorners=(x,y)=>[[x,y],[x+1,y],[x+1,y+1],[x,y+1]];
const cellEdges=(x,y)=>[{x,y,axis:'x'},{x:x+1,y,axis:'y'},{x,y:y+1,axis:'x'},{x,y,axis:'y'}];
const edgeCells=({x,y,axis})=>axis==='x'?[[x,y-1],[x,y]]:[[x-1,y],[x,y]];
const edgeVertices=({x,y,axis})=>[[x,y],[x+Number(axis==='x'),y+Number(axis==='y')]];
const mean=values=>values.reduce((sum,z)=>sum+z,0)/values.length;
const changed=(a,b)=>Math.abs(a-b)>EPS;

function dimensions(width,height) {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>65536)
    throw Error('맵 크기는 양의 정수이며 최대 65,536셀입니다.');
}
function materialValue(value) {
  if(!GROUND_MATERIALS.includes(value))throw Error('등록되지 않은 지형 재질입니다.');
  return value;
}
function heightValue(value) {
  if(!Number.isFinite(value)||Math.abs(value)>100000)throw Error('유한한 고도(m)를 입력하세요.');
  return value;
}

export function createMap({id='new-map',title='새 지도',width=32,height=24,cellMeters=1.6}={}) {
  dimensions(width,height);
  return {schemaVersion:CTE_SCHEMA,mapId:id,grid:{width,height,cellMeters,origin:[0,0]},
    terrain:{surfaceId:'ground',heights:Array((width+1)*(height+1)).fill(0),
      materials:Array(width*height).fill('grass'),voidMask:Array(width*height).fill(false),cliffEdges:[],splitVertices:[]},
    water:[],structures:[],entities:[],locations:[],environment:{title,climate:'pass'},campaign:{stage:1}};
}

export function brushCells(map,x,y,size=1,shape='square') {
  if(!Number.isInteger(x)||!Number.isInteger(y))return [];
  const radius=Math.floor(size/2),cells=[];
  for(let cy=y-radius;cy<=y+radius;cy++)for(let cx=x-radius;cx<=x+radius;cx++){
    if(!covered(map.grid,cx,cy)||shape!=='square'&&Math.hypot(cx-x,cy-y)>size/2)continue;
    cells.push([cx,cy]);
  }
  return cells;
}

export function lineCells(a,b) {
  const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.max(Math.abs(dx),Math.abs(dy));
  if(!n)return [b];
  const cells=[a];
  for(let i=1;i<=n;i++){
    const x=Math.round(a[0]+dx*i/n),y=Math.round(a[1]+dy*i/n),[px,py]=cells.at(-1);
    // Preserve a shared edge when one pointer step crosses a vertex. Two
    // point-touching cliff cells would create a four-wall junction.
    if(x!==px&&y!==py)cells.push(Math.abs(dx)>=Math.abs(dy)?[x,py]:[px,y]);
    cells.push([x,y]);
  }
  return cells;
}

function editableCells(map,cells) {
  return cells.filter(([x,y])=>covered(map.grid,x,y)&&!map.terrain.voidMask[gridIndex(map.grid,x,y)]);
}

function sourceOverrides(source,skip) {
  return source.terrain.splitVertices.filter(({x,y})=>!skip.has(cellKey(x,y)));
}

// Apply the target height for each new connected fan. Retain unaffected
// overrides, and keep extra fields on a corresponding existing override.
function rewriteFans(map,prior,vertices,desired) {
  const grid=map.grid, topology=cteTerrainTopology(map,{ignoreOverrides:true});
  const touched=new Set(vertices.keys()), oldOverrides=new Map();
  for(const item of prior.terrain.splitVertices){
    const k=cellKey(item.x,item.y);
    if(!oldOverrides.has(k))oldOverrides.set(k,[]);
    oldOverrides.get(k).push(item);
  }
  const overrides=sourceOverrides(map,touched);
  for(const [k,[x,y]] of vertices) {
    const fans=topology.fans(x,y).filter(fan=>fan.length);
    if(!fans.length)continue;
    const base=vertexIndex(grid,x,y);
    const heights=fans.map(cells=>heightValue(desired(x,y,cells)));
    const hasSeam=topology.groups.has(topology.vertex(x,y));
    if(!hasSeam||fans.length===1){
      map.terrain.heights[base]=heights[0];
      const prior=(oldOverrides.get(k)??[]).find(o=>fans[0].includes(gridIndex(grid,o.cellX,o.cellY)));
      if(hasSeam&&prior)overrides.push({...prior,z:heights[0]});
      continue;
    }
    for(const [i,cells] of fans.entries()){
      const old=(oldOverrides.get(k)??[]).find(o=>cells.includes(gridIndex(grid,o.cellX,o.cellY)));
      if(!old&&!changed(heights[i],map.terrain.heights[base]))continue;
      const [cellX,cellY]=cellXY(grid,Math.min(...cells));
      overrides.push({...old,x,y,cellX:old?.cellX??cellX,cellY:old?.cellY??cellY,z:heights[i]});
    }
  }
  map.terrain.splitVertices=overrides;
}

function appendVertices(vertices,points) {
  for(const p of points)vertices.set(cellKey(...p),p);
}

function paintCliff(map,base,original,selected,level,erase) {
  const grid=map.grid, edges=new Map(base.terrain.cliffEdges.map(e=>[edgeKey(e),e])), vertices=new Map();
  const has=(x,y)=>covered(grid,x,y)&&selected.has(gridIndex(grid,x,y));
  for(const i of selected){
    const [x,y]=cellXY(grid,i);
    appendVertices(vertices,allCorners(x,y));
    for(const edge of cellEdges(x,y)){
      const outside=edgeCells(edge).find(p=>!has(...p));
      const key=edgeKey(edge);
      if(erase||!outside){edges.delete(key);continue;}
      const c=original.cell(...outside);
      if(c>=0&&edgeVertices(edge).some(([a,b])=>changed(original.corner(a,b,c)[2],level)))
        edges.set(key,edges.get(key)??edge);
    }
  }
  map.terrain=structuredClone(base.terrain);
  map.terrain.cliffEdges=[...edges.values()];
  rewriteFans(map,base,vertices,(x,y,cells)=>{
    if(!erase&&cells.some(i=>selected.has(i)))return level;
    return mean(cells.map(c=>original.corner(x,y,c)[2]));
  });
}

function waterOwners(map) {
  return new Map(map.water.flatMap(row=>row.cells.map(p=>[gridIndex(map.grid,...p),row])));
}

function paintWater(map,base,original,selected,{level=0,flow=[0,0],depth=.8,waterId}={},erase) {
  const grid=map.grid;
  map.water=structuredClone(base.water);
  const owners=waterOwners(map);
  if(!erase){
    heightValue(level);
    if(!Number.isFinite(depth)||depth<=0||flow.length!==2||!flow.every(Number.isFinite))
      throw Error('수심과 XY 흐름을 확인하세요.');
    const sameLevel=row=>row.level===level&&row.flow.every((v,i)=>v===flow[i]);
    const touching=new Set();
    for(const i of selected){
      touching.add(owners.get(i));
      for(const [x,y] of cellEdges(...cellXY(grid,i)).flatMap(edgeCells)){
        if(covered(grid,x,y))touching.add(owners.get(gridIndex(grid,x,y)));
      }
    }
    const coveredRegion=[...touching].filter(Boolean).find(w=>w.cells.every(p=>selected.has(gridIndex(grid,...p))));
    // Keep other water IDs because a waterfall may still refer to them.
    const row=(waterId&&map.water.find(w=>w.id===waterId))
      ||[...touching].filter(Boolean).find(sameLevel)
      ||coveredRegion
      ||{id:uniqueId(map,'water'),level,flow:[...flow],cells:[]};
    if(!map.water.includes(row))map.water.push(row);
    row.level=level;
    row.flow=[...flow];
    for(const i of selected)owners.set(i,row);
  }else{
    for(const i of selected)owners.delete(i);
  }
  for(const row of map.water)row.cells=[];
  for(const [i,row] of owners)row.cells.push(cellXY(grid,i));
  map.water=map.water.filter(row=>row.cells.length);
  const edges=new Map(base.terrain.cliffEdges.map(e=>[edgeKey(e),e])),vertices=new Map();
  const waterAt=(x,y)=>covered(grid,x,y)?owners.get(gridIndex(grid,x,y)):undefined;
  if(erase){
    const oldOwners=waterOwners(base), exposed=new Map();
    for(const i of selected){
      if(!oldOwners.has(i))continue;
      const [x,y]=cellXY(grid,i);
      for(const edge of cellEdges(x,y)){
        const next=edgeCells(edge).find(p=>p[0]!==x||p[1]!==y),wet=waterAt(...next);
        if(!wet||edges.has(edgeKey(edge)))continue;
        const corners=edgeVertices(edge);
        if(corners.every(p=>original.corner(...p,original.cell(...next))[2]>=wet.level-EPS))continue;
        edges.set(edgeKey(edge),{...edge,waterBank:true});
        appendVertices(vertices,corners);
        for(const p of corners){
          const k=cellKey(...p);
          exposed.set(k,Math.max(exposed.get(k)??-Infinity,wet.level));
        }
      }
    }
    map.terrain=structuredClone(base.terrain);
    if(!vertices.size)return;
    map.terrain.cliffEdges=[...edges.values()];
    rewriteFans(map,base,vertices,(x,y,cells)=>{
      const z=mean(cells.map(c=>original.corner(x,y,c)[2]));
      return cells.some(i=>selected.has(i))?Math.max(z,exposed.get(cellKey(x,y))):z;
    });
    return;
  }
  for(const i of selected){
    const [x,y]=cellXY(grid,i);
    const level=owners.get(i).level;
    const corners=allCorners(x,y);
    const hasInnerVertex=corners.some(([a,b])=>allCorners(a-1,b-1).every(([cx,cy])=>
      original.cell(cx,cy)<0||waterAt(cx,cy)?.level===level));
    appendVertices(vertices,corners);
    for(const edge of cellEdges(x,y)){
      const other=edgeCells(edge).find(p=>p[0]!==x||p[1]!==y);
      if(original.cell(...other)<0)continue;
      const neighbor=waterAt(...other),id=edgeKey(edge);
      if(neighbor?.level===level&&edges.get(id)?.waterBank)edges.delete(id);
      if(neighbor&&neighbor.level!==level||!hasInnerVertex&&neighbor?.level!==level)
        edges.set(id,edges.get(id)??{...edge,waterBank:true});
    }
  }
  map.terrain=structuredClone(base.terrain);
  map.terrain.cliffEdges=[...edges.values()];
  rewriteFans(map,base,vertices,(x,y,cells)=>{
    const wet=cells.map(i=>owners.get(i)).filter(Boolean);
    const originalZ=mean(cells.map(c=>original.corner(x,y,c)[2]));
    if(!wet.length)return originalZ;
    const level=Math.max(...wet.map(w=>w.level));
    return wet.length===cells.length?Math.min(originalZ,level-depth):Math.max(originalZ,level);
  });
}

function smoothHeight(topology,x,y,cells,z) {
  const samples=new Map([[cellKey(x,y),z]]);
  for(const c of cells){
    const [cx,cy]=cellXY(topology.grid,c);
    for(const [a,b] of allCorners(cx,cy)){
      const key=cellKey(a,b);
      if(!samples.has(key))samples.set(key,topology.corner(a,b,c)[2]);
    }
  }
  return mean([...samples.values()]);
}

export function createTerrainStroke(map) {
  const base={...map,terrain:structuredClone(map.terrain),water:structuredClone(map.water)};
  const grid=map.grid, selected=new Set(),weights=new Map();
  let original;
  let live=false;
  function apply(cells,options={}) {
    const {tool='material',material='grass',level=0,amount=.25,falloff='hard',center,brushSize=options.size??1}=options;
    const valid=editableCells(map,cells);
    if(!valid.length)return false;
    if(tool==='material'){
      for(const [x,y] of valid)map.terrain.materials[gridIndex(grid,x,y)]=materialValue(material);
      return live=true;
    }
    original??=cteTerrainTopology(base);
    if(['cliff','eraseCliff','water','eraseWater'].includes(tool)){
      const prior={terrain:map.terrain,water:map.water};
      const added=valid.map(p=>gridIndex(grid,...p)).filter(i=>!selected.has(i));
      if(!added.length)return false;
      for(const i of added)selected.add(i);
      try{
        if(tool==='cliff'||tool==='eraseCliff')paintCliff(map,base,original,selected,heightValue(level),tool==='eraseCliff');
        else paintWater(map,base,original,selected,options,tool==='eraseWater');
        cteTerrainTopology(map);
      }catch(error){
        Object.assign(map,prior);
        for(const i of added)selected.delete(i);
        throw error;
      }
      return live=true;
    }
    if(!['raise','lower','plateau','smooth'].includes(tool))return false;
    heightValue(level);
    if(!Number.isFinite(amount)||amount<0)throw Error('고도 변경량을 확인하세요.');
    const maxRadius=Math.SQRT2*brushSize/2+.01;
    const mapOverrides=map.terrain.splitVertices;
    for(const [cx,cy] of valid){
      const c=gridIndex(grid,cx,cy);
      for(const [x,y] of allCorners(cx,cy)){
        const vertex=vertexIndex(grid,x,y);
        const cells=original.fans(x,y).find(fan=>fan.includes(c));
        const key=vertex+':'+Math.min(...cells);
        const weight=falloff==='soft'&&center&&brushSize>1
          ?Math.max(.15,1-Math.hypot(x-center[0]-.5,y-center[1]-.5)/maxRadius):1;
        if((weights.get(key)??0)>=weight)continue;
        weights.set(key,weight);
        const start=original.corner(x,y,c)[2];
        const target=tool==='plateau'?level:tool==='smooth'?smoothHeight(original,x,y,cells,start)
          :start+(tool==='raise'?amount:-amount);
        const z=heightValue(Math.round((start+(target-start)*weight)*1e6)/1e6);
        if(original.fans(x,y).length>1) {
          const old=mapOverrides.find(o=>o.x===x&&o.y===y&&cells.includes(gridIndex(grid,o.cellX,o.cellY)));
          if(old)old.z=z;else mapOverrides.push({x,y,cellX:cx,cellY:cy,z});
        }else{
          map.terrain.heights[vertex]=z;
          for(const old of mapOverrides)if(old.x===x&&old.y===y)old.z=z;
        }
      }
    }
    return live=true;
  }
  return {apply,finish:()=>live};
}

export function fillMaterial(map,x,y,material) {
  materialValue(material);
  if(!covered(map.grid,x,y))return;
  const from=map.terrain.materials[gridIndex(map.grid,x,y)];
  if(from===material)return;
  const q=[[x,y]],seams=new Set(map.terrain.cliffEdges.map(edgeKey));
  while(q.length){
    const [x,y]=q.pop(),i=gridIndex(map.grid,x,y);
    if(!covered(map.grid,x,y)||map.terrain.voidMask[i]||map.terrain.materials[i]!==from)continue;
    map.terrain.materials[i]=material;
    for(const edge of cellEdges(x,y)){
      if(seams.has(edgeKey(edge)))continue;
      q.push(edgeCells(edge).find(p=>p[0]!==x||p[1]!==y));
    }
  }
}

export function replaceMaterial(map,from,to) {
  materialValue(from);materialValue(to);
  map.terrain.materials=map.terrain.materials.map(m=>m===from?to:m);
}

function worldBounds(grid){
  const [x,y]=grid.origin,m=grid.cellMeters;
  return [x,y,x+grid.width*m,y+grid.height*m];
}
function pointIn([x,y],[left,top,right,bottom]) {
  return x>=left-EPS&&y>=top-EPS&&x<=right+EPS&&y<=bottom+EPS;
}
function intersection(a,b){
  const r=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
  return r[0]<r[2]&&r[1]<r[3]?r:null;
}
function locationBounds({x,y,width,height}){return [x,y,x+width,y+height];}
function setRect(rect,[x,y,right,bottom]){return {...rect,x,y,width:right-x,height:bottom-y};}
function collectRows(source,map,removed,clipLocations){
  const bounds=worldBounds(map.grid);
  const waterIds=new Set(map.water.map(w=>w.id));
  map.structures=source.structures.filter(row=>{
    const keep=pointIn(row.start,bounds)&&pointIn(row.end,bounds)&&
      (row.kind!=='waterfall'||waterIds.has(row.from)&&waterIds.has(row.to));
    if(!keep)removed.push(row.id);
    return keep;
  });
  const supports=new Set([map.terrain.surfaceId,...map.structures.map(row=>row.id)]);
  map.entities=source.entities.filter(row=>{
    const keep=pointIn([row.x,row.y],bounds)&&(row.airborne||supports.has(row.surfaceId));
    if(!keep)removed.push(row.id);
    return keep;
  });
  map.locations=source.locations.flatMap(row=>{
    const rect=locationBounds(row.rect);
    if(pointIn(rect.slice(0,2),bounds)&&pointIn(rect.slice(2),bounds))return [row];
    const kept=clipLocations&&intersection(rect,bounds);
    removed.push(row.id);
    return kept?[{...row,rect:setRect(row.rect,kept)}]:[];
  });
}

function extractMap(source,{x,y,width,height},withObjects,clipLocations) {
  dimensions(width,height);
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0)throw Error('정수 셀 좌표가 필요합니다.');
  const m=source.grid.cellMeters,old=source.grid,from=cteTerrainTopology(source);
  const grid={...old,width,height,origin:[old.origin[0]+x*m,old.origin[1]+y*m]};
  const map=structuredClone({...source,grid}),terrain=map.terrain,removed=[];
  terrain.heights=Array.from({length:(width+1)*(height+1)},(_,i)=>{
    const vx=Math.min(old.width,i%(width+1)+x),vy=Math.min(old.height,Math.floor(i/(width+1))+y);
    return source.terrain.heights[vertexIndex(old,vx,vy)];
  });
  const oldCell=i=>{const [a,b]=cellXY(grid,i);return covered(old,a+x,b+y)?gridIndex(old,a+x,b+y):-1;};
  terrain.materials=Array.from({length:width*height},(_,i)=>source.terrain.materials[oldCell(i)]??'grass');
  terrain.voidMask=Array.from({length:width*height},(_,i)=>source.terrain.voidMask[oldCell(i)]??false);
  terrain.cliffEdges=terrain.cliffEdges.map(edge=>({...edge,x:edge.x-x,y:edge.y-y})).filter(edge=>
    edgeCells(edge).every(([a,b])=>covered(grid,a,b)&&!terrain.voidMask[gridIndex(grid,a,b)]));
  terrain.splitVertices=terrain.splitVertices.map(o=>({...o,x:o.x-x,y:o.y-y,cellX:o.cellX-x,cellY:o.cellY-y}))
    .filter(o=>covered(grid,o.cellX,o.cellY));
  const prior={terrain:{splitVertices:terrain.splitVertices}},vertices=new Map();
  appendVertices(vertices,terrain.splitVertices.map(o=>[o.x,o.y]));
  for(const edge of terrain.cliffEdges)appendVertices(vertices,edgeVertices(edge));
  rewriteFans(map,prior,vertices,(vx,vy,fan)=>{
    const values=fan.map(oldCell).filter(c=>c>=0)
      .map(i=>from.corner(vx+x,vy+y,i)[2]);
    return values.length?mean(values):terrain.heights[vertexIndex(grid,vx,vy)];
  });
  map.water=map.water.flatMap(row=>{
    const cells=row.cells.map(([a,b])=>[a-x,b-y]).filter(p=>covered(grid,...p));
    if(!cells.length){removed.push(row.id);return [];}
    if(cells.length!==row.cells.length)removed.push(row.id);
    return [{...row,cells}];
  });
  if(withObjects)collectRows(map,map,removed,clipLocations);
  else {map.entities=[];map.structures=[];map.locations=[];}
  // Preserve camera framing, including deliberate overscan past the terrain.
  if(map.playBounds)map.playBounds=intersection(map.playBounds,worldBounds(grid))??worldBounds(grid);
  return {map,removed};
}

export function resizeMap(map,width,height) {
  const result=extractMap(map,{x:0,y:0,width,height},true,true);
  const cells=map.grid.width*map.grid.height-Math.min(map.grid.width,width)*Math.min(map.grid.height,height);
  if(cells>0)result.removed.unshift(`지형 ${cells}셀`);
  return result;
}

export function copyTerrain(map,rect) {
  if(rect.x+rect.width>map.grid.width||rect.y+rect.height>map.grid.height)
    throw Error('복사 범위가 맵 안에 있어야 합니다.');
  return extractMap(map,rect,false,false).map;
}

function coordinateTransform(width,height,action) {
  const rotate=action==='rotateCW'||action==='rotateCCW';
  if(!rotate&&action!=='flipX'&&action!=='flipY')throw Error('지원하지 않는 맵 변환입니다.');
  function point(x,y) {
    if(action==='rotateCW')return [height-y,x];
    if(action==='rotateCCW')return [y,width-x];
    if(action==='flipX')return [width-x,y];
    return [x,height-y];
  }
  const zero=point(0,0);
  const vector=(x,y)=>point(x,y).map((v,i)=>v-zero[i]);
  const cell=(x,y)=>point(x+.5,y+.5).map(Math.floor);
  return {point,cell,vector,width:rotate?height:width,height:rotate?width:height};
}

function mapTransform(source,action) {
  const old=source.grid,t=coordinateTransform(old.width,old.height,action);
  const map=structuredClone(source),grid=map.grid,terrain=map.terrain;
  grid.width=t.width;grid.height=t.height;
  const m=grid.cellMeters,[ox,oy]=grid.origin;
  const world=([x,y])=>t.point((x-ox)/m,(y-oy)/m).map((v,i)=>grid.origin[i]+v*m);
  const rectangle=r=>{
    const ends=[world(r.slice(0,2)),world(r.slice(2))];
    return [Math.min(ends[0][0],ends[1][0]),Math.min(ends[0][1],ends[1][1]),
      Math.max(ends[0][0],ends[1][0]),Math.max(ends[0][1],ends[1][1])];
  };
  for(let y=0;y<=old.height;y++)for(let x=0;x<=old.width;x++)
    terrain.heights[vertexIndex(grid,...t.point(x,y))]=source.terrain.heights[vertexIndex(old,x,y)];
  for(let i=0;i<old.width*old.height;i++){
    const j=gridIndex(grid,...t.cell(...cellXY(old,i)));
    terrain.materials[j]=source.terrain.materials[i];
    terrain.voidMask[j]=source.terrain.voidMask[i];
  }
  terrain.cliffEdges=terrain.cliffEdges.map(edge=>{
    const [a,b]=edgeVertices(edge).map(p=>t.point(...p));
    return {...edge,x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),axis:a[0]===b[0]?'y':'x'};
  });
  terrain.splitVertices=terrain.splitVertices.map(o=>{
    const [x,y]=t.point(o.x,o.y),[cellX,cellY]=t.cell(o.cellX,o.cellY);
    return {...o,x,y,cellX,cellY};
  });
  map.water=map.water.map(row=>({...row,flow:t.vector(...row.flow),cells:row.cells.map(p=>t.cell(...p))}));
  map.structures=map.structures.map(row=>({...row,start:world(row.start),end:world(row.end)}));
  map.entities=map.entities.map(row=>{
    const [x,y]=world([row.x,row.y]);
    // Authored angle is a Three yaw, so positive rotation points from +X toward −Y.
    const a=row.rotation??0,[u,v]=t.vector(Math.cos(a),-Math.sin(a));
    return {...row,x,y,rotation:Math.atan2(-v,u)};
  });
  map.locations=map.locations.map(row=>({...row,rect:setRect(row.rect,rectangle(locationBounds(row.rect)))}));
  if(map.playBounds)map.playBounds=rectangle(map.playBounds);
  if(map.environment?.cameraBounds)map.environment.cameraBounds=rectangle(map.environment.cameraBounds);
  return map;
}

function copyInto(map,clip,x,y,zOffset,withObjects) {
  const grid=map.grid,source=clip.grid,{width,height}=source;
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+width>grid.width||y+height>grid.height)
    throw Error('붙여넣기 범위가 맵을 벗어납니다.');
  if(Math.abs(grid.cellMeters-source.cellMeters)>EPS)throw Error('셀 크기가 같은 맵에 붙여넣으세요.');
  heightValue(zOffset);
  const original=cteTerrainTopology(map),before={terrain:structuredClone(map.terrain)},copied=cteTerrainTopology(clip);
  const includes=(a,b)=>covered(clip.grid,a-x,b-y);
  const moved=(a,b)=>[a+x,b+y];
  const vertices=new Map();
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const from=gridIndex(source,i,j),to=gridIndex(grid,i+x,j+y);
    map.terrain.materials[to]=clip.terrain.materials[from];
    map.terrain.voidMask[to]=clip.terrain.voidMask[from];
    appendVertices(vertices,allCorners(i+x,j+y));
  }
  map.terrain.cliffEdges=map.terrain.cliffEdges.filter(edge=>{
    const sides=edgeCells(edge);
    return !sides.every(p=>includes(...p))&&sides.every(p=>!map.terrain.voidMask[gridIndex(grid,...p)]);
  }).concat(clip.terrain.cliffEdges.map(e=>({...e,x:e.x+x,y:e.y+y})));
  rewriteFans(map,before,vertices,(vx,vy,fan)=>{
    const inside=fan.map(c=>cellXY(grid,c)).find(p=>includes(...p));
    if(!inside)return mean(fan.map(c=>original.corner(vx,vy,c)[2]));
    return copied.corner(vx-x,vy-y,copied.cell(inside[0]-x,inside[1]-y))[2]+zOffset;
  });
  map.water=map.water.flatMap(row=>{
    const cells=row.cells.filter(p=>!includes(...p));
    return cells.length?[{...row,cells}]:[];
  });
  const ids=new Map([[clip.terrain.surfaceId,map.terrain.surfaceId]]);
  for(const row of clip.water){
    const id=uniqueId(map,'water');ids.set(row.id,id);
    map.water.push({...structuredClone(row),id,level:row.level+zOffset,cells:row.cells.map(p=>moved(...p))});
  }
  if(!withObjects)return;
  const bounds=worldBounds({...grid,width,height,
    origin:[grid.origin[0]+x*grid.cellMeters,grid.origin[1]+y*grid.cellMeters]});
  // Mirroring replaces the target half. Features crossing the mirror line
  // remain on the map when one of their endpoints lies outside that half.
  map.structures=map.structures.filter(row=>!pointIn(row.start,bounds)||!pointIn(row.end,bounds));
  map.entities=map.entities.filter(row=>!pointIn([row.x,row.y],bounds));
  map.locations=map.locations.filter(row=>{
    const r=locationBounds(row.rect);return !pointIn(r.slice(0,2),bounds)||!pointIn(r.slice(2),bounds);
  });
  const shift=p=>p.map((v,i)=>v-clip.grid.origin[i]+bounds[i]);
  for(const row of clip.structures){
    const id=uniqueId(map,row.kind);ids.set(row.id,id);
    map.structures.push({...structuredClone(row),id,start:shift(row.start),end:shift(row.end),
      ...(row.kind==='waterfall'?{from:ids.get(row.from)??row.from,to:ids.get(row.to)??row.to}:{})});
  }
  for(const row of clip.entities){
    const [x,y]=shift([row.x,row.y]),id=uniqueId(map,row.kind);
    map.entities.push({...structuredClone(row),id,x,y,surfaceId:ids.get(row.surfaceId)??row.surfaceId,
      ...(row.airborne?{z:row.z+zOffset}:{})});
  }
  for(const row of clip.locations){
    const [x,y]=shift([row.rect.x,row.rect.y]),id=uniqueId(map,'loc');
    map.locations.push({...structuredClone(row),id,rect:{...row.rect,x,y}});
  }
}

export function pasteTerrain(map,clipboard,x,y,zOffset=0) {
  const draft={...map,terrain:structuredClone(map.terrain)};
  copyInto(draft,clipboard,x,y,zOffset,false);
  cteTerrainTopology(draft);
  Object.assign(map,{terrain:draft.terrain,water:draft.water});
  return map;
}

export function clearTerrain(map,{x,y,width,height}) {
  const blank=createMap({width,height,cellMeters:map.grid.cellMeters});
  return pasteTerrain(map,blank,x,y);
}

export function transformMap(map,action) {
  if(action!=='mirrorX'&&action!=='mirrorY')return mapTransform(map,action);
  const {width,height}=map.grid;
  const x=action==='mirrorX'?Math.ceil(width/2):0,y=action==='mirrorY'?Math.ceil(height/2):0;
  if(x===width||y===height)return structuredClone(map);
  const reflected=mapTransform(map,action==='mirrorX'?'flipX':'flipY');
  const clip=extractMap(reflected,{x,y,width:width-x,height:height-y},true,false).map;
  const result=structuredClone(map);
  copyInto(result,clip,x,y,0,true);
  cteTerrainTopology(result);
  return result;
}
