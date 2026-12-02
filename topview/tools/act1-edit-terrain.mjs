import {createMap} from '../editor/terrain-edit.mjs';
import {terrainNoise,terrainFade} from '../editor/terrain-noise.mjs';
import {buildCtePacket,cteWaterGeometry} from '../src/cte/map.mjs';
import {previewFlood} from '../src/cte/water.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

const GROUND_KINDS=new Set(['ground','valley','bank','riverbed','ramp','stairs','riser','cliff']);
const CONTINUOUS_KINDS=new Set(['bank','ramp','stairs','riser']);
const round=value=>Math.round(value*10000)/10000;
const mean=values=>values.reduce((sum,value)=>sum+value,0)/values.length;

function buildSourceIndex(packet) {
  // The path is drawn during authoring, but is not a separate collision layer in MAP-3.
  const paint=[];
  for(const [name,kind] of [['path','path'],['pathEdge','dirt']]) {
    const source=packet.surfaces[name]??[],points=[];
    for(let i=0;i<source.length;i+=9) {
      for(const j of [i,i+6,i+3])points.push(source[j],source[j+2],source[j+1]);
    }
    if(points.length)paint.push({kind,id:name,landable:true,points});
  }
  const shapes=packet.collision.surfaces.filter(row=>GROUND_KINDS.has(row.kind)||
    row.kind==='water'&&row.id==='terrain:water');
  return buildWorldCollision({bounds:packet.bounds,collision:{version:1,surfaces:[...shapes,...paint]}},
    .00002,{prepareSweeps:false});
}

const ground=face=>GROUND_KINDS.has(face.kind)&&face.kind!=='cliff';
const wall=face=>face.kind==='cliff';
const water=face=>face.kind==='water';

function terrainSample(index,x,y) {
  return index.support(x,y,Infinity,ground)??index.support(x,y,Infinity,wall);
}

function bridgeBand({start,end,width},[x,y],padding,entrancesOnly=false) {
  const dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
  const u=x-start[0],v=y-start[1],along=(u*dx+v*dy)/length,across=(u*dy-v*dx)/length;
  return Math.abs(across)<=width*.5+padding&&(entrancesOnly
    ?Math.min(Math.abs(along),Math.abs(along-length))<=padding
    :along>=-padding&&along<=length+padding);
}

function smoothLedges(source,centers,bridges,stage) {
  const {grid:{width,height,cellMeters,origin},terrain}=source,stride=width+1;
  const strength=new Float32Array(terrain.heights.length),seed=stage*16453;
  const get=(x,y)=>x>=0&&x<width&&y>=0&&y<height?centers[y*width+x]:undefined;
  function mark(x,y,a,b,axis) {
    if(!a||!b||CONTINUOUS_KINDS.has(a.kind)||CONTINUOUS_KINDS.has(b.kind)||
      a.kind===b.kind&&a.kind==='ground'&&a.level===b.level||Math.abs(a.z-b.z)<.6)return;
    const cx=x+(axis==='x' ? .5 : 0),cy=y+(axis==='y' ? .5 : 0);
    const radius=2.45+terrainNoise(seed,cx*.24,cy*.24)*.5;
    for(let py=Math.max(0,y-3);py<=Math.min(height,y+3);py++)for(let px=Math.max(0,x-3);px<=Math.min(width,x+3);px++){
      const distance=Math.hypot(px-cx,py-cy);
      if(distance>=radius)continue;
      const index=py*stride+px;
      strength[index]=Math.max(strength[index],terrainFade(1-distance/radius));
    }
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const center=get(x,y);
    if(x)mark(x,y,get(x-1,y),center,'y');
    if(y)mark(x,y,get(x,y-1),center,'x');
  }
  for(let y=0;y<=height;y++)for(let x=0;x<=width;x++) {
    const i=y*stride+x,blend=strength[i];
    if(!blend||bridges.some(row=>bridgeBand(row,[origin[0]+x*cellMeters,origin[1]+y*cellMeters],cellMeters*1.65)))continue;
    const radius=1.68+terrainNoise(seed+5,x*.19,y*.19)*.31;
    let sum=0,total=0;
    for(let dy=-2;dy<2;dy++)for(let dx=-2;dx<2;dx++){
      const point=get(x+dx,y+dy),distance=Math.hypot(dx+.5,dy+.5);
      if(!point||distance>=radius)continue;
      const weight=1-distance/radius;
      sum+=point.z*weight;total+=weight;
    }
    if(!total)continue;
    const height=terrain.heights[i],target=sum/total;
    const variation=terrainNoise(seed+17,x*.31,y*.31)*Math.min(.28,Math.abs(target-height)*.2);
    terrain.heights[i]=round(height+(target-height+variation)*blend);
  }
}

