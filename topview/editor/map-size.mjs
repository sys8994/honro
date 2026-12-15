import {fencePath} from '../src/cte/boundaries.mjs';
import {remapVisualMaterials} from '../src/cte/environment-catalog.mjs';
import {cteBounds,cteTerrainTopology,cteWaterGeometry,validateCteBounds} from '../src/cte/map.mjs';
import {previewFlood,waterCells,waterHalfRefs,wetPolygon} from '../src/cte/water.mjs';
import {remapCliffAttachment} from '../src/cte/vegetation.mjs';
import {RESIZE_ANCHORS,remapSurfaceRegion} from './terrain-edit.mjs';
import {mapDrainedBasins,mapStructurePoints} from './document.mjs';

const EPS=1e-7;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const key=point=>point.join(',');
const lerp=(a,b,t)=>a+(b-a)*t;
const vertexIndex=(width,x,y)=>y*(width+1)+x;
const faceCenter=([a,b,c])=>[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3];

// Grid lines through authored cliff nodes get matching destination grid
// lines so the same two height fans survive a stretch.
function axisFit(before,after,critical) {
  const source=[...new Set([0,...critical,before])].sort((a,b)=>a-b);
  if(source.length>after+1)
    return {forward:x=>x*after/before,reverse:x=>x*before/after,hasSpace:false,linear:true};
  const result=[0];
  for(let i=1;i<source.length;i++)
    result.push(clamp(Math.round(source[i]*after/before),result[i-1]+1,after-source.length+i+1));
  function project(value,from,to){
    let lower=0,upper=from.length-1;
    while(upper-lower>1){
      const middle=(lower+upper)>>1;
      if(from[middle]<=value)lower=middle;else upper=middle;
    }
    return lerp(to[lower],to[upper],(value-from[lower])/(from[upper]-from[lower]));
  }
  const linear=result.every((value,i)=>Math.abs(value-source[i]*after/before)<EPS);
  return {forward:value=>project(value,source,result),reverse:value=>project(value,result,source),hasSpace:true,linear};
}

function worldAxis(axis,oldOrigin,newOrigin,oldStep,newStep,oldCells,newCells) {
  if(axis.linear){
    const scale=newCells*newStep/(oldCells*oldStep);
    if(scale===1&&oldOrigin===newOrigin)return {forward:x=>x,reverse:x=>x,scale};
    return {forward:x=>newOrigin+(x-oldOrigin)*scale,reverse:x=>oldOrigin+(x-newOrigin)/scale,scale};
  }
  return {forward:x=>newOrigin+axis.forward((x-oldOrigin)/oldStep)*newStep,
    reverse:x=>oldOrigin+axis.reverse((x-newOrigin)/newStep)*oldStep};
}

function sampleHeight(original,topology,x,y,hintX=x,hintY=y) {
  const {width,height}=topology.grid;
  const ax=clamp(Math.floor(hintX),0,width-1),ay=clamp(Math.floor(hintY),0,height-1);
  const u=clamp(x-ax,0,1),v=clamp(y-ay,0,1),cell=topology.cell(ax,ay);
  const z=(a,b)=>cell<0?original.heights[vertexIndex(width,a,b)]:topology.corner(a,b,cell)[2];
  const a=z(ax,ay),d=z(ax+1,ay+1);
  if(u>=v){
    const b=z(ax+1,ay);
    return a+(b-a)*u+(d-b)*v;
  }
  const c=z(ax,ay+1);
  return a+(d-c)*u+(c-a)*v;
}

function refAt(grid,x,y) {
  const [ox,oy]=grid.origin,m=grid.cellMeters;
  const u=clamp((x-ox)/m,0,grid.width-EPS),v=clamp((y-oy)/m,0,grid.height-EPS);
  const a=Math.floor(u),b=Math.floor(v);
  return [a,b,Number(v-b>u-a)];
}

