import {createMap} from '../editor/terrain-edit.mjs';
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

function fitCliffs(source,centers,upperWater) {
  const {width,height}=source.grid,{terrain}=source;
  const get=(x,y)=>x>=0&&y>=0&&x<width&&y<height?centers[y*width+x]:undefined;
  const edges=[],poolLimits=new Set();
  function edge(axis,x,y,a,b,ai,bi) {
    if(!a||!b)return;
    const pond=upperWater[ai]!==upperWater[bi];
    if(!pond&&(CONTINUOUS_KINDS.has(a.kind)||CONTINUOUS_KINDS.has(b.kind)||Math.abs(a.z-b.z)<1.05||
      a.kind===b.kind&&a.kind==='ground'&&a.level===b.level))return;
    const edge={axis,x,y};
    edges.push(edge);
    // The reservoir in stage 5 meets a multilevel escarpment. At this
    // resolution its legacy polygon boundary can intersect a split fan.
    if(pond)poolLimits.add(edge);
  }
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const here=get(x,y);
    if(x)edge('y',x,y,get(x-1,y),here,y*width+x-1,y*width+x);
    if(y)edge('x',x,y,get(x,y-1),here,(y-1)*width+x,y*width+x);
  }
  terrain.cliffEdges=edges;
  const geometry=cteWaterGeometry(source);
  const split=new Map();
  for(const row of geometry.groups.keys()) {
    const x=row%(width+1),y=Math.floor(row/(width+1)),fans=geometry.fans(x,y);
    if(fans.length!==2)continue;
    const heights=fans.map(cells=>mean(cells.map(cell=>centers[cell].z)));
    if(Math.abs(heights[0]-heights[1])<.9)continue;
    const low=heights[0]<heights[1]?0:1;
    const high=1-low;
    const original=terrain.heights[row];
    const keep=Math.abs(original-heights[low])<Math.abs(original-heights[high])?low:high;
    const replace=1-keep;
    const cell=fans[replace][0], z=round(heights[replace]);
    const byCell=new Map(fans.flatMap((fan,i)=>fan.map(c=>[c,i===keep?original:z])));
    split.set(row,{row:{x,y,cellX:cell%width,cellY:Math.floor(cell/width),z},byCell});
  }
  // A split that flips sides along one stair-stepped edge is not a manifold wall.
  for(const {cells:[a,b],ends:[first,second]} of geometry.edges.values()) {
    const [i,j]=[first,second].map(([x,y])=>geometry.vertex(x,y));
    const drop=k=>(split.get(k)?.byCell.get(a)??terrain.heights[k])-
      (split.get(k)?.byCell.get(b)??terrain.heights[k]);
    if(drop(i)*drop(j)<0){split.delete(i);split.delete(j);}
  }
  terrain.cliffEdges=edges.filter(edge=>{
    const {axis,x,y}=edge;
    return poolLimits.has(edge)||[[x,y],[x+Number(axis==='x'),y+Number(axis==='y')]]
      .some(p=>split.has(geometry.vertex(...p)));
  });
  terrain.splitVertices=[...split.values()].map(item=>item.row);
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
  fitCliffs(source,centers,upperWater);
  source.water=fitWater(source,index,upperWater,primaryWaterLevel);
  const bridges=linkReferences(map,packet,collision,packet.bridges??[]);
  const connectors=linkReferences(map,packet,collision,packet.connectors??[]);
  source.structures=bridges.filter(({kind})=>kind==='bridge')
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
  const converted=buildCtePacket(source,{}, {draft:true});
  const compatible=new Set(converted.cte.links.map(row=>row.id));
  source.structures=source.structures.filter(row=>compatible.has(row.id));
  source.legacyReference.geometry.unconvertedBridges=bridges.filter(row=>!compatible.has(row.id)).map(row=>row.id);
  const invalidGeometry=converted.diagnostics.find(row=>row.kind!=='structures');
  if(invalidGeometry)throw Error(invalidGeometry.message);
  return source;
}
