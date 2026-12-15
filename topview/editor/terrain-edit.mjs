import {rockSurfaceProfile} from '../src/cte/rock-surface.mjs';
import {physicalMaterial,visualMaterialAt,paintTerrainCell,setVisualOverride,remapVisualMaterials} from '../src/cte/environment-catalog.mjs';
import {CTE_SCHEMA, GROUND_MATERIALS, cteBounds, validateCteBounds, cteTerrainTopology, cteWaterGeometry} from '../src/cte/map.mjs';
import {waterCells,wetPolygon} from '../src/cte/water.mjs';
import {remapCliffAttachment,vegetationProfile} from '../src/cte/vegetation.mjs';
import {mapDrainedBasins,mapStructurePoints,remapAutoBasin,uniqueId} from './document.mjs';
import {extendTerrain} from './random-terrain.mjs';
import {terrainNoise} from './terrain-noise.mjs';
export {generateTerrain} from './random-terrain.mjs';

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

export const CTE_TILESETS=[
  {id:'yeonmok',name:'연목 산지',climate:'pass',material:'grass',height:0,look:''},
  {id:'dirt',name:'황토 평야',climate:'pass',material:'dirt',height:0,look:''},
  {id:'rock',name:'암석 지대',climate:'pass',material:'rock',height:0,look:''},
  {id:'path',name:'마른 흙길',climate:'pass',material:'path',height:0,look:''}
];
export const RESIZE_ANCHORS=[['top-left','좌상'],['top','상'],['top-right','우상'],
  ['left','좌'],['center','중앙'],['right','우'],['bottom-left','좌하'],['bottom','하'],['bottom-right','우하']];

function dimensions(width,height) {
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>65536)
    throw Error('맵 크기는 양의 정수이며 최대 65,536셀입니다.');
}
// Override rectangles live on grid lines. Always remap both ends, including
// in a clipped copy, so an author edit never leaks onto another outcrop.
export function remapSurfaceRegion({grid,terrain},point){
  const profile=terrain.surfaceProfile;
  if(!profile)return;
  const [x,y,w,h]=profile.rect,[a,b]=point(x,y),[c,d]=point(x+w,y+h);
  const l=Math.max(0,Math.min(a,c)),t=Math.max(0,Math.min(b,d));
  const r=Math.min(grid.width,Math.max(a,c)),s=Math.min(grid.height,Math.max(b,d));
  if(l>=r||t>=s)delete terrain.surfaceProfile;
  else profile.rect=[l,t,r-l,s-t];
}
function heightValue(value) {
  if(!Number.isFinite(value)||Math.abs(value)>100000)throw Error('유한한 고도(m)를 입력하세요.');
  return value;
}

export function createMap({id='new-map',title='새 지도',width=32,height=24,cellMeters=1.6,
  tileset='yeonmok',surfaceSeed=1701,material,initialHeight,playInset=0,playBounds,cameraBounds,hydrology}={}) {
  dimensions(width,height);
  if(!Number.isFinite(cellMeters)||cellMeters<.4||cellMeters>8)throw Error('셀 크기는 0.4~8m입니다.');
  const theme=CTE_TILESETS.find(row=>row.id===tileset);
  if(!theme)throw Error('등록된 Tileset을 선택하세요.');
  const initial=material??theme.material;
  material=physicalMaterial(initial);
  initialHeight=heightValue(initialHeight??theme.height);
  const insets=Array.isArray(playInset)?playInset:Array(4).fill(playInset);
  if(!playBounds&&(insets.length!==4||insets.some(n=>!Number.isFinite(n)||n<0)))throw Error('플레이 여백을 확인하세요.');
  const domain=playBounds??[insets[0]*cellMeters,insets[1]*cellMeters,
    (width-insets[2])*cellMeters,(height-insets[3])*cellMeters];
  const source={schemaVersion:CTE_SCHEMA,mapId:id,grid:{width,height,cellMeters,origin:[0,0]},
    terrain:{surfaceId:'ground',surfaceSeed,heights:Array((width+1)*(height+1)).fill(initialHeight),
      materials:Array(width*height).fill(material),voidMask:Array(width*height).fill(false),cliffEdges:[],splitVertices:[]},
    playBounds:[...domain],waterPolicy:'depth',water:[],structures:[],entities:[],locations:[],
    ...(hydrology?{hydrology:{...hydrology}}:{}),
    environment:{title,climate:theme.climate,tileset:theme.id,...(theme.look?{look:theme.look}:{}),
      ...(cameraBounds!=null?{cameraBounds:[...cameraBounds]}:{})},
    authoring:{initialMaterial:material,initialHeight},campaign:{stage:1}};
  if(initial!==material)for(let i=0;i<width*height;i++)setVisualOverride(source.terrain,i,initial);
  validateCteBounds(source);
  return source;
}