function transferCliffHeights(map,oldTerrain,oldTopology,px,py,warnings) {
  const {terrain,grid:{width}}=map;
  const topology=cteTerrainTopology(map,{ignoreOverrides:true}),corners=new Map(),incident=new Map();
  for(const vertex of topology.groups.keys()){
    const x=vertex%(width+1),y=Math.floor(vertex/(width+1)),u=px.reverse(x),v=py.reverse(y);
    const fans=topology.fans(x,y).map(cells=>{
      const sum=cells.reduce((total,c)=>{
        const a=px.reverse(lerp(x,c%width+.5,1e-4)),b=py.reverse(lerp(y,Math.floor(c/width)+.5,1e-4));
        return total+sampleHeight(oldTerrain,oldTopology,u,v,a,b);
      },0);
      return {cells,z:sum/cells.length};
    });
    corners.set(vertex,fans);
  }
  for(const edge of topology.edges.values())for(const point of edge.ends){
    const vertex=topology.vertex(...point);
    if(!incident.has(vertex))incident.set(vertex,[]);
    incident.get(vertex).push(edge);
  }
  const height=(vertex,cell)=>corners.get(vertex)?.find(fan=>fan.cells.includes(cell))?.z??terrain.heights[vertex];
  let merged=0;
  function merge(vertex){
    if(corners.delete(vertex))merged++;
  }
  for(const [vertex,edges] of incident){
    const elevations=[...new Set(edges.flatMap(edge=>edge.cells.map(cell=>height(vertex,cell))))].sort((a,b)=>a-b);
    if(elevations.slice(1).some((z,i)=>{
      const mid=(z+elevations[i])/2;
      return edges.filter(({cells:[a,b]})=>(height(vertex,a)>mid)!==(height(vertex,b)>mid)).length>2;
    }))merge(vertex);
  }
  for(const [vertex,fans] of corners){
    const [base,...other]=fans;
    terrain.heights[vertex]=base.z;
    for(const {cells:[cell],z} of other)if(Math.abs(z-base.z)>EPS)
      terrain.splitVertices.push({x:vertex%(width+1),y:Math.floor(vertex/(width+1)),
        cellX:cell%width,cellY:Math.floor(cell/width),z});
  }
  if(merged)warnings.push(`서로 겹치는 절벽 꼭짓점 ${merged}곳을 하나의 높이로 합쳤습니다.`);
}

function rebuildWater(source,map,toOld,toWorld,warnings) {
  if(!source.water.length)return [];
  const geometry=cteWaterGeometry(map);
  const auto=source.hydrology?.mode==='auto';
  const depth=source.waterPolicy==='depth'||source.water.some(row=>row.halves!==undefined)||
    source.structures.some(row=>row.kind==='waterfall'&&row.lip!==undefined);
  const owners=new Map(source.water.flatMap(row=>waterHalfRefs(row).map(ref=>[key(ref),row])));
  const results=new Map(source.water.map(row=>[row.id,[]]));
  const oldGrid=source.grid;
  for(const [index,faces] of geometry.cells.entries())for(const [half,face] of (faces??[]).entries()){
    const [x,y]=faceCenter(face);
    const owner=owners.get(key(refAt(oldGrid,...toOld([x,y]))));
    if(owner&&wetPolygon(face,owner.level).length)
      results.get(owner.id).push([index%map.grid.width,Math.floor(index/map.grid.width),half]);
  }
  const next=[];
  for(const row of source.water){
    const {id,level}=row,claimed=results.get(id),claimedKeys=new Set(claimed.map(key));
    const mapped=row.seed&&toWorld([row.seed.x,row.seed.y]);
    const sample=([a,b,half])=>{
      const polygon=wetPolygon(geometry.cells[geometry.cell(a,b)]?.[half],level);
      const [x,y]=faceCenter(polygon);
      return {x,y,triangle:[a,b,half]};
    };
    let seed=mapped&&{...row.seed,x:mapped[0],y:mapped[1],triangle:refAt(map.grid,...mapped)};
    if(auto){
      if(!seed&&claimed.length)seed=sample(claimed[0]);
      if(!claimed.length)warnings.push(`${id} 수역의 새 시작점을 확인하세요.`);
      next.push({...row,cells:waterCells(claimed),halves:claimed,...(seed?{seed}:{})});
      continue;
    }
    if(depth){
      let region;
      for(const point of [seed,claimed[0]&&sample(claimed[0])].filter(Boolean)){
        try{
          const valid=previewFlood(geometry,next,point,level);
          const compatible=valid.contacts.every(contact=>contact.kind==='cliff'||
            contact.kind==='adjacent'&&!contact.differentLevel);
          const outside=valid.halves.filter(ref=>!claimedKeys.has(key(ref))).length;
          // A disappearing rim must never flood a formerly dry valley.
          if(compatible&&outside<valid.halves.length&&outside<=Math.max(2,claimed.length*.25)){
            region=valid;break;
          }
        }catch{/* The old seed can now land above the shore. Try the new wet face. */}
      }
      if(region){
        const {cells,halves,seed}=region;
        next.push({...row,cells,halves,seed});
        continue;
      }
      if(!claimedKeys.has(key(seed?.triangle??[]))&&claimed.length)seed=sample(claimed[0]);
      warnings.push(`${id} 수역의 새 연결 범위와 시작점을 확인하세요.`);
    }else if(!claimed.length)warnings.push(`${id} 수역이 새 격자에서 너무 작아졌습니다.`);
    next.push({...row,cells:waterCells(claimed),...(depth?{halves:claimed}:{}),...(seed?{seed}:{})});
  }
  return next;
}