function containUpperWater(source,upperWater,bridges) {
  if(!upperWater.length)return;
  const {grid:{width,height,cellMeters,origin},terrain:{heights}}=source,stride=width+1;
  for(let y=0;y<=height;y++)for(let x=0;x<=width;x++){
    const touching=[[x-1,y-1],[x,y-1],[x-1,y],[x,y]].filter(([a,b])=>a>=0&&a<width&&b>=0&&b<height);
    const sides=touching.map(([a,b])=>upperWater[b*width+a]);
    const levels=sides.filter(Number.isFinite);
    if(!levels.length)continue;
    const i=y*stride+x,level=Math.max(...levels);
    const point=[origin[0]+x*cellMeters,origin[1]+y*cellMeters];
    const landing=bridges.some(row=>bridgeBand(row,point,cellMeters*1.7,true));
    // A high pool must end at a physical bank now that no split fan
    // separates its surface from the lower terrain.
    heights[i]=round(!landing&&sides.every(z=>z===level)?Math.min(heights[i],level-.16):Math.max(heights[i],level+.16));
  }
}

function tidyShoreLevels(source,levels) {
  const {heights}=source.terrain;
  // Keep sub-resolution shoreline slivers from straddling the flood area epsilon.
  for(let i=0;i<heights.length;i++){
    const close=levels.find(level=>Math.abs(heights[i]-level)<.035);
    if(close!==undefined)heights[i]=close;
  }
}

function levelBridgeEntrances(source,{start,end,width},index) {
  const {grid:{origin,cellMeters,width:w,height:h},terrain}=source;
  const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
  const dx=(end[0]-start[0])/length,dy=(end[1]-start[1])/length;
  for(const [i,[x,y]] of [start,end].entries()){
    const z=terrainSample(index,x,y)?.z;
    if(!Number.isFinite(z))continue;
    const side=i?1:-1,steps=Math.ceil(width/.12);
    for(const t of [0,.025,.28])for(let j=0;j<=steps;j++){
      const offset=width*(j/steps-.5);
      const a=(x+t*side*dx-offset*dy-origin[0])/cellMeters;
      const b=(y+t*side*dy+offset*dx-origin[1])/cellMeters;
      const gx=Math.floor(a),gy=Math.floor(b);
      if(gx<0||gy<0||gx>=w||gy>=h||terrain.voidMask[gy*w+gx])continue;
      // Match the CTE cell diagonal and level only the triangles supporting the footing.
      const corners=[[gx,gy],[gx+1,gy+1],a-gx>=b-gy?[gx+1,gy]:[gx,gy+1]];
      for(const [vx,vy] of corners)terrain.heights[vy*(w+1)+vx]=round(z);
    }
  }
}

function fitWater(source,index,upperWater,primaryWaterLevel) {
  const geometry=cteWaterGeometry(source);
  const candidates=[];
  for(const [cell,faces] of geometry.cells.entries())for(const face of faces??[]) {
    const [x,y,z]=[0,1,2].map(i=>mean(face.map(p=>p[i])));
    const entry=index.support(x,y,Infinity,water);
    if(entry&&entry.z-z>.015&&(entry.z===primaryWaterLevel||upperWater[cell]===entry.z))
      candidates.push({x,y,level:entry.z,depth:entry.z-z});
  }
  candidates.sort((a,b)=>b.level-a.level||b.depth-a.depth);
  const claimed=new Set(),regions=[];
  for(const {x,y,level} of candidates) {
    const {origin,cellMeters}=geometry.grid,gx=(x-origin[0])/cellMeters,gy=(y-origin[1])/cellMeters;
    const ax=Math.floor(gx),ay=Math.floor(gy),half=Number(gx-ax<gy-ay);
    if(claimed.has(`${ax},${ay},${half}`))continue;
    const preview=previewFlood(geometry,regions,{x,y,triangle:[ax,ay,half]},level);
    if(preview.contacts.some(contact=>contact.kind!=='cliff'))continue;
    for(const ref of preview.halves)claimed.add(ref.join(','));
    regions.push({id:`act1-water-${regions.length+1}`,level,flow:[0,0],seed:preview.seed,
      cells:preview.cells,halves:preview.halves});
  }
  return regions;
}

function linkReferences(map,packet,collision,links) {
  return links.map(({id,sides,kind,steps,finish})=>{
    const xs=packet.metersPerCell/map.tileWidth,ys=packet.metersPerCell/map.tileHeight;
    const ends=sides.map(side=>side.map(([x,y])=>[x*xs,y*ys]));
    const [start,end]=ends.map(side=>[mean(side.map(p=>p[0])),mean(side.map(p=>p[1]))]);
    const widths=ends.map(([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1]));
    const height=([x,y])=>collision.support(x,y,Infinity,face=>face.landable&&face.id===id)?.z;
    return {id,kind,start:start.map(round),end:end.map(round),width:round(mean(widths)),
      heights:[height(start)??null,height(end)??null],steps,...(finish?{finish}:{})};
  });
}