export function setMapBounds(source,{playBounds=cteBounds(source).playBounds,cameraBounds}={}) {
  const next={...source,playBounds:[...playBounds],environment:{...source.environment}};
  if(cameraBounds===null)delete next.environment.cameraBounds;
  else if(cameraBounds!==undefined)next.environment.cameraBounds=[...cameraBounds];
  validateCteBounds(next);
  return next;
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

function paintCliff(map,base,original,selected,level,erase,stroke) {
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
  // Save the unquantized local boundary of the swept brush, in metres.
  // A single stamp has no preferred direction and keeps its hard corners.
  if(!erase&&stroke.length){
    const existing=new Set(base.terrain.cliffEdges.map(edgeKey));
    for(const edge of map.terrain.cliffEdges){
      if(existing.has(edgeKey(edge)))continue;
      const [x,y]=edgeVertices(edge).map(p=>original.xy(...p));
      const mid=x.map((v,i)=>(v+y[i])/2);
      let best=Infinity;
      for(const {a,b,size,square} of stroke){
        const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
        if(!d)continue;
        const normal=[-dy/d,dx/d];
        const dot=(mid[0]-a[0])*normal[0]+(mid[1]-a[1])*normal[1];
        const radius=grid.cellMeters*size/2*(square?(Math.abs(dx)+Math.abs(dy))/d:1);
        const t=((mid[0]-a[0])*dx+(mid[1]-a[1])*dy)/(d*d);
        const error=Math.abs(Math.abs(dot)-radius);
        if(t<0||t>1||error>=best||error>grid.cellMeters)continue;
        best=error;
        edge.guide=[a,b].map(p=>p.map((v,i)=>v+Math.sign(dot)*normal[i]*radius));
      }
    }
  }
  rewriteFans(map,base,vertices,(x,y,cells)=>{
    if(!erase&&cells.some(i=>selected.has(i)))return level;
    return mean(cells.map(c=>original.corner(x,y,c)[2]));
  });
}

const filledWater=row=>row.halves!==undefined||row.seed!==undefined;

function waterOwners(map) {
  return new Map(map.water.filter(row=>!filledWater(row)).flatMap(row=>row.cells.map(p=>[gridIndex(map.grid,...p),row])));
}

function paintWater(map,base,original,selected,{level=0,flow=[0,0],depth=.8,waterId}={},erase) {
  const grid=map.grid;
  map.water=structuredClone(base.water);
  const filled=map.water.filter(filledWater);
  if(filled.some(row=>row.cells.some(p=>selected.has(gridIndex(grid,...p)))))
    throw Error('채운 수역은 물 채우기 또는 배수 도구로 수정하세요.');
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
    const row=(waterId&&map.water.find(w=>!filledWater(w)&&w.id===waterId))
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
  for(const row of map.water)if(!filledWater(row))row.cells=[];
  for(const [i,row] of owners)row.cells.push(cellXY(grid,i));
  map.water=map.water.filter(row=>row.cells.length||filledWater(row));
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

function spreadPlateau(topology,painted,radius,distances,write) {
  const {grid,fans,vertex}=topology;
  const queue=[];
  function offer(x,y,cell,distance) {
    if(distance>=radius)return;
    const fan=fans(x,y).find(cells=>cells.includes(cell));
    // Diagonal cells touching at a point above void share a height in the
    // source, but the shoulder cannot reach one from the other.
    const cornerOnly=fan.length===2&&fan[0]%grid.width!==fan[1]%grid.width
      &&Math.floor(fan[0]/grid.width)!==Math.floor(fan[1]/grid.width);
    const key=vertex(x,y)+':'+(cornerOnly?cell:fan[0]);
    if(distance+EPS>=(distances.get(key)??Infinity))return;
    distances.set(key,distance);
    queue.push({x,y,cell,fan,key,distance,cornerOnly});
  }
  for(const [cx,cy] of painted){
    const cell=gridIndex(grid,cx,cy);
    for(const [x,y] of allCorners(cx,cy))offer(x,y,cell,0);
  }
  for(const {x,y,cell,fan,key,distance,cornerOnly} of queue){
    if(distance!==distances.get(key))continue;
    const t=distance/radius;
    write(x,y,cell,fan,1-t*t*(3-2*t));
    for(const connected of cornerOnly?[cell]:fan){
      const [cx,cy]=cellXY(grid,connected);
      for(const [nx,ny] of allCorners(cx,cy)){
        if(nx===x&&ny===y)continue;
        offer(nx,ny,connected,distance+Math.hypot(nx-x,ny-y)*grid.cellMeters);
      }
    }
  }
}

export function createTerrainStroke(map) {
  const base={...map,terrain:structuredClone(map.terrain),water:structuredClone(map.water)};
  const grid=map.grid, selected=new Set(),weights=new Map();
  const plateauDistances=new Map(),stroke=[];
  let original,variation;
  let live=false;
  function apply(cells,options={}) {
    const {tool='material',material='grass',level=0,amount=.25,smoothStrength=1,falloff='hard',center,
      brushSize=options.size??1,heightLimit,plateauTransition=0}=options;
    const valid=editableCells(map,cells);
    if(!valid.length)return false;
    if(tool==='material'){
      physicalMaterial(material);
      for(const [x,y] of valid)paintTerrainCell(map.terrain,gridIndex(grid,x,y),material);
      return live=true;
    }
    original??=cteTerrainTopology(base);
    if(['cliff','eraseCliff','water','eraseWater'].includes(tool)){
      if(tool==='cliff'&&options.stroke)stroke.push(options.stroke);
      const prior={terrain:map.terrain,water:map.water};
      const added=valid.map(p=>gridIndex(grid,...p)).filter(i=>!selected.has(i));
      if(!added.length)return false;
      for(const i of added)selected.add(i);
      try{
        if(tool==='cliff'||tool==='eraseCliff')paintCliff(map,base,original,selected,heightValue(level),tool==='eraseCliff',stroke);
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
    const directional=tool==='raise'||tool==='lower';
    const limited=heightLimit!==undefined&&directional;
    // Freeze the coherent world-space field for the whole stroke. Weight
    // accumulation is still the existing max-weight-from-snapshot rule.
    if(directional&&!variation){
      const {randomness=0,variationMeters=2,seed=314159}=options;
      if(!Number.isFinite(randomness)||randomness<0||randomness>100)throw Error('자연 변이는 0~100%입니다.');
      if(randomness>0&&(!Number.isFinite(variationMeters)||variationMeters<.1||variationMeters>64||
        !Number.isInteger(seed)||seed<0||seed>0xffffffff))throw Error('변이 크기(0.1~64m)와 seed를 확인하세요.');
      variation={randomness,variationMeters,seed,tool};
    }
    if(limited)heightValue(heightLimit);
    if(tool==='plateau'&&(!Number.isFinite(plateauTransition)||plateauTransition<0))
      throw Error('평탄화 전이 거리를 확인하세요.');
    const strength=tool==='smooth'?(Number.isFinite(smoothStrength)?Math.max(0,Math.min(1,smoothStrength)):1):1;
    if(strength===0)return false;
    const maxRadius=Math.SQRT2*brushSize/2+.01;
    const mapOverrides=map.terrain.splitVertices;
    let wrote=false;
    function write(x,y,cell,fan,weight) {
      const vertex=vertexIndex(grid,x,y),key=vertex+':'+fan[0];
      if((weights.get(key)??0)>=weight)return;
      weights.set(key,weight);
      const start=original.corner(x,y,cell)[2];
      const target=tool==='plateau'?level:tool==='smooth'?smoothHeight(original,x,y,fan,start)
        :start+(tool==='raise'?amount:-amount)*(directional&&variation?.randomness>0?
          1+variation.randomness/100*terrainNoise(variation.seed,
            (grid.origin[0]+x*grid.cellMeters)/variation.variationMeters,
            (grid.origin[1]+y*grid.cellMeters)/variation.variationMeters):1);
      let z=tool==='plateau'&&plateauTransition>0&&weight===1
        ?level:Math.round((start+(target-start)*weight)*1e6)/1e6;
      if(limited){
        if(tool==='raise'){
          if(start>=heightLimit)return;
          z=Math.max(start,Math.min(z,heightLimit));
        }else{
          if(start<=heightLimit)return;
          z=Math.min(start,Math.max(z,heightLimit));
        }
      }
      if(z===start)return;
      heightValue(z);
      if(original.fans(x,y).length>1){
        const old=mapOverrides.find(o=>o.x===x&&o.y===y&&fan.includes(gridIndex(grid,o.cellX,o.cellY)));
        if(old)old.z=z;
        else{
          const [cellX,cellY]=cellXY(grid,cell);
          mapOverrides.push({x,y,cellX,cellY,z});
        }
      }else{
        map.terrain.heights[vertex]=z;
        if(original.groups.has(vertex))for(const old of mapOverrides)if(old.x===x&&old.y===y)old.z=z;
      }
      wrote=true;
    }
    if(tool==='plateau'&&plateauTransition>0)spreadPlateau(original,valid,plateauTransition,plateauDistances,write);
    else for(const [cx,cy] of valid){
      const cell=gridIndex(grid,cx,cy);
      for(const [x,y] of allCorners(cx,cy)){
        const fan=original.fans(x,y).find(group=>group.includes(cell));
        const weight=strength*(falloff==='soft'&&center&&brushSize>1
          ?Math.max(.15,1-Math.hypot(x-center[0]-.5,y-center[1]-.5)/maxRadius):1);
        write(x,y,cell,fan,weight);
      }
    }
    live||=wrote;
    return wrote;
  }
  return {apply,finish:()=>{
    if(live&&variation?.randomness>0)map.authoring={...map.authoring,cteX1LastStroke:{
      version:1,...variation,space:'world-xy-metres',baked:true,origin:[...grid.origin],cellMeters:grid.cellMeters}};
    return live;
  }};
}

export function fillMaterial(map,x,y,material) {
  physicalMaterial(material);
  if(!covered(map.grid,x,y))return;
  const from=visualMaterialAt(map.terrain,gridIndex(map.grid,x,y));
  if(from===material)return;
  const q=[[x,y]],seams=new Set(map.terrain.cliffEdges.map(edgeKey));
  while(q.length){
    const [x,y]=q.pop(),i=gridIndex(map.grid,x,y);
    if(!covered(map.grid,x,y)||map.terrain.voidMask[i]||visualMaterialAt(map.terrain,i)!==from)continue;
    paintTerrainCell(map.terrain,i,material);
    for(const edge of cellEdges(x,y)){
      if(seams.has(edgeKey(edge)))continue;
      q.push(edgeCells(edge).find(p=>p[0]!==x||p[1]!==y));
    }
  }
}

export function replaceMaterial(map,from,to) {
  physicalMaterial(from);physicalMaterial(to);
  if(from===to)return;
  for(let i=0;i<map.terrain.materials.length;i++)if(visualMaterialAt(map.terrain,i)===from)paintTerrainCell(map.terrain,i,to);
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
const lipPoints=row=>row.lip??[row.start,row.end];
function structurePoints(row){
  if(row.kind==='waterfall'||!Number.isFinite(row.width)||row.width<=0)return lipPoints(row);
  const dx=row.end[0]-row.start[0],dy=row.end[1]-row.start[1],length=Math.hypot(dx,dy);
  if(length<=EPS)return [row.start,row.end];
  const a=-dy*row.width/(2*length),b=dx*row.width/(2*length);
  return [row.start,row.end].flatMap(([x,y])=>[[x+a,y+b],[x-a,y-b]]);
}
function collectRows(source,map,record,clipLocations){
  const bounds=worldBounds(map.grid);
  const waterIds=new Set(map.water.map(w=>w.id));
  const droppedSupports=new Set();
  if(source.fences)map.fences=source.fences.filter(row=>{
    if(row.points.every(point=>pointIn(point,bounds)))return true;
    record('structures',row.id,'removed');return false;
  });
  map.structures=source.structures.filter(row=>{
    const connected=row.kind!=='waterfall'||[row.from,row.to].every(id=>!source.water.some(w=>w.id===id)||waterIds.has(id));
    if(connected&&structurePoints(row).every(point=>pointIn(point,bounds)))return true;
    record('structures',row.id,'removed');
    droppedSupports.add(row.id);
    return false;
  });
  map.entities=source.entities.filter(row=>{
    if(pointIn([row.x,row.y],bounds)&&(row.airborne||!droppedSupports.has(row.surfaceId))){
      if(Number.isFinite(row.radius)&&row.radius>0&&
        [[row.x-row.radius,row.y-row.radius],[row.x+row.radius,row.y+row.radius]].some(point=>!pointIn(point,bounds)))
        record('entities',row.id,'cropped');
      return true;
    }
    if(clipLocations&&row.attachment){record('entities',row.id,'cropped');return true;}
    record('entities',row.id,'removed');
    return false;
  });
  map.locations=source.locations.flatMap(row=>{
    const rect=locationBounds(row.rect);
    if(pointIn(rect.slice(0,2),bounds)&&pointIn(rect.slice(2),bounds))return [row];
    const kept=clipLocations&&intersection(rect,bounds);
    record('locations',row.id,kept?'cropped':'removed');
    return kept?[{...row,rect:setRect(row.rect,kept)}]:[];
  });
}

function extractMap(source,{x,y,width,height},withObjects,clipLocations) {
  if(source.terrainBodies?.length)throw Error('X2 지형체 지도 자르기/크기 변경 미지원');
  dimensions(width,height);
  if(!Number.isInteger(x)||!Number.isInteger(y))throw Error('정수 셀 좌표가 필요합니다.');
  const m=source.grid.cellMeters,old=source.grid,from=cteTerrainTopology(source);
  const grid={...old,width,height,origin:[old.origin[0]+x*m,old.origin[1]+y*m]};
  const map=structuredClone({...source,grid}),terrain=map.terrain,removed=[],truncated=[];
  remapSurfaceRegion(map,(a,b)=>[a-x,b-y]);
  const changes={entities:[],locations:[],water:[],structures:[]};
  const record=(group,id,kind)=>{
    if(kind==='removed'||kind==='cropped')removed.push(id);
    if(kind==='cropped')truncated.push(id);
    changes[group].push({id,kind});
  };
  const authoredHeight=source.authoring?.initialHeight,authoredMaterial=source.authoring?.initialMaterial;
  const defaultHeight=Number.isFinite(authoredHeight)&&Math.abs(authoredHeight)<=1e5?authoredHeight:0;
  const defaultMaterial=GROUND_MATERIALS.includes(authoredMaterial)?authoredMaterial:'grass';
  terrain.heights=Array.from({length:(width+1)*(height+1)},(_,i)=>{
    const vx=i%(width+1)+x,vy=Math.floor(i/(width+1))+y;
    return vx>=0&&vx<=old.width&&vy>=0&&vy<=old.height?source.terrain.heights[vertexIndex(old,vx,vy)]:defaultHeight;
  });
  const oldCell=i=>{const [a,b]=cellXY(grid,i);return covered(old,a+x,b+y)?gridIndex(old,a+x,b+y):-1;};
  terrain.materials=Array.from({length:width*height},(_,i)=>source.terrain.materials[oldCell(i)]??defaultMaterial);
  remapVisualMaterials(terrain,source.terrain,width*height,oldCell);
  terrain.voidMask=Array.from({length:width*height},(_,i)=>source.terrain.voidMask[oldCell(i)]??false);
  const validEdge=edge=>edgeCells(edge).every(([a,b])=>covered(grid,a,b)&&!terrain.voidMask[gridIndex(grid,a,b)]);
  const edges=new Map();
  for(const edge of terrain.cliffEdges){
    const moved={...edge,x:edge.x-x,y:edge.y-y};
    if(!validEdge(moved))continue;
    edges.set(edgeKey(moved),moved);
    const [start,end]=edgeVertices(edge),axis=edge.axis==='x'?0:1,limit=axis===0?old.width:old.height;
    const cells=edgeCells(edge).map(([a,b])=>from.cell(a,b));
    for(const [point,bound,step] of [[start,0,-1],[end,limit,1]]){
      if(point[axis]!==bound||!changed(...cells.map(c=>from.corner(...point,c)[2])))continue;
      // Preserve both existing fans at a newly interior boundary vertex. The
      // seam tapers to the common default height one cell into the expansion.
      const extra={...moved};extra[edge.axis]+=step;
      if(validEdge(extra))edges.set(edgeKey(extra),extra);
    }
  }
  terrain.cliffEdges=[...edges.values()];
  terrain.splitVertices=terrain.splitVertices.map(o=>({...o,x:o.x-x,y:o.y-y,cellX:o.cellX-x,cellY:o.cellY-y}))
    .filter(o=>covered(grid,o.cellX,o.cellY));
  const prior={terrain:{splitVertices:terrain.splitVertices}},vertices=new Map();
  appendVertices(vertices,terrain.splitVertices.map(o=>[o.x,o.y]));
  for(const edge of terrain.cliffEdges)appendVertices(vertices,edgeVertices(edge));
  rewriteFans(map,prior,vertices,(vx,vy,fan)=>{
    const values=fan.map(oldCell).filter(c=>c>=0&&!source.terrain.voidMask[c])
      .map(i=>from.corner(vx+x,vy+y,i)[2]);
    return values.length?mean(values):terrain.heights[vertexIndex(grid,vx,vy)];
  });
  const bounds=worldBounds(grid);
  if(map.hydrology)map.hydrology=mapDrainedBasins(map.hydrology,point=>pointIn(point,bounds)?point:null);
  map.water=map.water.flatMap(row=>{
    const cells=row.cells.map(([a,b])=>[a-x,b-y]).filter(p=>covered(grid,...p));
    if(!cells.length){record('water',row.id,'removed');return [];}
    if(cells.length!==row.cells.length)record('water',row.id,'cropped');
    const tri=row.seed?.triangle,triangle=tri&&[tri[0]-x,tri[1]-y,tri[2]];
    if(row.seed&&(!pointIn([row.seed.x,row.seed.y],bounds)||triangle&&!covered(grid,triangle[0],triangle[1])))
      record('water',row.id,'seed');
    const halves=row.halves?.map(([a,b,half])=>[a-x,b-y,half]).filter(([a,b])=>covered(grid,a,b));
    return [{...row,cells,...(halves&&{halves}),...(triangle&&{seed:{...row.seed,triangle}})}];
  });
  if(withObjects){
    collectRows({...map,water:source.water},map,record,clipLocations);
    map.entities=map.entities.map(row=>remapCliffAttachment(row,source,map,point=>point));
  }
  else {
    const waters=new Set(map.water.filter(row=>!changes.water.some(entry=>entry.id===row.id)).map(row=>row.id));
    map.structures=map.structures.filter(row=>row.kind==='waterfall'&&waters.has(row.from)&&waters.has(row.to)&&
      lipPoints(row).every(point=>pointIn(point,bounds)));
    map.entities=[];map.locations=[];
  }
  const oldBounds=worldBounds(old);
  if(map.playBounds)map.playBounds=intersection(map.playBounds,bounds)??bounds;
  cteTerrainTopology(map);
  return {map,removed,truncated,changes,oldBounds,newBounds:bounds};
}

export function resizeMap(map,width,height,anchor='top-left',{expandPlayBounds=false,playBounds,extend}={}) {
  if(!RESIZE_ANCHORS.some(([id])=>id===anchor))throw Error('크기 변경 기준점을 지정하세요.');
  const dx=map.grid.width-width,dy=map.grid.height-height;
  const x=anchor.includes('left')?0:anchor.includes('right')?dx:Math.floor(dx/2);
  const y=anchor.includes('top')?0:anchor.includes('bottom')?dy:Math.floor(dy/2);
  const result=extractMap(map,{x,y,width,height},true,true);
  const {oldBounds,newBounds}=result,before=cteBounds(map).playBounds;
  // Preserve the established play domain in world coordinates. Opt-in
  // expansion extends it only on newly added sides, preserving any inset.
  const desired=expandPlayBounds?before.map((v,i)=>v+(i<2?Math.min(0,newBounds[i]-oldBounds[i]):
    Math.max(0,newBounds[i]-oldBounds[i]))):before;
  const after=playBounds??intersection(desired,newBounds);
  result.map.playBounds=[...(after??before)];
  result.playBoundsChange={before:[...before],after:after?[...after]:null,requiresReset:!after};
  if(after)validateCteBounds(result.map);
  if(extend&&(width>map.grid.width||height>map.grid.height))
    result.map=extendTerrain(map,result.map,extend);
  const cells=map.grid.width*map.grid.height-Math.min(map.grid.width,width)*Math.min(map.grid.height,height);
  if(cells>0)result.removed.unshift(`지형 ${cells}셀`);
  return {...result,removedCells:cells};
}

export function copyTerrain(map,rect,{vegetation=false,attachedOnly=false}={}) {
  if(rect.x<0||rect.y<0||rect.x+rect.width>map.grid.width||rect.y+rect.height>map.grid.height)
    throw Error('복사 범위가 맵 안에 있어야 합니다.');
  const clip=extractMap(map,rect,false,false).map;
  if(vegetation||attachedOnly){
    const bounds=worldBounds(clip.grid);
    clip.entities=map.entities.filter(row=>row?.kind==='doodad'&&vegetationProfile(row.asset)&&
      (!attachedOnly||row.attachment)&&pointIn([row.x,row.y],bounds))
      .map(row=>remapCliffAttachment(structuredClone(row),map,clip,point=>point));
  }
  return clip;
}

function coordinateTransform(width,height,action) {
  const swap=['rotateCW','rotateCCW','transpose','antiTranspose'].includes(action);
  if(!swap&&action!=='rotate180'&&action!=='flipX'&&action!=='flipY')throw Error('지원하지 않는 맵 변환입니다.');
  function point(x,y) {
    if(action==='rotateCW')return [height-y,x];
    if(action==='rotateCCW')return [y,width-x];
    if(action==='rotate180')return [width-x,height-y];
    if(action==='transpose')return [y,x];
    if(action==='antiTranspose')return [height-y,width-x];
    if(action==='flipX')return [width-x,y];
    return [x,height-y];
  }
  const zero=point(0,0);
  const vector=(x,y)=>point(x,y).map((v,i)=>v-zero[i]);
  const cell=(x,y)=>point(x+.5,y+.5).map(Math.floor);
  return {point,cell,vector,width:swap?height:width,height:swap?width:height};
}

function overlapArea(first,second) {
  const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  let polygon=first;
  for(const [i,a] of second.entries()){
    const b=second[(i+1)%second.length],clipped=[];
    for(const [j,p] of polygon.entries()){
      const q=polygon[(j+1)%polygon.length],c=cross(a,b,p),d=cross(a,b,q);
      if(c>=0)clipped.push(p);
      if(c*d<0){
        const t=c/(c-d);
        clipped.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);
      }
    }
    polygon=clipped;
    if(polygon.length<3)return 0;
  }
  return Math.abs(polygon.slice(1,-1).reduce((sum,p,j)=>sum+cross(polygon[0],p,polygon[j+2]),0))/2;
}

function transformWetHalves(source,map,t,world,onWaterRemap) {
  const partialRows=source.water.filter(row=>row.halves);
  if(!partialRows.length)return;
  const before=cteWaterGeometry(source),after=cteWaterGeometry(map),candidates=new Map(),winners=new Map();
  const results=new Map(partialRows.map(row=>[row.id,[]]));
  for(const row of partialRows){
    const projections=new Map();
    for(const [x,y,half] of row.halves){
      const ref=t.cell(x,y),key=cellKey(...ref),face=before.cells[before.cell(x,y)]?.[half];
      const polygon=wetPolygon(face,row.level).map(world);
      if(!polygon.length)continue;
      if(!projections.has(key))projections.set(key,{ref,polygons:[]});
      projections.get(key).polygons.push(polygon);
    }
    for(const {ref,polygons} of projections.values()){
      for(const [half,face] of (after.cells[after.cell(...ref)]??[]).entries()){
        const wet=wetPolygon(face,row.level);
        if(!wet.length)continue;
        const area=polygons.reduce((sum,polygon)=>sum+overlapArea(polygon,wet),0);
        if(area<=EPS)continue;
        const address=[...ref,half],key=cellKey(...ref);
        if(!candidates.has(key))candidates.set(key,[[null],[null]]);
        candidates.get(key)[half].push({id:row.id,address,area});
      }
    }
  }
  for(const [first,second] of candidates.values()){
    let best=[],owners=0,area=0;
    for(const a of first)for(const b of second){
      const count=Number(a!==null)+Number(b!==null&&b.id!==a?.id),overlap=(a?.area??0)+(b?.area??0);
      if(count<owners||count===owners&&overlap<=area)continue;
      best=[a,b].filter(Boolean);owners=count;area=overlap;
    }
    for(const choice of best)winners.set(choice.address.join(','),choice);
  }
  for(const {id,address} of winners.values())results.get(id).push(address);
  for(const row of map.water){
    if(!results.has(row.id))continue;
    const members=results.get(row.id);
    if(!members.length&&row.cells.length){
      // Keep the water ID and a diagnosable address when the new ground
      // triangulation cannot represent its former wet footprint.
      const candidates=row.cells.flatMap(p=>[[...p,0],[...p,1]]);
      const available=candidates.find(ref=>!winners.has(ref.join(',')));
      if(available){members.push(available);winners.set(available.join(','),{id:row.id,address:available,area:0});}
    }
    row.halves=members.sort((a,b)=>a[1]-b[1]||a[0]-b[0]||a[2]-b[2]);
    row.cells=waterCells(row.halves);
    const seed=row.seed,ref=seed?.triangle;
    if(ref&&!members.some(p=>p.every((v,i)=>v===ref[i]))){
      const [left,top]=after.xy(ref[0],ref[1]);
      if(Math.abs((seed.x-left)-(seed.y-top))<=EPS){
        const other=members.find(([x,y])=>x===ref[0]&&y===ref[1]);
        if(other)seed.triangle=[...other];
      }
    }
  }
  onWaterRemap?.(partialRows.map(row=>row.id));
}

function mapTransform(source,action,{onWaterRemap}={}) {
  const old=source.grid,t=coordinateTransform(old.width,old.height,action);
  const map=structuredClone(source),grid=map.grid,terrain=map.terrain;
  grid.width=t.width;grid.height=t.height;
  if(terrain.surfaceProfile){
    const angle=rockSurfaceProfile(terrain.surfaceProfile,old).directionDeg*Math.PI/180;
    const [dx,dy]=t.vector(Math.cos(angle),Math.sin(angle));
    terrain.surfaceProfile.directionDeg=(Math.atan2(dy,dx)*180/Math.PI+360)%360;
    remapSurfaceRegion(map,t.point);
  }
  const m=grid.cellMeters,[ox,oy]=grid.origin;
  const world=([x,y])=>t.point((x-ox)/m,(y-oy)/m).map((v,i)=>grid.origin[i]+v*m);
  if(terrain.supportPads)terrain.supportPads=terrain.supportPads.map(([x,y,r])=>[...world([x,y]),r]);
  if(map.hydrology)map.hydrology=mapDrainedBasins(map.hydrology,world);
  const rectangle=r=>{
    const ends=[world(r.slice(0,2)),world(r.slice(2))];
    return [Math.min(ends[0][0],ends[1][0]),Math.min(ends[0][1],ends[1][1]),
      Math.max(ends[0][0],ends[1][0]),Math.max(ends[0][1],ends[1][1])];
  };
  const sameDiagonal=['rotate180','transpose','antiTranspose'].includes(action);
  const transformHalf=half=>action==='antiTranspose'?half:1-half;
  for(let y=0;y<=old.height;y++)for(let x=0;x<=old.width;x++)
    terrain.heights[vertexIndex(grid,...t.point(x,y))]=source.terrain.heights[vertexIndex(old,x,y)];
  delete terrain.visualMaterials;
  for(let i=0;i<old.width*old.height;i++){
    const j=gridIndex(grid,...t.cell(...cellXY(old,i)));
    terrain.materials[j]=source.terrain.materials[i];
    setVisualOverride(terrain,j,source.terrain.visualMaterials?.[i]);
    terrain.voidMask[j]=source.terrain.voidMask[i];
  }
  terrain.cliffEdges=terrain.cliffEdges.map(edge=>{
    const [a,b]=edgeVertices(edge).map(p=>t.point(...p));
    return {...edge,...(edge.guide?{guide:edge.guide.map(world)}:{}),x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),axis:a[0]===b[0]?'y':'x'};
  });
  terrain.splitVertices=terrain.splitVertices.map(o=>{
    const [x,y]=t.point(o.x,o.y),[cellX,cellY]=t.cell(o.cellX,o.cellY);
    return {...o,x,y,cellX,cellY};
  });
  map.water=map.water.map(row=>{
    const [x,y]=row.seed?world([row.seed.x,row.seed.y]):[];
    const tri=row.seed?.triangle;
    const seed=tri?{...row.seed,x,y}:undefined;
    if(seed){
      const [a,b]=t.cell(tri[0],tri[1]),u=(x-ox)/m-a,v=(y-oy)/m-b;
      seed.triangle=[a,b,sameDiagonal?transformHalf(tri[2]):v>u?1:0];
    }
    return {...row,flow:t.vector(...row.flow),cells:row.cells.map(p=>t.cell(...p)),
      ...(sameDiagonal&&row.halves?{halves:row.halves.map(([x,y,half])=>[...t.cell(x,y),transformHalf(half)])}:null),
      ...(row.seed&&{seed:seed??{...row.seed,x,y}})};
  });
  if(!sameDiagonal)transformWetHalves(source,map,t,world,onWaterRemap);
  if(map.fences)map.fences=map.fences.map(row=>({...row,points:row.points.map(world)}));
  map.structures=map.structures.map(row=>mapStructurePoints(row,world));
  map.entities=map.entities.map(row=>{
    const [x,y]=world([row.x,row.y]);
    // Authored angle is a Three yaw, so positive rotation points from +X toward −Y.
    const a=row.rotation??0,[u,v]=t.vector(Math.cos(a),-Math.sin(a));
    return {...remapCliffAttachment(row,source,map,world),x,y,rotation:Math.atan2(-v,u)};
  });
  map.locations=map.locations.map(row=>({...row,rect:setRect(row.rect,rectangle(locationBounds(row.rect)))}));
  if(map.playBounds)map.playBounds=rectangle(map.playBounds);
  if(map.environment?.cameraBounds)map.environment.cameraBounds=rectangle(map.environment.cameraBounds);
  return map;
}

function copyInto(map,clip,x,y,zOffset,withObjects,preserveIds=new Set(),withVegetation=false) {
  const grid=map.grid,source=clip.grid,{width,height}=source;
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+width>grid.width||y+height>grid.height)
    throw Error('붙여넣기 범위가 맵을 벗어납니다.');
  if(Math.abs(grid.cellMeters-source.cellMeters)>EPS)throw Error('셀 크기가 같은 맵에 붙여넣으세요.');
  heightValue(zOffset);
  const original=cteTerrainTopology(map),before={terrain:structuredClone(map.terrain)},copied=cteTerrainTopology(clip);
  const includes=(a,b)=>covered(clip.grid,a-x,b-y);
  const moved=(a,b)=>[a+x,b+y];
  if(clip.terrain.surfaceProfile){
    if(map.terrain.surfaceProfile)throw Error('지표 결 지정 영역이 겹치거나 둘로 나뉩니다. 기존 지표 결을 기본값으로 되돌린 뒤 붙여넣으세요.');
    map.terrain.surfaceProfile=structuredClone(clip.terrain.surfaceProfile);
    remapSurfaceRegion(map,moved);
  }
  const vertices=new Map();
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const from=gridIndex(source,i,j),to=gridIndex(grid,i+x,j+y);
    map.terrain.materials[to]=clip.terrain.materials[from];
    setVisualOverride(map.terrain,to,clip.terrain.visualMaterials?.[from]);
    map.terrain.voidMask[to]=clip.terrain.voidMask[from];
    appendVertices(vertices,allCorners(i+x,j+y));
  }
  const destination=[grid.origin[0]+x*grid.cellMeters,grid.origin[1]+y*grid.cellMeters];
  const shift=p=>p.map((v,i)=>v-clip.grid.origin[i]+destination[i]);
  map.terrain.cliffEdges=map.terrain.cliffEdges.filter(edge=>{
    const sides=edgeCells(edge);
    return !sides.every(p=>includes(...p))&&sides.every(p=>!map.terrain.voidMask[gridIndex(grid,...p)]);
  }).concat(clip.terrain.cliffEdges.map(e=>({...e,...(e.guide?{guide:e.guide.map(shift)}:{}),x:e.x+x,y:e.y+y})));
  rewriteFans(map,before,vertices,(vx,vy,fan)=>{
    const inside=fan.map(c=>cellXY(grid,c)).find(p=>includes(...p));
    if(!inside)return mean(fan.map(c=>original.corner(vx,vy,c)[2]));
    return copied.corner(vx-x,vy-y,copied.cell(inside[0]-x,inside[1]-y))[2]+zOffset;
  });
  map.water=map.water.flatMap(row=>{
    const cells=row.cells.filter(p=>!includes(...p));
    const halves=row.halves?.filter(([a,b])=>!includes(a,b));
    return cells.length?[{...row,cells,...(halves&&{halves})}]:[];
  });
  if(clip.waterPolicy==='depth'&&clip.water.some(row=>row.halves))map.waterPolicy='depth';
  if(map.hydrology?.mode==='auto'&&Array.isArray(clip.hydrology?.drainedBasins)&&clip.hydrology.drainedBasins.length){
    const rows=Array.isArray(map.hydrology.drainedBasins)?[...map.hydrology.drainedBasins]:[];
    for(const marker of mapDrainedBasins(clip.hydrology,shift).drainedBasins){
      if(marker?.seed&&!rows.some(row=>Math.abs(row?.seed?.x-marker.seed.x)<EPS&&Math.abs(row?.seed?.y-marker.seed.y)<EPS))
        rows.push(marker);
    }
    if(rows.length)map.hydrology={...map.hydrology,drainedBasins:rows};
  }
  const ids=new Map([[clip.terrain.surfaceId,map.terrain.surfaceId]]);
  const reserved=[...preserveIds].map(id=>({id}));
  const nextId=(row,prefix)=>preserveIds.has(row.id)?row.id:uniqueId({...map,water:[...map.water,...reserved]},prefix);
  const firstCopiedWater=map.water.length;
  for(const row of clip.water){
    const id=nextId(row,'water');ids.set(row.id,id);
    const [seedX,seedY]=row.seed?shift([row.seed.x,row.seed.y]):[];
    const tri=row.seed?.triangle,triangle=tri&&[...moved(tri[0],tri[1]),tri[2]];
    map.water.push({...structuredClone(row),id,level:row.level+zOffset,cells:row.cells.map(p=>moved(...p)),
      ...(row.halves&&{halves:row.halves.map(([a,b,half])=>[...moved(a,b),half])}),
      ...(row.seed&&{seed:{...row.seed,x:seedX,y:seedY,...(triangle&&{triangle})}})});
  }
  for(let i=firstCopiedWater;i<map.water.length;i++)map.water[i]=remapAutoBasin(map.water[i],ids);
  if(withObjects){
    const bounds=worldBounds({...grid,width,height,origin:destination});
    // Mirroring replaces the target half. Features crossing the mirror line stay.
    map.structures=map.structures.filter(row=>lipPoints(row).some(point=>!pointIn(point,bounds)));
    map.entities=map.entities.filter(row=>!pointIn([row.x,row.y],bounds));
    map.locations=map.locations.filter(row=>{
      const r=locationBounds(row.rect);return !pointIn(r.slice(0,2),bounds)||!pointIn(r.slice(2),bounds);
    });
  }
  for(const row of clip.structures){
    if(!withObjects&&row.kind!=='waterfall')continue;
    const id=nextId(row,row.kind);ids.set(row.id,id);
    map.structures.push({...mapStructurePoints(structuredClone(row),shift),id,
      ...(row.kind==='waterfall'?{from:ids.get(row.from)??row.from,to:ids.get(row.to)??row.to}:{})});
  }
  if(!withObjects&&!withVegetation)return;
  for(const row of clip.entities){
    const [x,y]=shift([row.x,row.y]),id=nextId(row,row.kind);
    map.entities.push({...remapCliffAttachment(structuredClone(row),clip,map,shift),id,x,y,
      surfaceId:ids.get(row.surfaceId)??row.surfaceId,
      ...((row.airborne||row.attachment)&&Number.isFinite(row.z)?{z:row.z+zOffset}:{})});
  }
  if(!withObjects)return;
  for(const row of clip.locations){
    const [x,y]=shift([row.rect.x,row.rect.y]),id=uniqueId(map,'loc');
    map.locations.push({...structuredClone(row),id,rect:{...row.rect,x,y}});
  }
}

export function pasteTerrain(map,clipboard,x,y,zOffset=0,{vegetation=false}={}) {
  const draft={...map,terrain:structuredClone(map.terrain),structures:[...map.structures],
    entities:vegetation?[...map.entities]:map.entities};
  copyInto(draft,clipboard,x,y,zOffset,false,new Set(),vegetation);
  cteTerrainTopology(draft);
  Object.assign(map,{terrain:draft.terrain,water:draft.water,structures:draft.structures,entities:draft.entities});
  if(draft.waterPolicy!==undefined)map.waterPolicy=draft.waterPolicy;
  if(draft.hydrology!==undefined)map.hydrology=draft.hydrology;
  return map;
}

export function clearTerrain(map,{x,y,width,height}) {
  const blank=createMap({width,height,cellMeters:map.grid.cellMeters,
    material:map.authoring?.initialMaterial,initialHeight:map.authoring?.initialHeight});
  pasteTerrain(map,blank,x,y);
  if(map.hydrology){
    const {origin:[ox,oy],cellMeters:m}=map.grid;
    const area=worldBounds({...blank.grid,origin:[ox+x*m,oy+y*m]});
    map.hydrology=mapDrainedBasins(map.hydrology,point=>pointIn(point,area)?null:point);
  }
  return map;
}

export function transformTerrainSelection(map,rect,action,options) {
  const extracted=copyTerrain(map,rect,{attachedOnly:true}),clip=mapTransform(extracted,action,options);
  const originallySelected=(x,y)=>x>=rect.x&&y>=rect.y&&x<rect.x+rect.width&&y<rect.y+rect.height;
  const fullWater=map.water.filter(row=>row.cells.every(p=>originallySelected(...p)));
  const preserved=new Set([...fullWater,...extracted.structures,...extracted.entities].map(row=>row.id));
  const result=structuredClone(map);
  result.structures=result.structures.filter(row=>!preserved.has(row.id));
  const originalOrder=new Map(result.entities.map((row,index)=>[row.id,index]));
  result.entities=result.entities.filter(row=>!preserved.has(row.id));
  if(result.terrain.surfaceProfile){
    const [x,y,w,h]=result.terrain.surfaceProfile.rect;
    if(originallySelected(x,y)&&originallySelected(x+w-1,y+h-1))delete result.terrain.surfaceProfile;
  }
  clearTerrain(result,rect);
  copyInto(result,clip,rect.x,rect.y,0,false,preserved,true);
  result.entities.sort((a,b)=>originalOrder.get(a.id)-originalOrder.get(b.id));
  cteTerrainTopology(result);
  return {map:result,rect:{...rect,width:clip.grid.width,height:clip.grid.height}};
}

export function transformMap(map,action,options) {
  if(map.terrainBodies?.length)throw Error('X2 지형체 전체 변환 미지원');
  if(action!=='mirrorX'&&action!=='mirrorY')return mapTransform(map,action,options);
  const {width,height}=map.grid;
  const x=action==='mirrorX'?Math.ceil(width/2):0,y=action==='mirrorY'?Math.ceil(height/2):0;
  if(x===width||y===height)return structuredClone(map);
  const reflected=mapTransform(map,action==='mirrorX'?'flipX':'flipY',options);
  const clip=extractMap(reflected,{x,y,width:width-x,height:height-y},true,false).map;
  const result=structuredClone(map);
  copyInto(result,clip,x,y,0,true);
  cteTerrainTopology(result);
  return result;
}

// A scratch map only; never mutate or regenerate a campaign source.
export const CTE_X1_LAB_ID='cte-x1-surface-lab';
export const cteX1LabProfile=()=>({version:2,kind:'granite-fractured',rect:[3,3,8,4],seed:31871,
  facetSpacingM:.55,sizeVariation:.5,reliefM:.035,directionDeg:32,anisotropy:2.5,jointSpacingM:1.2,weathering:.25,boundaryBlendM:.4});
export function createCteX1Lab(){
  const map=createMap({id:CTE_X1_LAB_ID,title:'CTE-X1 암반 비교',width:14,height:10,cellMeters:1});
  for(let y=0;y<=10;y++)for(let x=0;x<=14;x++)map.terrain.heights[y*15+x]=
    Math.round((.07*x+.04*y+.16*terrainNoise(1771,x/4,y/4))*1e6)/1e6;
  for(let y=2;y<8;y++)for(let x=2;x<12;x++)map.terrain.materials[y*14+x]='rock';
  return map;
}