/**
 * Resample the authored triangles onto the selected grid and footprint.
 * Heights, water levels and unit/Doodad sizes stay in absolute meters.
 */
export function fitMapSize(source,width,height,anchor='center',{cellMeters=source.grid.cellMeters,expandPlayBounds=false}={}) {
  if(source.terrainBodies?.length)throw Error('X2 지형체 지도 크기 변경 미지원');
  if(![width,height].every(n=>Number.isInteger(n)&&n>=1)||width*height>65536)
    throw Error('맵 크기는 양의 정수이며 최대 65,536셀입니다.');
  if(!Number.isFinite(cellMeters)||cellMeters<.4||cellMeters>8)
    throw Error('격자 크기는 0.4~8m 사이여야 합니다.');
  if(!RESIZE_ANCHORS.some(([id])=>id===anchor))throw Error('크기 변경 기준점을 지정하세요.');
  const before=source.grid,oldStep=before.cellMeters,[ox,oy]=before.origin;
  const [fx,fy]=[anchor.includes('left')?0:anchor.includes('right')?1:.5,
    anchor.includes('top')?0:anchor.includes('bottom')?1:.5];
  const nx=ox+(before.width*oldStep-width*cellMeters)*fx,ny=oy+(before.height*oldStep-height*cellMeters)*fy;
  const {terrainBounds:oldBounds,playBounds}=cteBounds(source),newBounds=[nx,ny,nx+width*cellMeters,ny+height*cellMeters];
  const destination={map:structuredClone(source),oldBounds,newBounds,removed:[],truncated:[],removedCells:0,
    changes:{entities:[],locations:[],water:[],structures:[]},warnings:[],
    playBoundsChange:{before:playBounds,after:playBounds,requiresReset:false}};
  if(width===before.width&&height===before.height&&cellMeters===oldStep){
    if(expandPlayBounds)destination.playBoundsChange.after=destination.map.playBounds=newBounds;
    return destination;
  }
  const {map,warnings}=destination;
  map.grid={...before,origin:[nx,ny],width,height,cellMeters};
  const oldTopology=cteTerrainTopology(source),oldTerrain=source.terrain,terrain=map.terrain;
  const critical=[...oldTopology.edges.values()].flatMap(edge=>edge.ends);
  const px=axisFit(before.width,width,critical.map(p=>p[0]));
  const py=axisFit(before.height,height,critical.map(p=>p[1]));
  remapSurfaceRegion(map,(x,y)=>[Math.round(px.forward(x)),Math.round(py.forward(y))]);
  if(oldTerrain.surfaceProfile&&!terrain.surfaceProfile)warnings.push('지표 결 지정 영역이 한 셀보다 작아 재질 기본값으로 돌아갑니다.');
  const xAxis=worldAxis(px,ox,nx,oldStep,cellMeters,before.width,width);
  const yAxis=worldAxis(py,oy,ny,oldStep,cellMeters,before.height,height);
  const uniformScale=xAxis.scale===yAxis.scale?xAxis.scale:undefined;
  const world=([x,y])=>[xAxis.forward(x),yAxis.forward(y)];
  if(terrain.supportPads)terrain.supportPads=terrain.supportPads.map(([x,y,r])=>[...world([x,y]),r*Math.max(xAxis.scale,yAxis.scale)]);
  if(map.hydrology)map.hydrology=mapDrainedBasins(map.hydrology,world);
  const old=([x,y])=>[xAxis.reverse(x),yAxis.reverse(y)];
  const rect=bounds=>[...world(bounds.slice(0,2)),...world(bounds.slice(2,4))];

  const srcIndex=i=>Math.floor(py.reverse(Math.floor(i/width)+.5))*before.width+
    Math.floor(px.reverse(i%width+.5));
  terrain.materials=Array.from({length:width*height},(_,i)=>oldTerrain.materials[srcIndex(i)]);
  remapVisualMaterials(terrain,oldTerrain,width*height,srcIndex);
  terrain.voidMask=Array.from({length:width*height},(_,i)=>oldTerrain.voidMask[srcIndex(i)]);
  terrain.heights=Array.from({length:(width+1)*(height+1)},(_,i)=>
    sampleHeight(oldTerrain,oldTopology,px.reverse(i%(width+1)),py.reverse(Math.floor(i/(width+1)))));
  terrain.splitVertices=[];
  const realCell=(x,y)=>x>=0&&y>=0&&x<width&&y<height&&!terrain.voidMask[y*width+x];
  const edges=new Map();
  for(const {ends,horizontal,guide} of oldTopology.edges.values()){
    const [[x,y],[b,c]]=ends.map(([a,d])=>[Math.round(px.forward(a)),Math.round(py.forward(d))]);
    const count=horizontal?b-x:c-y;
    for(let i=0;i<count;i++){
      const ex=x+(horizontal?i:0),ey=y+(horizontal?0:i),axis=horizontal?'x':'y';
      if(realCell(ex,ey)&&realCell(ex-Number(!horizontal),ey-Number(horizontal)))
        edges.set(`${axis}:${ex},${ey}`,{axis,x:ex,y:ey,...(guide?{guide:guide.map(world)}:{})});
    }
  }
  terrain.cliffEdges=[...edges.values()];
  if(!px.hasSpace||!py.hasSpace)
    warnings.push('일부 절벽선이 축소 격자에서 같은 경계에 모였습니다.');
  transferCliffHeights(map,oldTerrain,oldTopology,px,py,warnings);
  map.water=rebuildWater(source,map,old,world,warnings).map(row=>{
    if(uniformScale!==undefined)return row;
    const [dx,dy]=row.flow;
    const [x,y]=[dx*width/before.width,dy*height/before.height],speed=Math.hypot(dx,dy),length=Math.hypot(x,y);
    return length>0?{...row,flow:[x*speed/length,y*speed/length]}:row;
  });
  if(source.fences)map.fences=source.fences.map(row=>{
    const points=row.points.map(world);
    const ratio=fencePath({...row,points,gaps:[]}).length/fencePath(row).length;
    return {...row,points,...(row.gaps?{gaps:row.gaps.map(pair=>pair.map(t=>t*ratio))}:{})};
  });
  map.structures=source.structures.map(row=>{
    const fitted=mapStructurePoints(row,world);
    if(uniformScale===1)return fitted;
    if(row.kind==='waterfall'){
      if(row.width!==undefined&&Array.isArray(fitted.lip)&&fitted.lip.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))){
        fitted.width=fitted.lip.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-fitted.lip[i][0],p[1]-fitted.lip[i][1]),0);
      }
      return fitted;
    }
    if(![row.start,row.end].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))return fitted;
    const [dx,dy]=row.end.map((value,i)=>value-row.start[i]),length=Math.hypot(dx,dy);
    if(length<EPS)return fitted;
    const around=row.start.map((value,i)=>(value+row.end[i])/2);
    const half=(row.width??.8)/2;
    const [a,b]=[-1,1].map(side=>world([around[0]-side*dy/length*half,around[1]+side*dx/length*half]));
    return {...fitted,width:Math.max(.8,Math.hypot(a[0]-b[0],a[1]-b[1]))};
  });
  map.entities=source.entities.map(row=>{
    const [x,y]=world([row.x,row.y]);
    const fitted=remapCliffAttachment(row,source,map,world);
    if(uniformScale!==undefined)return {...fitted,x,y};
    const angle=row.rotation??0,[a,b]=world([row.x+Math.cos(angle),row.y-Math.sin(angle)]);
    return {...fitted,x,y,rotation:Math.atan2(y-b,a-x)};
  });
  map.locations=source.locations.map(row=>{
    const {x,y,width,height}=row.rect;
    if(uniformScale!==undefined){
      const [left,top]=world([x,y]);
      return {...row,rect:{...row.rect,x:left,y:top,width:width*uniformScale,height:height*uniformScale}};
    }
    const [left,top,right,bottom]=rect([x,y,x+width,y+height]);
    return {...row,rect:{...row.rect,x:left,y:top,width:right-left,height:bottom-top}};
  });
  map.playBounds=expandPlayBounds?newBounds:rect(playBounds);
  if(map.environment?.cameraBounds)map.environment.cameraBounds=rect(map.environment.cameraBounds);
  destination.playBoundsChange.after=map.playBounds;
  const generated=map.authoring?.randomSurface?.rect;
  if(generated){
    const [x,y]=[Math.round(px.forward(generated.x)),Math.round(py.forward(generated.y))];
    generated.width=Math.max(1,Math.round(px.forward(generated.x+generated.width))-x);
    generated.height=Math.max(1,Math.round(py.forward(generated.y+generated.height))-y);
    generated.x=x;generated.y=y;
  }
  validateCteBounds(map);
  return destination;
}