/** Materialize an editable copy of the baked world mesh on a regular CTE grid. */
export function convertAct1Terrain(map,packet,collision) {
  if(packet.version!==1||packet.visualHash!==map.meta?.visualHash||!map.meta.map3)
    throw Error('Act I MAP-3 source and XYZ packet do not match.');
  const stage=map.meta.stage;
  const cellMeters=packet.metersPerCell/2;
  const playBounds=[...packet.bounds],margin=stage>=4?7:0;
  const width=Math.round((playBounds[2]-playBounds[0])/cellMeters)+2*margin;
  const height=Math.round((playBounds[3]-playBounds[1])/cellMeters)+2*margin;
  const source=createMap({id:`act1-${String(stage).padStart(2,'0')}-edit`,title:map.meta.title,width,height,cellMeters});
  source.grid.origin=playBounds.slice(0,2).map(value=>round(value-margin*cellMeters));
  source.playBounds=playBounds;
  source.campaign={stage};
  source.environment={...source.environment,climate:map.meta.climate,cameraBounds:playBounds};
  source.terrain.surfaceId='act1-ground';
  const index=buildSourceIndex(packet);
  const point=(x,y)=>[source.grid.origin[0]+x*cellMeters,source.grid.origin[1]+y*cellMeters];
  const centers=[],upperWater=[];
  let primaryWaterLevel=Infinity;
  for(const {kind,id,points} of packet.collision.surfaces)if(kind==='water'&&id==='terrain:water')
    for(let i=2;i<points.length;i+=3)primaryWaterLevel=Math.min(primaryWaterLevel,points[i]);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const [wx,wy]=point(x+.5,y+.5),sample=terrainSample(index,wx,wy);
    const id=centers.length;
    centers.push(sample);
    source.terrain.voidMask[id]=!sample;
    if(!sample)continue;
    const waterSurface=index.support(wx,wy,Infinity,water);
    if(waterSurface&&waterSurface.z>primaryWaterLevel&&waterSurface.z>sample.z)
      upperWater[id]=round(waterSurface.z);
    const paint=index.support(wx,wy,sample.z+.25,face=>face.kind==='path'||face.kind==='dirt');
    source.terrain.materials[id]=paint&&paint.z>sample.z-.25?paint.kind:
      ['bank','cliff'].includes(sample.kind)?'rock':sample.kind==='riverbed'?'dirt':'grass';
  }
  for(let y=0;y<=height;y++)for(let x=0;x<=width;x++) {
    const [wx,wy]=point(x,y),sample=terrainSample(index,wx,wy);
    const neighbors=[[x-1,y-1],[x,y-1],[x,y],[x-1,y]].flatMap(([a,b])=>
      a>=0&&a<width&&b>=0&&b<height&&centers[b*width+a]?[centers[b*width+a].z]:[]);
    source.terrain.heights[y*(width+1)+x]=round(sample?.z??(neighbors.length?mean(neighbors):0));
  }
  const bridges=linkReferences(map,packet,collision,packet.bridges??[]);
  const usableBridges=bridges.filter(row=>row.kind==='bridge');
  smoothLedges(source,centers,usableBridges,stage);
  containUpperWater(source,upperWater,usableBridges);
  tidyShoreLevels(source,[...new Set([primaryWaterLevel,...upperWater.filter(Number.isFinite)])]);
  source.water=fitWater(source,index,upperWater,primaryWaterLevel);
  const connectors=linkReferences(map,packet,collision,packet.connectors??[]);
  source.structures=usableBridges
    .map(({id,kind,start,end,width})=>({id,kind,start,end,width,deckLift:.025}));
  const waterfalls=(packet.falls??[]).map(({target,curtain})=>{
    const lip=[],levels=[];
    for(let i=0;i<curtain.length;i+=3){
      lip.push([curtain[i],curtain[i+2]]);
      levels.push(curtain[i+1]);
    }
    return {target,lip:[...new Map(lip.map(p=>[p.join(','),p])).values()],
      upperZ:Math.max(...levels),lowerZ:Math.min(...levels)};
  });
  source.legacyReference={stage,mapRevision:map.meta.revision,packetRevision:packet.elevationRevision,
    geometry:{bridges,connectors,waterfalls}};
  let converted=buildCtePacket(source,{}, {draft:true});
  for(const bridge of source.structures){
    const diagnostic=converted.diagnostics.find(row=>row.id===bridge.id);
    if(!diagnostic?.message.includes('lacks dry full-width support'))continue;
    const {terrain:{heights},water}=source;
    source.terrain.heights=heights.slice();
    levelBridgeEntrances(source,bridge,index);
    source.water=fitWater(source,index,upperWater,primaryWaterLevel);
    const attempt=buildCtePacket(source,{}, {draft:true});
    if(attempt.diagnostics.some(row=>row.id===bridge.id||row.kind!=='structures')){
      source.terrain.heights=heights;
      source.water=water;
    }else converted=attempt;
  }
  const compatible=new Set(converted.cte.links.map(row=>row.id));
  source.structures=source.structures.filter(row=>compatible.has(row.id));
  source.legacyReference.geometry.unconvertedBridges=bridges.filter(row=>!compatible.has(row.id)).map(row=>row.id);
  const invalidGeometry=converted.diagnostics.find(row=>row.kind!=='structures');
  if(invalidGeometry)throw Error(invalidGeometry.message);
  return source;
}
