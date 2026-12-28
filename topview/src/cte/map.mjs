import {BRIDGES,FENCES,fitFence,fenceHull,spanMembers,bridgeRing} from './boundaries.mjs';
import {conformCut} from './adaptive-features.mjs';
import {upstreamField,curvedSheet,fallDomain} from './fall-flow.mjs';
import {restoreChart} from './adaptive-chart.mjs';
import {terrainBatch} from './adaptive-terrain.mjs';
import {adaptivePolicy} from './adaptive-mesh.mjs';
import {CAVE_BRIDGE_STYLES,caveBridgeTrim} from './cave-structures.mjs';
import {environmentZones} from './environment-zones.mjs';
import {CAVE_MATERIALS,validateVisualMaterials} from './environment-catalog.mjs';
import {ritualGrotto} from './ritual-grotto.mjs';
import {extendPineMount,mountWorld} from './mount.mjs';
import {buildWorldCollision} from '../world3d-collision.mjs';
import {BRIDGE_DECK_THICKNESS, containsFootprint, createCteMovement, createCtePlacementIndex, MAX_WALK_SLOPE, placementBounds, placementsConflict} from './movement.mjs';
import {cliffAttachmentFromHit, pineTrunkRange, resolveVegetationSupport, supportsPineTrunk, vegetationProfile} from './vegetation.mjs';
import {area, compileWater, edgeAt, faceAt, previewFlood, refAt, referenceIndex, seedIndex, segmentRange, waterHalfRefs, wetPolygon, WATER_DEPTH_LIMIT} from './water.mjs';
import {connectorOverlap, validateWaterfall, waterfallCandidates} from './waterfalls.mjs';
import {autoHydrology, resolveHydrology, trimAutoFall} from './hydrology.mjs';
import {cteActor} from './editor-actors.mjs';
import {cteGroundSurface} from './terrain-surface.mjs';
import {rockSurfaceProfile} from './rock-surface.mjs';
import {meshTerrainBody,meshHeightRegion,faceKey,meshCoordinate} from './terrain-sculpt.mjs';
import {sceneryHulls} from './solid-scenery.mjs';
import {hpxMaterials} from '../hpx-parameters.mjs';

export const CTE_SCHEMA = 1;
export const GROUND_MATERIALS = ['grass', 'path', 'dirt', 'rock'];
const EPS = 1e-7;
// Standing headroom kept between embedded rock and protected ground below it.
const EMBED_CLEARANCE = 2.2;
// A far silhouette needs form, not density.
const SCENIC_FACES = 6000;
const SCALE = 112.5;
const STAIR_RISE = .24;
const STAIR_RUN = .23;
const finite = Number.isFinite;
const pair = v => Array.isArray(v) && v.length === 2 && v.every(finite);
const key = (x, y) => x + ',' + y;
const fail = (at, why) => { throw new Error(`${at}: ${why}`); };
const check = (test, at, why) => { if (!test) fail(at, why); };
const signedArea = ([a,b,c]) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);

// Separating axes for the full XY projection, including vertical faces
// whose projection is just a line. Boundary contact is not scenery.
export function outsideCteBounds(face,[x0,y0,x1,y1]){
  if(face.every(p=>p[0]<x0-EPS)||face.every(p=>p[0]>x1+EPS)||
     face.every(p=>p[1]<y0-EPS)||face.every(p=>p[1]>y1+EPS))return true;
  const cx=(x0+x1)/2,cy=(y0+y1)/2;
  return face.some(([x,y],i)=>{
    const next=face[(i+1)%3],a=next[1]-y,b=x-next[0];
    const radius=(Math.abs(a)*(x1-x0)+Math.abs(b)*(y1-y0))/2+EPS*Math.hypot(a,b);
    const dots=face.map(p=>a*(p[0]-cx)+b*(p[1]-cy));
    return Math.min(...dots)>radius||Math.max(...dots)<-radius;
  });
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.keys(value).sort().map(k => [k,stable(value[k])]));
  return value;
}
export const serializeCteMap = source => JSON.stringify(stable(source), null, 2) + '\n';
export const loadCteMap = text => JSON.parse(text);

// Accept the existing single recipe unchanged; an ordered list is only
// emitted when the author creates a second independently bounded region.
export function cteVolumeRegions(source) {
  const value=source.terrain.volumeSculpt;
  return value==null?[]:Array.isArray(value)?value:[value];
}
export function setCteVolumeRegion(source,recipe) {
  const old=cteVolumeRegions(source),i=old.findIndex(r=>r.id===recipe.id);
  const next=i<0?[...old,recipe]:old.map((r,j)=>i===j?recipe:r);
  return {...source,terrain:{...source.terrain,volumeSculpt:next.length===1?next[0]:next}};
}
export function createCteVolumeRegion(source,center,radius) {
  const {width,height,cellMeters:m,origin:[ox,oy]}=source.grid;
  check(m<=1,'CTE-X3','3D sculpt currently requires a grid of 1m or less');
  check(pair(center)&&finite(radius)&&radius>0,'CTE-X3','invalid region selection');
  const x=Math.floor((center[0]-ox)/m),y=Math.floor((center[1]-oy)/m);
  const n=Math.ceil(radius/m)+2;
  const cells=[x-n,y-n,x+n+1,y+n+1];
  check(cells[0]>=1&&cells[1]>=1&&cells[2]<width&&cells[3]<height,'CTE-X3','region needs an untouched outer ring');
  const ids=new Set([source.terrain.surfaceId,...cteVolumeRegions(source).map(r=>r.id),
    ...[source.terrainBodies,source.entities,source.locations,source.water,source.structures].flatMap(a=>(a??[]).map(r=>r.id))]);
  let i=1;while(ids.has('local-volume-'+i))i++;
  const recipe={version:1,id:'local-volume-'+i,cells,step:.35,layers:[14,16],bodyIds:[],ops:[]};
  recipe.formation={seed:source.terrain.surfaceSeed??1701,yawDeg:0};
  const stone=source.terrain.visualMaterials?.[y*width+x];
  if(CAVE_MATERIALS[stone]?.physical==='rock')recipe.visualMaterial=stone;
  const materials=source.terrain.materials.slice();
  for(let yy=cells[1];yy<cells[3];yy++)for(let xx=cells[0];xx<cells[2];xx++){
    const at=yy*width+xx;
    check(!source.terrain.voidMask[at]&&materials[at]!=='path','CTE-X3','region intersects void or protected path');
    check(!source.terrain.visualMaterials?.[at]||materials[at]==='rock','CTE-X3','remove non-rock visual material before creating volume');
    materials[at]='rock';
  }
  const next=setCteVolumeRegion({...source,terrain:{...source.terrain,materials}},recipe);
  return {recipe,next};
}

const isBounds=rect=>Array.isArray(rect)&&rect.length===4&&rect.every(finite)&&rect[0]<rect[2]&&rect[1]<rect[3];

export function cteBounds({grid,playBounds,environment}) {
  const {width,height,cellMeters,origin:[x,y]}=grid;
  const terrainBounds=[x,y,x+width*cellMeters,y+height*cellMeters];
  const cameraExplicit=environment?.cameraBounds!=null;
  return {terrainBounds,playBounds:playBounds??terrainBounds,
    cameraBounds:environment?.cameraBounds??playBounds??terrainBounds,cameraExplicit};
}

export function validateCteBounds(source) {
  const result=cteBounds(source),{terrainBounds,playBounds,cameraBounds}=result;
  check(isBounds(playBounds)&&playBounds[0]>=terrainBounds[0]-EPS&&playBounds[1]>=terrainBounds[1]-EPS
    &&playBounds[2]<=terrainBounds[2]+EPS&&playBounds[3]<=terrainBounds[3]+EPS,
    'playBounds','expected a rectangle inside the terrain grid');
  check(isBounds(cameraBounds),'environment.cameraBounds','expected a world XY rectangle');
  return result;
}

/** Connected height fans at an authored vertex, shared by the editor and compiler. */
export function cteTerrainTopology(source,{ignoreOverrides=false}={}) {
  const {grid, terrain} = source;
  const {width:w,height:h,cellMeters:step,origin} = grid ?? {};
  check(Number.isInteger(w) && Number.isInteger(h) && w>0 && h>0 && w*h<=65536
    && finite(step) && step>=.4 && step<=8 && pair(origin) && origin.every(v=>Math.abs(v)<=1e6),
    'grid', 'invalid dimensions, origin or cell size');
  check(typeof terrain?.surfaceId === 'string' && terrain.surfaceId, 'terrain.surfaceId', 'required');
  const {heights,materials,voidMask,cliffEdges,splitVertices} = terrain;
  const validHeight=z=>finite(z)&&Math.abs(z)<=1e5;
  check(Array.isArray(heights) && heights.length===(w+1)*(h+1) && heights.every(validHeight),
    'terrain.heights', 'expected finite row-major vertex heights');
  check(Array.isArray(materials) && materials.length===w*h && materials.every(m=>GROUND_MATERIALS.includes(m)),
    'terrain.materials', 'expected one registered material per cell');
  check(Array.isArray(voidMask) && voidMask.length===w*h && voidMask.every(v=>typeof v==='boolean'),
    'terrain.voidMask', 'expected one boolean per cell');
  check(Array.isArray(cliffEdges) && Array.isArray(splitVertices), 'terrain', 'cliffEdges and splitVertices must be arrays');
  const cell = (x,y) => x>=0&&y>=0&&x<w&&y<h&&!voidMask[y*w+x] ? y*w+x : -1;
  const vertex = (x,y) => y*(w+1)+x;
  const xy = (x,y) => [origin[0]+x*step,origin[1]+y*step];
  const edges = new Map(), incident = new Map();
  for (const edge of cliffEdges) {
    const {x,y,axis} = edge ?? {};
    const at = `cliffEdges ${axis}(${x},${y})`;
    check(Number.isInteger(x)&&Number.isInteger(y)&&(axis==='x'||axis==='y'),at,'invalid grid edge');
    const horizontal = axis==='x';
    const cells = horizontal?[cell(x,y-1),cell(x,y)]:[cell(x-1,y),cell(x,y)];
    check(cells.every(c=>c>=0),at,'an explicit cliff needs two active cells');
    const end = [x+Number(horizontal),y+Number(!horizontal)];
    const id = `cliff:${axis}:${x}:${y}`;
    check(!edges.has(id),at,'duplicate edge');
    if(edge.guide)check(Array.isArray(edge.guide)&&edge.guide.length===2&&edge.guide.every(pair),at,'invalid cliff guide');
    const row = {id,cells,ends:[[x,y],end],horizontal,...(edge.guide?{guide:edge.guide}:{})};
    edges.set(id,row);
    for (const point of row.ends) {
      const i = vertex(...point);
      if (!incident.has(i)) incident.set(i,[]);
      incident.get(i).push(row);
    }
  }
  const overrides = new Map();
  for (const split of ignoreOverrides?[]:splitVertices) {
    const {x,y,cellX,cellY,z} = split ?? {};
    const at = `splitVertices (${x},${y}) / (${cellX},${cellY})`;
    check([x,y,cellX,cellY].every(Number.isInteger) && validHeight(z)
      && x>=0 && x<=w && y>=0 && y<=h,at,'invalid vertex or height');
    const c = cell(cellX,cellY);
    const i = vertex(x,y);
    check(c>=0 && Math.abs(x-cellX-.5)===.5 && Math.abs(y-cellY-.5)===.5,
      at,'override must name an active incident cell');
    const address = key(i,c);
    check(!overrides.has(address),at,'duplicate override');
    overrides.set(address,{z,at});
  }
  const ringAt=(x,y)=>[cell(x-1,y-1),cell(x,y-1),cell(x,y),cell(x-1,y)];
  const groups = new Map(),fansByVertex=new Map();
  for (const [i,seams] of incident) {
    const x=i%(w+1), y=Math.floor(i/(w+1));
    const ring=ringAt(x,y);
    const components=new Map(ring.filter(c=>c>=0).map(c=>[c,c]));
    for (let j=0;j<4;j++) {
      const a=ring[j], b=ring[(j+1)%4];
      if (a<0||b<0||seams.some(e=>e.cells.includes(a)&&e.cells.includes(b))) continue;
      const from=components.get(b), to=Math.min(components.get(a),from);
      const other=Math.max(components.get(a),from);
      for (const [c,label] of components) if (label===other) components.set(c,to);
    }
    const fans=new Map();
    for(const [c,g] of components){
      if(!fans.has(g))fans.set(g,[]);
      fans.get(g).push(c);
    }
    fansByVertex.set(i,[...fans.values()]);
    const values=new Map();
    for (const [c,group] of components) {
      const address=key(i,c), override=overrides.get(address);
      if (!override) continue;
      check(!values.has(group),override.at,'one height override per connected fan');
      values.set(group,override.z);
      overrides.delete(address);
    }
    const heightsByCell=new Map([...components].map(([c,g])=>[c,values.get(g)??heights[i]]));
    const junction=[...new Set(heightsByCell.values())].sort((a,b)=>a-b);
    for(let j=1;j<junction.length;j++){
      const z=(junction[j-1]+junction[j])/2;
      const wallCount=seams.filter(({cells:[a,b]})=>(heightsByCell.get(a)>z)!==(heightsByCell.get(b)>z)).length;
      check(wallCount<=2,`cliff vertex (${x},${y})`,'more than two wall faces share a vertical segment');
    }
    groups.set(i,heightsByCell);
  }
  for (const override of overrides.values()) fail(override.at,'vertex does not touch a cliff');
  const corner = (x,y,c) => [...xy(x,y),groups.get(vertex(x,y))?.get(c)??heights[vertex(x,y)]];
  const fans=(x,y)=>fansByVertex.get(vertex(x,y))??[ringAt(x,y).filter(c=>c>=0)];
  return {grid,xy,cell,vertex,groups,corner,edges,fans};
}

export function cteWaterGeometry(source) {
  const topology=cteTerrainTopology(source),{cell,corner,groups,vertex}=topology;
  const {width:w,height:h}=topology.grid;
  const cells=[],shared=new Array((w+1)*(h+1));
  const point=(x,y,c)=>{
    const i=vertex(x,y);
    return groups.has(i)?corner(x,y,c):shared[i]??=corner(x,y,c);
  };
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const c=cell(x,y);
    if(c<0){cells.push(null);continue;}
    const a=point(x,y,c),b=point(x+1,y,c),c1=point(x+1,y+1,c),d=point(x,y+1,c);
    cells.push([[a,b,c1],[a,c1,d]]);
  }
  return {...topology,cells};
}

// The editor owns one snapshot per stage. Compare input values because brushes
// and history can modify source arrays in place. Strict/CLI builds are uncached.
function cachedDraft(cache,stage,inputs,calculate) {
  if(!cache)return calculate();
  const stats=(cache.stats??={})[stage]??={runs:0,hits:0,ms:0};
  const previous=cache[stage];
  if(previous&&inputs.every((value,i)=>value===previous.inputs[i])){
    stats.hits++;
    return previous.value;
  }
  const start=performance.now();
  const value=calculate();
  stats.runs++;
  stats.ms+=performance.now()-start;
  cache[stage]={inputs,value};
  return value;
}

function draftGeometry(source,cache) {
  if(!cache)return cteWaterGeometry(source);
  const terrain=source.terrain;
  if(!terrain)return cteWaterGeometry(source);
  const {heights,materials,voidMask,cliffEdges,splitVertices,surfaceId}=terrain;
  const grid=source.grid;
  check(Array.isArray(materials)&&materials.length===grid?.width*grid?.height&&
    materials.every(material=>GROUND_MATERIALS.includes(material)),
    'terrain.materials','expected one registered material per cell');
  const input=JSON.stringify([grid,surfaceId,heights,voidMask,cliffEdges,splitVertices]);
  return cachedDraft(cache,'geometry',[input],()=>cteWaterGeometry(source));
}

function draftHydrology(source,geometry,cache) {
  if(!cache||!source.water?.length)return resolveHydrology(source,geometry);
  // Placement/Note coordinates do not affect routing. Their IDs only
  // participate if they could collide with a derived water ID.
  const reserved=[source.entities,source.structures,source.locations]
    .flatMap(rows=>(rows??[]).map(row=>row?.id))
    .filter(id=>typeof id==='string'&&(id.startsWith('flow-')||id.startsWith('basin-'))).sort();
  const input=JSON.stringify([source.hydrology,source.water,reserved]);
  return cachedDraft(cache,'hydrology',[geometry,input],()=>resolveHydrology(source,geometry));
}

export function previewCteFlood(source,seed,level,options) {
  const geometry=cteWaterGeometry(source);
  if(!autoHydrology(source))return previewFlood(geometry,source.water,seed,level,options);
  if(!finite(level)||Math.abs(level)>1e5)throw Error('유효한 절대 수위를 입력하세요.');
  const start=seedIndex(geometry,seed,index=>wetPolygon(faceAt(geometry,index),level));
  if(start<0)throw Error('시작점이 수위 아래의 지면에 닿지 않습니다. 물에 잠길 지면을 클릭하세요.');
  const ref=refAt(geometry,start),existing=source.water.find(row=>row?.id&&row.id===options?.excludeId);
  let id=existing?.id??'preview-water';
  if(!existing)while(source.water.some(row=>row?.id===id))id+='-new';
  const position={...seed,triangle:ref};
  const row={...existing,id,level,seed:position,flow:existing?.flow??[0,0],
    cells:existing?.cells??[ref.slice(0,2)],halves:existing?.halves??[ref]};
  const water=existing?source.water.map(w=>w===existing?row:w):[...source.water,row];
  const resolved=resolveHydrology({...source,water},geometry);
  const effective=resolved.water.find(w=>w?.id===id);
  const halves=effective?.halves??[],cells=effective?.cells??[],polygons=[],openEdges=[],contacts=[];
  for(const r of halves){
    const index=referenceIndex(geometry,r),face=faceAt(geometry,index);
    polygons.push(wetPolygon(face,level));
    for(let i=0;i<3;i++){
      if(edgeAt(geometry,index,i).index>=0)continue;
      const [a,b]=[face[i],face[(i+1)%3]],span=segmentRange(a,b,level);
      if(span)openEdges.push(span.map(t=>mix(a,b,t).slice(0,2)));
    }
  }
  const touching=new Map();
  for(const outlet of resolved.outlets)for(const target of outlet.receivers){
    if(outlet.from===id||target===id){
      const other=resolved.water.find(w=>w?.id===(target===id?outlet.from:target));
      if(other)touching.set(other.id,{id:other.id,kind:'spill',level:other.level,differentLevel:true});
    }
  }
  contacts.push(...touching.values());
  return {seed:position,level,halves,cells,polygons,openEdges,contacts,
    area:polygons.reduce((sum,p)=>sum+area(p),0),
    hydrology:{outlets:resolved.outlets,generated:resolved.generated,diagnostics:resolved.diagnostics}};
}

/** Shared by the editor and headless authoring. Compilation alone never
 * persists membership, creates a source row, or edits the heights. */
export function resolveCteHydrology(source,{cache}={}) {
  const geometry=autoHydrology(source)&&source.water?.length?draftGeometry(source,cache):undefined;
  return draftHydrology(source,geometry,cache);
}

export function applyCteHydrology(source,{cache}={}) {
  if(!autoHydrology(source)||!source.water?.length)return source;
  const {water,generated}=resolveCteHydrology(source,{cache});
  const resolved=new Map(water.map(row=>[row?.id,row]));
  const next=source.water.map(row=>{
    const effective=resolved.get(row?.id);
    if(!effective||JSON.stringify([row.seed,row.cells,row.halves])===
      JSON.stringify([effective.seed,effective.cells,effective.halves]))return row;
    return effective;
  });
  return generated.length||next.some((row,i)=>row!==source.water[i])?{...source,water:[...next,...generated]}:source;
}

export function cteRevisionPayload(packet) {
  const {collision,cte,placements,bounds,falls,hydrology,surfaceFields,surfaceEffects}=packet;
  // The transformed solid vertices already carry the trunk extension.
  const geometry={cte,bounds,collision,placements:placements.map(({trunkExtension,...row})=>row),falls};
  if(!hydrology)return geometry;
  // JS engines can round atan/pow in these shader coefficients differently.
  // Canonicalize their hash precision while preserving physical vertices.
  return {...geometry,
    hydrology:{mode:hydrology.mode,autoBasins:hydrology.autoBasins,outlets:hydrology.outlets,reaches:hydrology.reaches,
      ...(hydrology.flowVersion===2?{flowVersion:2}:{}),
      ...(hydrology.limitFlowHead===true?{limitFlowHead:true}:{}),...(hydrology.containFlow===true?{containFlow:true}:{})},
    waterFields:surfaceFields.water,
    ...(surfaceEffects.waterRibbon?{waterRibbon:surfaceEffects.waterRibbon}:{}),
    waterCurrent:surfaceEffects.waterCurrent.map(n=>Math.round(n*1e6)/1e6)};
}

function legacyWetPolygon(triangle, level) {
  const result=[];
  for (let j=0;j<3;j++) {
    const a=triangle[j],b=triangle[(j+1)%3],da=level-a[2],db=level-b[2];
    if(da>EPS) result.push([a[0],a[1],level,da]);
    if ((da>EPS)!==(db>EPS)) result.push([...mix(a,b,da/(da-db)).slice(0,2),level,0]);
  }
  return result;
}

function builder(grotto,bodyStyles=new Map(),cliffStyles=new Map()) {
  const collision=new Map(), surfaces={}, surfaceFields={}, surfaceEffects={};
  let group,waterShore,waterReach,batch,current,pool;
  function setWaterShore(hydrology) {
    waterShore=hydrology.shore;
    waterReach=new Map(hydrology.reaches.map(({id},i)=>[id,i+1]));
    surfaceEffects.waterBanks=waterShore?.banks??[];
    surfaceEffects.waterShore=[];
    surfaceEffects.waterReach=[];
  }
  function triangle(kind,id,surfaceId,landable,points,material,water,triangleId,substrate=0,waterHalf=-1) {
    const falling=grotto&&kind==='water'&&id===grotto.fallId;
    if(grotto&&(falling||kind==='ground'||kind==='cliff'&&id!=='ritual-grotto')){
      const {outside,inside}=grotto.cut(points);
      if(inside.length){
        for(const [i,cut] of outside.entries())emitTriangle(kind,id,surfaceId,landable,cut,material,water,
          triangleId&&triangleId.replace('/cell/',`/cut/${i}/cell/`),substrate,waterHalf);
        if(falling)for(const cut of inside)emitTriangle(kind,'waterfall-window',surfaceId,landable,cut,material,water,
          undefined,substrate,waterHalf);
        return;
      }
    }
    emitTriangle(kind,id,surfaceId,landable,points,material,water,triangleId,substrate,waterHalf);
  }
  function emitTriangle(kind,id,surfaceId,landable,points,material,water,triangleId,substrate,waterHalf) {
    const [a,b,c]=points;
    const abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2],acx=c[0]-a[0],acy=c[1]-a[1],acz=c[2]-a[2];
    const nx=aby*acz-abz*acy,ny=abz*acx-abx*acz,nz=abx*acy-aby*acx;
    if(nx*nx+ny*ny+nz*nz<=EPS*EPS)return;
    if(pool&&water){
      pool.push({id,points,water,substrate,waterHalf});
      return;
    }
    if(batch)return batch.add(kind,id,surfaceId,landable,points,material,triangleId,water?.apron);
    if(!group||group.kind!==kind||group.id!==id||group.surfaceId!==surfaceId||group.landable!==landable||group.material!==material){
      const groupKey=JSON.stringify([kind,id,surfaceId,landable,material]);
      if(!collision.has(groupKey))collision.set(groupKey,{kind,id,surfaceId,landable,material,points:[],triangleIds:[]});
      group=collision.get(groupKey);
    }
    group.triangleIds.push(triangleId??`${id}/${kind}/${Number(landable)}/${group.triangleIds.length}`);
    group.points.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
    if (!material||kind==='prop'||kind==='terrainBody'&&surfaceId.includes('/solid/')) return;
    // Closed body rock bypasses the heightmap's XY paint/fan lattice.
    const renderKey=kind==='terrainBody'?'bodyRock':material;
    const rendered=surfaces[renderKey]??=[],fields=surfaceFields[renderKey]??=[];
    // XYZ -> Three XZY reverses winding.
    if(renderKey==='rock'&&surfaceEffects.rockCreases){
      const crease=points.crease??[0,0,0];
      surfaceEffects.rockCreases.push(crease[0],crease[2],crease[1]);
    }
    if(!water){
      if(renderKey==='bodyRock'&&bodyStyles.size){
        const code=bodyStyles.get(id)??0;
        (surfaceEffects.bodyVisual??=[]).push(code,code,code);
      }
      if(renderKey==='cliff'&&cliffStyles.size){
        const code=cliffStyles.get(id)??0;
        (surfaceEffects.cliffVisual??=[]).push(code,code,code);
      }
      rendered.push(a[0],a[2],a[1],c[0],c[2],c[1],b[0],b[2],b[1]);
      fields.push(substrate,0,0,a[3]??0,substrate,0,0,c[3]??0,substrate,0,0,b[3]??0);
      return;
    }
    for (const vertex of [a,c,b]) {
      const [x,y,z,depth=0]=vertex;
      rendered.push(x,z,y);
      const sample=water&&current?.(waterHalf,vertex);
      const flow=sample?.flow??water?.flow;
      fields.push(substrate,flow?.[0]??0,flow?.[1]??0,depth);
      if(water){
        (surfaceEffects.water??=[]).push(Math.min(1,depth));
        if(surfaceEffects.waterCurrent)surfaceEffects.waterCurrent.push(sample?.speed??water.speed??0,sample?.roughness??water.roughness??0);
        if(waterReach){
          surfaceEffects.waterShore.push(waterShore?.at(waterHalf,vertex)??1);
          surfaceEffects.waterReach.push(waterReach.get(sample?.reach??id)??0);
          if(current)(surfaceEffects.waterRibbon??=[]).push(...(sample?.ribbon??[0,-10,0]));
        }
      }
    }
  }
  // Scenic rock is drawn only. It never enters collision, support, picking or AI.
  function scenery(id,[a,b,c]) {
    const rendered=surfaces.bodyRock??=[],fields=surfaceFields.bodyRock??=[];
    for(const [x,y,z] of [a,c,b]){
      if(bodyStyles.size)(surfaceEffects.bodyVisual??=[]).push(bodyStyles.get(id)??0);
      rendered.push(x,z,y);fields.push(0,0,0,0);
    }
  }
  function quad(kind,id,surfaceId,landable,[a,b,c,d],material) {
    triangle(kind,id,surfaceId,landable,[a,b,c],material);
    triangle(kind,id,surfaceId,landable,[a,c,d],material);
  }
  function flush(){
    const terrain=batch;
    batch=null;
    terrain.finish(({kind,id,surfaceId,landable,points,material,triangleId,apron})=>{
      const before=surfaces.bodyRock?.length??0;
      emitTriangle(kind,id,surfaceId,landable,points,material,null,triangleId,0,-1);
      if(apron&&surfaces.bodyRock.length>before)(surfaceEffects.bodyGround??=[]).push(before/9);
    });
  }
  function joinSheets(sheets){
    const patches=pool;
    pool=null;
    const rows=conformCut([...patches,...[...sheets.values()].flatMap(s=>s.pieces)]);
    for(const s of sheets.values())s.pieces=[];
    for(const row of rows){
      if(row.part)sheets.get(row.part.stream).pieces.push(row);
      else emitTriangle('water',row.id,row.id,false,row.points,'water',row.water,undefined,row.substrate,row.waterHalf);
    }
  }
  return {joinSheets,get pool(){return pool;},setCurrent(field){current=field;pool=[];},emitTriangle,collect:rows=>batch=rows,flush,triangle,quad,scenery,setWaterShore,surfaces,surfaceFields,surfaceEffects,collision};
}

function cliffCorners(geometry,{ends,cells}) {
  return cells.flatMap(cell=>ends.map(point=>geometry.corner(...point,cell)));
}

export function cliffAttachmentAt(source,hit) {
  if(!hit?.id?.startsWith('cliff:'))return;
  if(source.cte)return cliffAttachmentFromHit(source.cte.cliffs.find(edge=>edge.id===hit.id),hit);
  const geometry=cteTerrainTopology(source),edge=geometry.edges.get(hit.id);
  if(!edge)return;
  const [a,b,c,d]=cliffCorners(geometry,edge);
  return cliffAttachmentFromHit({id:edge.id,ends:[a.slice(0,2),b.slice(0,2)],
    heights:[[a[2],b[2]],[c[2],d[2]]]},hit);
}

export function addCliffs(geometry, mesh) {
  const {edges,groups,vertex}=geometry;
  return [...edges.values()].map(edge=>{
    const {id,ends,horizontal}=edge;
    const [a,b,c,d]=cliffCorners(geometry,edge);
    const p=a[2]-c[2], q=b[2]-d[2];
    // Split the vertical boundary at all incident heights. Adjacent walls
    // therefore share their boundary segments at bends and junctions.
    const columns=ends.map((point,i)=>{
      const low=Math.min([a,b][i][2],[c,d][i][2]), high=Math.max([a,b][i][2],[c,d][i][2]);
      const heights=[...new Set(groups.get(vertex(...point)).values())].filter(z=>z>=low&&z<=high).sort((u,v)=>u-v);
      return heights.map(z=>[a,b][i].slice(0,2).concat(z));
    });
    const [left,right]=columns;
    function span(from,to,drop) {
      const forward=horizontal ? drop<0 : drop>0;
      const face=points=>mesh.triangle('cliff',id,id,false,forward?points:points.toReversed(),'cliff');
      let i=0,j=0;
      while(i+1<from.length||j+1<to.length) {
        if(j+1===to.length||i+1<from.length&&from[i+1][2]<=to[j+1][2]) {
          face([from[i],to[j],from[++i]]);
        } else face([from[i],to[j],to[++j]]);
      }
    }
    if(p*q<0) {
      // Both linear edges meet where the drop is zero. Build two walls
      // with opposite orientations around the same XYZ point.
      const crossing=[mix(a,b,p/(p-q))];
      span(left,crossing,p);
      span(crossing,right,q);
    } else span(left,right,p+q);
    return {id,...(geometry.moved?{sourceEnds:ends.map(p=>geometry.xy(...p))}:{}),ends:[a.slice(0,2),b.slice(0,2)],heights:[[a[2],b[2]],[c[2],d[2]]]};
  });
}

function addLegacyWater(water,geometry,mesh,claim,attempt,requireWater) {
  const {grid,cells}=geometry;
  const owner=new Map(), regions=new Map();
  for(const row of water)attempt(row,'water',()=>{
    const id=claim(row,'water');
    check(finite(row.level)&&pair(row.flow)&&Array.isArray(row.cells)&&row.cells.length,id,'invalid water level, flow or cells');
    const members=new Set(),wetFaces=new Map();
    for(const point of row.cells)attempt(row,'water',()=>{
      check(pair(point)&&point.every(Number.isInteger),id,'invalid water cell');
      const c=geometry.cell(...point);
      check(c>=0&&!owner.has(c),id,`water cell ${point} is void, outside the grid, or already assigned`);
      owner.set(c,row);
      members.add(c);
      let wet=false;
      for(const [half,ground] of cells[c].entries()) {
        const polygon=legacyWetPolygon(ground,row.level);
        for(let i=1;i+1<polygon.length;i++) {
          const face=[polygon[0],polygon[i],polygon[i+1]];
          if(Math.abs(signedArea(face))<=EPS)continue;
          wet=true;
          wetFaces.set(c*2+half,polygon);
          mesh.triangle('water',id,id,false,face,'water',row);
        }
      }
      requireWater(wet,id,`water cell ${point} is dry at ${row.level} m`);
    });
    regions.set(id,{...row,members,triangleMembers:new Set(wetFaces.keys()),wetFaces});
  });
  const {width:w}=grid;
  for (const [c,row] of owner) {
    const x=c%w,y=Math.floor(c/w);
    for(const [dx,dy,a,b] of [[-1,0,[x,y],[x,y+1]],[1,0,[x+1,y],[x+1,y+1]],
      [0,-1,[x,y],[x+1,y]],[0,1,[x,y+1],[x+1,y+1]]]) {
      const nx=x+dx,ny=y+dy,adjacent=geometry.cell(nx,ny);
      if(nx<0||ny<0||nx>=w||ny>=grid.height||owner.has(adjacent))continue;
      const closedByCliff=geometry.edges.has(`cliff:${dx?'y':'x'}:${a[0]}:${a[1]}`);
      requireWater(closedByCliff||[a,b].every(p=>geometry.corner(...p,c)[2]>=row.level-EPS),
        row.id,`wet edge leaks into unassigned cell ${nx},${ny}`);
    }
    for(const [dx,dy] of [[1,0],[0,1]]) {
      const next=owner.get(geometry.cell(x+dx,y+dy));
      if(!next || next.level===row.level) continue;
      const axis=dx?'y':'x';
      requireWater(geometry.edges.has(`cliff:${axis}:${x+dx}:${y+dy}`),row.id,
        `different water levels require a cliff at cell ${x},${y}`);
    }
  }
  return regions;
}

function addDepthWater(water,geometry,mesh,materials,claim,attempt,issue,auto=false) {
  const render=(row,polygon,cell,half)=>{
    const {id}=row,substrate=GROUND_MATERIALS.indexOf(materials[cell]);
    for(let i=1;i+1<polygon.length;i++)
      mesh.triangle('water',id,id,false,[polygon[0],polygon[i],polygon[i+1]],'water',row,undefined,substrate,half);
  };
  return compileWater(geometry,water,{claim,attempt,issue,render,auto});
}

function addFlowSurfaces(hydrology,mesh,materials,deepWater) {
  for(const patch of hydrology.patches){
    const {id,index,polygon}=patch,substrate=GROUND_MATERIALS.indexOf(materials[index>>1]);
    // A perimeter split can lie on the first or last fan edge. Use an
    // interior anchor so all breakpoints survive in the shared surface.
    const anchor=patch.subdivided?polygon[0].map((_,j)=>
      polygon.reduce((sum,p)=>sum+p[j],0)/polygon.length):polygon[0];
    for(let i=patch.subdivided?0:1;i<(patch.subdivided?polygon.length:polygon.length-1);i++){
      const points=[anchor,polygon[i],polygon[(i+1)%polygon.length]];
      mesh.triangle('water',id,id,false,points,'water',patch,undefined,substrate,index);
      const deepest=points.map(([x,y,z,d])=>[x,y,WATER_DEPTH_LIMIT-d]);
      const deep=wetPolygon(deepest,0);
      if(deep.length)deepWater.push({id,points:deep.map(([x,y])=>[x,y,0])});
    }
  }
}

const groundFace = face => face.kind==='ground';
const waterFace = face => face.kind==='water';
const readFaces = mesh => ({version:1,surfaces:[...mesh.collision.values()],...(mesh.emptyTerrain&&!mesh.collision.size?{emptyTerrain:true}:{})});
// The authoring index mostly samples heights and point rays. Rounded sweep
// edges are constructed on demand if a tool performs a sphere probe.
const collisionFor = (mesh,bounds,grid) => buildWorldCollision({collision:readFaces(mesh),bounds,cte:{grid}},0,{immutable:true});

const stairTreadCount = drop => Math.ceil(drop/STAIR_RISE)+1;
export function minimumCteConnectorRun(kind,drop) {
  return kind==='stairs'?stairTreadCount(drop)*STAIR_RUN:drop/Math.tan(MAX_WALK_SLOPE);
}

function fillRamp(mesh,collision,id,rim) {
  const xs=rim.map(([x])=>x),ys=rim.map(([,y])=>y);
  let base=Math.min(...rim.map(([, ,z])=>z));
  for(const face of collision.faces(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)))
    if(groundFace(face))base=Math.min(base,face.min.z);
  // Sink the base into the terrain. The ground clips the walls where it
  // rises against them, while a side facing a gap stays closed.
  const bottom=rim.map(([x,y])=>[x,y,base-.025]);
  mesh.quad('ramp',id,id,false,bottom.toReversed(),'cliff');
  for(let i=0;i<rim.length;i++){
    const next=(i+1)%rim.length;
    mesh.quad('ramp',id,id,false,[rim[next],rim[i],bottom[i],bottom[next]],'cliff');
  }
}

function addStructures(rows,mesh,collision,water,cellMeters,claim,attempt,candidates) {
  const links=[],falls=[];
  const atGround=(x,y)=>collision.support(x,y,Infinity,groundFace);
  const [left,top,right,bottom]=collision.bounds;
  const onMap=p=>pair(p)&&p[0]>=left-EPS&&p[0]<=right+EPS&&p[1]>=top-EPS&&p[1]<=bottom+EPS;
  for (const row of rows)attempt(row,'structures',()=>{
    const id=claim(row,'structures');
    check(onMap(row.start)&&onMap(row.end),id,'connector endpoints must be inside the terrain bounds');
    if(row.kind==='waterfall') {
      if(candidates){
        const fall=validateWaterfall(row,candidates,{links,falls});
        for(const {start,end,lowerZ,upperZ} of fall.segments)
          mesh.quad('water',id,id,false,[[...start,lowerZ],[...end,lowerZ],[...end,upperZ],[...start,upperZ]]);
        falls.push(fall);
        return;
      }
      const upper=water.get(row.from),lower=water.get(row.to);
      check(upper&&lower&&upper.level>lower.level,id,'invalid waterfall or water region');
      const [a,b]=[row.start,row.end],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      check(len>EPS,id,'empty waterfall lip');
      const normal=[-(b[1]-a[1])/len,(b[0]-a[0])/len];
      for(let i=0,n=Math.ceil(len/.1);i<=n;i++) {
        const p=mix(a,b,i/n);
        const samples=[-1,1].map(f=>collision.support(p[0]+f*.025*normal[0],p[1]+f*.025*normal[1],Infinity,waterFace));
        check(samples.some(s=>s?.id===upper.id)&&samples.some(s=>s?.id===lower.id),id,
          `lip does not meet both water regions at ${p.join(',')}`);
      }
      const points=[[...a,lower.level],[...b,lower.level],[...b,upper.level],[...a,upper.level]];
      const curtain=[points[0],points[1],points[2],points[0],points[2],points[3]].flatMap(([x,y,z])=>[x,z,y]);
      mesh.quad('water',id,id,false,points);
      falls.push({id,curtain});
      return;
    }
    check(['bridge','ramp','stairs'].includes(row.kind)&&finite(row.width)&&row.width>=.8,
      id,'invalid connector kind, endpoints or width');
    const deckLift=row.deckLift??0;
    check(finite(deckLift)&&deckLift>=0&&deckLift<=.05&&(row.kind==='bridge'||deckLift===0),
      id,'only a bridge may raise its deck by up to 0.05 m at its footings');
    const [a,b]=[row.start,row.end],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    check(len>=cellMeters/2,id,'connector is too short');
    const dir=[(b[0]-a[0])/len,(b[1]-a[1])/len], across=[-dir[1],dir[0]], half=row.width/2;
    const xy=(t,u=0)=>[a[0]+t*dir[0]+u*across[0],a[1]+t*dir[1]+u*across[1]];
    const footingZ=[atGround(...a)?.z,atGround(...b)?.z];
    const sampleCount=Math.ceil(row.width/.15);
    for (const [end,distance] of [0,len].entries()) {
      const outward=end?1:-1;
      for(let i=0;i<=sampleCount;i++) {
        const side=-half+row.width*i/sampleCount;
        const p=xy(distance,side),foot=atGround(...p);
        const outside=xy(distance+.025*outward,side),dry=atGround(...outside);
        const wet=collision.support(...outside,Infinity,waterFace);
        check(foot&&dry&&Math.abs(foot.z-footingZ[end])<.025&&Math.abs(dry.z-footingZ[end])<.05&&
          dry.normal.z>=Math.cos(MAX_WALK_SLOPE) && (!wet||wet.z<=dry.z+EPS),id,
          `endpoint ${end+1} lacks dry full-width support at ${p.join(',')}`);
      }
    }
    const endZ=footingZ.map(z=>z+deckLift);
    const [startZ,endHeight]=endZ, dz=endHeight-startZ;
    const drop=row.drop===undefined?Math.abs(dz):row.drop;
    if(row.drop!==undefined)
      check(row.kind!=='bridge'&&finite(drop)&&drop>0&&Math.abs(-dz-drop)<=EPS,
        id,'the upper footing and lower footing do not match the specified drop');
    const count=row.kind==='stairs'?stairTreadCount(drop):1;
    check(row.sideFill===undefined||row.kind==='stairs'&&typeof row.sideFill==='boolean',id,
      'only a stair can specify side fill');
    check(count===1?Math.abs(dz)/len<=Math.tan(MAX_WALK_SLOPE)+EPS:len/count>=STAIR_RUN,
      id,'connector grade or stair tread is unsafe');
    check(row.style===undefined||row.kind==='bridge'&&(Object.hasOwn(CAVE_BRIDGE_STYLES,row.style)||Object.hasOwn(BRIDGES,row.style)),
      id,'invalid bridge style');
    check(row.strength===undefined||row.style==='timber'&&finite(row.strength)&&row.strength>=0&&row.strength<=1,
      id,'timber strength must be in [0,1]');
    const style=CAVE_BRIDGE_STYLES[row.style];
    const kind=row.kind==='bridge'?'deck':row.kind;
    const material=row.style==='granite'?'caveDeckStone':style?(style.stone||style.rails==='stone'?'caveDeckStone':'caveDeckTimber'):row.kind==='bridge'?'cteDeck':kind;
    const treads=[];
    for(let i=0;i<count;i++) {
      const from=len*i/count,to=len*(i+1)/count;
      const z0=count===1?startZ:startZ+dz*i/(count-1), z1=count===1?endHeight:z0;
      const n=Math.ceil((to-from)/.15);
      for(let j=1;j<=n;j++) for(let k=0;k<=sampleCount;k++) {
        const f=(j-.5)/n,p=xy(from+(to-from)*f,-half+row.width*k/sampleCount);
        const floor=atGround(...p),wet=collision.support(...p,Infinity,waterFace);
        const z=z0+(z1-z0)*f;
        check((!floor||floor.z<z-EPS)&&(!wet||wet.z<z-EPS),id,
          `connector intersects terrain or water at ${p.join(',')}`);
        for(const link of links) check(!linkContains(link,...p),id,`connector overlaps ${link.id}`);
      }
      treads.push({from,to,z0,z1});
    }
    let previous=startZ;
    let stairBase=Math.min(startZ,endHeight);
    if(row.sideFill){
      for(const edge of [-half,half])for(const {from,to} of treads){
        for(const t of [from,to])stairBase=Math.min(stairBase,atGround(...xy(t,edge))?.z??stairBase);
      }
      stairBase-=.025;
    }
    for(const [i,{from,to,z0,z1}] of treads.entries()){
      const point=(t,u,z)=>[...xy(t,u),z];
      const tl=point(from,-half,z0),tr=point(from,half,z0),bl=point(to,-half,z1),br=point(to,half,z1);
      mesh.quad(kind,id,id,true,[tl,bl,br,tr],material);
      if(i)mesh.quad('riser',id,id,false,[tl,tr,point(from,half,previous),point(from,-half,previous)],'riser');
      if(row.kind==='bridge') {
        const down=([x,y,z])=>[x,y,z-BRIDGE_DECK_THICKNESS];
        mesh.quad('deck',id,id,false,[down(tr),down(br),down(bl),down(tl)],material);
        for(const [u,v] of [[tl,bl],[bl,br],[br,tr],[tr,tl]]) mesh.quad('deck',id,id,false,[v,u,down(u),down(v)],material);
      }else if(row.kind==='ramp')fillRamp(mesh,collision,id,[tl,bl,br,tr]);
      else if(row.sideFill){
        const base=([x,y])=>[x,y,stairBase];
        for(const [a,b] of [[bl,tl],[tr,br]])mesh.quad('riser',id,id,false,[a,b,base(b),base(a)],'cliff');
      }
      previous=z1;
    }
    if(style)caveBridgeTrim(style,len,row.width,(t,u,h)=>[...xy(t,u),startZ+dz*t/len+h],
      (part,vertices,finish)=>mesh.quad('bridgeTrim',id+'/'+part,id+'/'+part,false,vertices,finish));
    const link={id,kind:row.kind,start:a,end:b,dir,across,width:row.width,length:len,endZ};
    if(row.style)link.style=row.style;
    if(Object.hasOwn(BRIDGES,row.style)){
      if(row.style==='timber')link.strength=row.strength??.55;
      link.members=spanMembers(link,atGround);
      for(const [i,member] of link.members.entries()){
        const rings=[false,true].map(top=>bridgeRing(link,member,top));
        addSceneryHull(mesh,{id:id+'/'+member.kind+'-'+i},row.style==='granite'?'stone':'wood',rings,0,false);
      }
    }
    links.push(link);
  });
  return {links,falls};
}

function linkContains(link,x,y) {
  const dx=x-link.start[0],dy=y-link.start[1];
  const t=dx*link.dir[0]+dy*link.dir[1],u=dx*link.across[0]+dy*link.across[1];
  return t>EPS&&t<link.length-EPS&&Math.abs(u)<link.width/2-EPS;
}

function doodadVisual(prop,scale,row) {
  return {width:prop.width*scale,height:prop.height*scale,anchor:prop.anchor,
    ...(prop.art?{modelAsset:prop.art}:{}),
    ...(prop.practicalLight?{practicalLight:true}:{}),
    ...(prop.act1Model?{act1Model:{...prop.act1Model,scale,
      ...(row?.modelAxes?{axes:row.modelAxes}:null),
      ...(row?.modelTint?{tint:row.modelTint}:null)}}:{})};
}

function doodadFoundations(row,prop,scale,referenceGridForTests) {
  const yaw=row.rotation??0,c=Math.cos(yaw),s=Math.sin(yaw);
  // Apply the same metric precision to rotated footprint vertices.
  const coord=referenceGridForTests?v=>v:meshCoordinate;
  const world=([x,y])=>({x:coord(row.x+(x*c+y*s)*scale),y:coord(row.y+(y*c-x*s)*scale)});
  if(prop.piers)return prop.piers.map(([dx,dy,rx,ry])=>Array.from({length:12},(_,i)=>{
    const a=i*Math.PI/6;
    return world([(dx+rx*Math.cos(a))/40,(dy+ry*Math.sin(a))/27.5]);
  }));
  if(prop.base)return [prop.base.map(([x,y])=>world([x/40,y/27.5]))];
  const solid=prop.act1Model?.solid;
  if(solid||row.asset==='palisade'){
    const [width,length]=solid??[139.6/40,24.4/27.5];
    return [[[-width/2,-length/2],[width/2,-length/2],[width/2,length/2],[-width/2,length/2]].map(world)];
  }
}

function foundationSamples(rings) {
  return rings.flatMap(ring=>{
    const center={x:ring.reduce((s,p)=>s+p.x,0)/ring.length,y:ring.reduce((s,p)=>s+p.y,0)/ring.length};
    return [center,...ring.flatMap((p,i)=>{
      const q=ring[(i+1)%ring.length],n=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)/.16));
      return Array.from({length:n},(_,j)=>({x:p.x+(q.x-p.x)*j/n,y:p.y+(q.y-p.y)*j/n}));
    })];
  });
}

const sceneryCache=new WeakMap();
function addScenery(mesh,placed,prop,grid){
  const {material,support}=prop.physical;
  for(const [i,rings] of sceneryHulls(placed,prop,grid).entries())
    addSceneryHull(mesh,placed,material,rings,i,support===true,placed.floor?'terrainBody':'prop');
}
function cachedSceneryFaces(placed,prop,grid){
  let faces=sceneryCache.get(placed);
  if(!faces){
    const mesh=builder();
    addScenery(mesh,placed,prop,grid);
    faces=mesh.collision;
    sceneryCache.set(placed,faces);
  }
  return faces;
}

// `floor:true` on a placement makes its hulls closed bodies one can walk on, under
// and against, like the rock: a town wall, a stair, a quay. Their look is the prop's.
function addSceneryHull(mesh,p,material,rings,index,topSupport,kind='prop') {
  // Keep transformed convex hulls closed with sub-millimetre grid precision.
  rings=rings.map(ring=>ring.map(vertex=>vertex.map(value=>Math.round(value*1e4)/1e4)));
  const id=p.id,surfaceId=`${id}/solid/${index}`,base=rings[0],roof=rings.at(-1),count=base.length;
  for(let i=1;i<rings.length;i++){
    const low=rings[i-1],high=rings[i];
    for(let j=0;j<count;j++){
      const k=(j+1)%count;
      mesh.triangle(kind,id,surfaceId,false,[low[j],low[k],high[k]],material,null,`${surfaceId}/side/${i}/${j}/0`);
      mesh.triangle(kind,id,surfaceId,false,[low[j],high[k],high[j]],material,null,`${surfaceId}/side/${i}/${j}/1`);
    }
  }
  for(let i=1;i<count-1;i++){
    mesh.triangle(kind,id,surfaceId,topSupport,[roof[0],roof[i],roof[i+1]],material,null,`${surfaceId}/top/${i}`);
    mesh.triangle(kind,id,surfaceId,false,[base[0],base[i+1],base[i]],material,null,`${surfaceId}/base/${i}`);
  }
}

// A mounted cave decoration must contact a real authored triangle. A terrain edit
// that removes that triangle invalidates the attachment rather than moving it to a floor.
function resolveTerrainMount(row,prop,collision,limit,radius){
  const mount=row.terrainMount;
  check(prop?.surfaceMount&&!prop.physical&&mount&&typeof mount.triangleId==='string'&&
    [row.x,row.y,row.z].every(finite)&&!row.airborne&&!row.zOffset,row.id,'invalid cave surface attachment');
  const point={x:row.x,y:row.y,z:row.z};
  const face=[...collision.faces(row.x-.025,row.y-.025,row.x+.025,row.y+.025)]
    .find(f=>f.triangleId===mount.triangleId&&['ground','terrainBody','cliff'].includes(f.kind));
  check(face,row.id,'attached terrain triangle no longer exists');
  const n=face.n;
  const shifted=k=>({x:point.x+k*n.x,y:point.y+k*n.y,z:point.z+k*n.z});
  const hit=collision.sweep(shifted(.035),shifted(-.035),0,f=>f===face);
  check(hit&&Math.hypot(hit.point.x-point.x,hit.point.y-point.y,hit.point.z-point.z)<=.015,row.id,'attachment no longer contacts its triangle');
  const mountKind=prop.surfaceMount;
  check(mountKind==='any'||mountKind==='ceiling'&&n.z<-.45||mountKind==='wall'&&Math.abs(n.z)<.60,row.id,'incorrect terrain face for cave decoration');
  check(containsFootprint(limit,point,0),row.id,'attachment outside terrain bounds');
  return {normal:n,embed:.018};
}

function resolveCteSupport({vegetationPose,terrainPose,projectileHull,blockingHeights,...row},
  {collision,movement,bounds,playBounds,doodads={},referenceGridForTests}) {
  const prop=row.kind==='doodad'&&Object.hasOwn(doodads,row.asset)?doodads[row.asset]:undefined;
  const isSolid=!!prop?.physical;
  check(!!prop?.movement===isSolid&&!!prop?.projectile===isSolid,row.id,'solid scenery must use the same movement and projectile mask');
  check(!isSolid||Object.hasOwn(hpxMaterials,prop.physical.material),row.id,'solid scenery needs a registered physical material');
  const terrainDomain=!!prop&&!row.editorBuilding;
  const allowWater=!!prop||row.kind==='unit'&&cteActor(row)?.building===true;
  const limit=terrainDomain?(movement.terrainBounds??collision.bounds??bounds):
    (movement.playBounds??playBounds??bounds??collision.bounds);
  const {id,x:px,y:py}=row;
  check([px,py,row.zOffset??0].every(finite)&&(row.kind==='unit'||prop&&prop.type!=='bridge'),
    id,'invalid actor coordinates or unregistered point Doodad');
  const scale=row.scale??1;
  check(finite(scale)&&scale>0&&(!prop||scale>=.55&&scale<=1.6)&&(row.rotation===undefined||finite(row.rotation)),id,'invalid scale or rotation');
  check(row.trunkExtension===undefined||(prop&&supportsPineTrunk(row.asset)&&finite(row.trunkExtension)&&
    row.trunkExtension>=0&&row.trunkExtension<=pineTrunkRange.maxExtension),id,'invalid pine trunk extension');
  check(!row.modelAxes||(prop?.act1Model&&Array.isArray(row.modelAxes)&&row.modelAxes.length===3&&
    row.modelAxes.every(n=>finite(n)&&n>0&&n<=4)),id,'invalid model axes');
  const foundations=prop&&doodadFoundations(row,prop,scale,referenceGridForTests);
  const radius=row.radius??(prop?Math.max(prop.rx/40,prop.ry/27.5)*scale:.36);
  check(finite(radius)&&radius>0,id,'invalid footprint radius');
  if(row.terrainMount||prop?.surfaceMount&&prop.surfaceMount!=='any'){
    const terrainPose=resolveTerrainMount(row,prop,collision,limit,radius);
    return {...row,radius,blocksMovement:false,blocksProjectile:false,
      terrainPose,visual:doodadVisual(prop,scale,row)};
  }
  if(row.attachment||row.slopeAdapt===true){
    const profile=terrainDomain&&vegetationProfile(row.asset);
    check(profile&&!row.airborne,id,'this asset does not support adaptive terrain contact');
    check(!row.attachment||!row.zOffset,id,'use the cliff height ratio to move an attached object vertically');
    const {point,pose,body}=resolveVegetationSupport(row,{profile,prop,collision,cliffAt:movement.cliffAt,radius,scale});
    check(containsFootprint(limit,point,radius)&&(!body.foundations||
      body.foundations.flat().every(p=>containsFootprint(limit,p))),id,'root footprint is outside terrain bounds');
    return {...row,...point,radius,blocksMovement:isSolid,blocksProjectile:isSolid,
      visual:doodadVisual(prop,scale,row),vegetationPose:pose,...body};
  }
  const rawSurface=collision.support(px,py,row.ceiling??Infinity,f=>f.landable&&f.surfaceId===row.surfaceId);
  const surface=rawSurface?.kind==='terrainBody'||rawSurface&&(movement.embedded||movement.volumeSurfaceId===rawSurface.surfaceId)
    ?movement.surfaceAt(px,py,row.ceiling??Infinity,row.surfaceId):rawSurface;
  const z=row.airborne ? row.z : surface?.z+(row.zOffset??0);
  check(finite(z),id,`invalid support ${row.surfaceId} at (${px}, ${py})`);
  // Roofs of a town nobody walks to may stand past the edge of the ground.
  check(prop?.underfoot&&row.airborne||(foundations?foundations.flat().every(p=>containsFootprint(limit,p)):
    containsFootprint(limit,{x:px,y:py},radius)),id,
    `footprint is outside ${terrainDomain?'terrain':'play'} bounds at (${px}, ${py})`);
  if(!row.airborne) {
    if(foundations){
      for(const p of foundationSamples(foundations)){
        const foot=surface?.spanId!==undefined?movement.supportNear(surface,p.x,p.y):
          collision.support(p.x,p.y,Infinity,f=>f.landable&&f.surfaceId===row.surfaceId);
        const issue=movement.standIssue(foot,0,undefined,false,id,terrainDomain,{allowWater});
        check(!issue,id,`${issue} at foundation (${p.x}, ${p.y})`);
        check(prop.surfaces.includes(foot.material),id,`Doodad foundation has an invalid material at (${p.x}, ${p.y})`);
      }
    }else{
      const issue=movement.standIssue(surface,radius,undefined,false,id,terrainDomain,{allowWater});
      check(!issue,id,`${issue} at (${px}, ${py})`);
      if(prop)check(movement.footprint(surface,radius).every(f=>f&&prop.surfaces.includes(f.material)),id,
        `Doodad footprint has an invalid material at (${px}, ${py})`);
    }
    if(prop?.type==='cliff'){
      const reach=prop.rimDistance/27.5;
      const near=[...collision.faces(px-reach,py-reach,px+reach,py+reach)].some(face=>{
        if(face.kind!=='cliff'||face.max.z-face.min.z+EPS<prop.minDrop||
          Math.abs(face.max.z-z)>.4)return false;
        const dx=Math.max(face.min.x-px,0,px-face.max.x),dy=Math.max(face.min.y-py,0,py-face.max.y);
        return Math.hypot(dx,dy)<=reach&&(px-face.a.x)*face.n.x+(py-face.a.y)*face.n.y<0;
      });
      check(near,id,`wrong cliff socket height or direction at (${px}, ${py})`);
    }
  } else check(row.floor||prop?.underfoot||!collision.solidAt({x:px,y:py,z}),id,'airborne anchor lies inside terrain');
  return {...row,z,radius,blocksMovement:isSolid,blocksProjectile:isSolid,
    ...(prop?{visual:doodadVisual(prop,scale,row)}:{}),...(prop?.underfoot?{underfoot:true}:{}),...(foundations?{foundations}:{})};
}

// A closed and an open door, a hung and a seated bell: `state:{flag,is}` rows
// of one flag with different values never stand at the same time.
const stateValues=({is=true})=>Array.isArray(is)?is:[is];
export const exclusiveStates=(a,b)=>!!a?.state&&!!b?.state&&a.state.flag===b.state.flag&&
  !stateValues(a.state).some(v=>stateValues(b.state).includes(v));

export function validatePlacementOverlap(placed,others) {
  const {id,x,y}=placed;
  for(const other of others)
    if(other.id!==id&&!exclusiveStates(placed,other))check(!placementsConflict(placed,other),
      id,`footprint overlaps ${other.id} at (${x}, ${y})`);
  return placed;
}

function mountedCteSupport(row,placements,doodads,placementIndex){
  if(!row.mountTo&&!row.mount)return null;
  check(row.trunkExtension===undefined,row.id,'a mounted prop cannot have a trunk extension');
  const prop=doodads[row.asset],mount=prop?.act1Model?.mount;
  const parentId=row.mount?.parent??row.mountTo;
  const parent=placementIndex?.get(parentId)??placements.find(p=>p.id===parentId);
  if(row.mount){
    const vector=p=>Array.isArray(p)&&p.length===3&&p.every(finite);
    const {point,offset=[0,0,0],pivot=[0,0,0]}=row.mount;
    const scale=row.scale??1,rotation=row.rotation??0;
    check(row.kind==='doodad'&&mount&&parent?.kind==='doodad'&&!parent.invalid&&!parent.mount&&!parent.mountTo&&
      !prop.movement&&!prop.projectile&&vector(point)&&vector(offset)&&vector(pivot)&&
      finite(rotation)&&finite(scale)&&scale>=.55&&scale<=1.6,row.id,'invalid prop attachment');
    const at=mountWorld(parent,point.map((value,i)=>value+offset[i]));
    const yaw=(parent.rotation??0)+rotation,size=(parent.scale??1)*scale;
    const axes=(row.modelAxes??prop.act1Model.axes).map(n=>n*size);
    const origin=mountWorld({...at,rotation:yaw},pivot.map((n,i)=>-n*axes[i]));
    return {...row,...origin,rotation:yaw,scale:size,mountPoint:at,
      radius:Math.max(prop.rx/40,prop.ry/27.5)*size,visual:doodadVisual(prop,size,row),
      blocksMovement:false,blocksProjectile:false};
  }
  const valid=mount==='trunk'?parent?.asset?.startsWith('pine_'):mount==='eave'&&['hut','shed'].includes(parent?.asset);
  check(valid&&!prop.movement&&!prop.projectile,row.id,'invalid visual mount');
  const {x,y,zOffset,rotation=0,scale=1}=row;
  check([x,y,zOffset,rotation,scale].every(finite)&&scale>=.55&&scale<=1.6&&zOffset>=.4&&zOffset<=2.6&&
    Math.hypot(x-parent.x,y-parent.y)<=(mount==='trunk'?.65:3),row.id,'mount is outside its support');
  const radius=Math.max(prop.rx/40,prop.ry/27.5)*scale;
  return {...row,z:parent.z+extendPineMount(parent,zOffset),radius,visual:doodadVisual(prop,scale),blocksMovement:false,blocksProjectile:false};
}

/** Resolve a draft anchor against the current geometry and catalog. */
export function resolveCtePlacement(row,{placements=[],placementIndex,...support}) {
  const placed=mountedCteSupport(row,placements,support.doodads,placementIndex)??resolveCteSupport(row,support);
  return validatePlacementOverlap(placed,placementIndex?.query(placed)??placements);
}

export function draftCtePlacement(row,collision,doodads,support) {
  if(support)return {...support,invalid:true};
  if(!row||!finite(row.x)||!finite(row.y))return;
  const prop=row.kind==='doodad'&&Object.hasOwn(doodads,row.asset)?doodads[row.asset]:undefined;
  const z=(row.airborne||row.attachment||row.terrainMount)&&finite(row.z)?row.z:
    (collision.support(row.x,row.y,Infinity,f=>f.landable)?.z??0)+(finite(row.zOffset)?row.zOffset:0);
  const scale=finite(row.scale)&&row.scale>0?row.scale:1;
  const {vegetationPose,projectileHull,blockingHeights,...authored}=row;
  return {...authored,z,scale,invalid:true,...(prop?{visual:doodadVisual(prop,scale,row)}:{})};
}

export function validateCteLocation(location,[left,top,right,bottom]) {
  const r=location.rect;
  check(typeof location.name==='string'&&typeof location.note==='string'&&r&&[r.x,r.y,r.width,r.height].every(finite)
    &&r.width>0&&r.height>0&&r.x>=left&&r.y>=top&&r.x+r.width<=right+EPS&&r.y+r.height<=bottom+EPS,
    location.id,'invalid location rectangle, name or note');
}

// On terrain edits, retain known supports outside changed cell fans. Wet
// surfaces can change far downstream, so new water-sensitive supports and
// scenes with connectors must still be checked against the current collision.
function draftSupports(cache,source,geometry,{collision,movement,doodads,referenceGridForTests}) {
  if(!cache)return row=>resolveCteSupport(row,{collision,movement,doodads,referenceGridForTests});
  const {materials,surfaceId,cliffEdges}=source.terrain;
  const layout=JSON.stringify([source.grid,surfaceId,cliffEdges,movement.playBounds,referenceGridForTests]);
  const previous=cache.placementSupports;
  const compatible=previous?.layout===layout&&previous.doodads===doodads;
  const sameCollision=compatible&&previous.collision===collision;
  const profiled=Boolean(source.terrain.surfaceProfile);
  // A footprint can change protected cells beyond its own bounds. Check
  // the actual compiled patches, and fully recheck artist overrides.
  const local=compatible&&!sameCollision&&!profiled&&!previous.profiled&&!source.structures.length&&!previous.hasStructures;
  const rows=new Map();
  const {width,height,origin:[x,y],cellMeters:m}=geometry.grid;
  const dirty=new Set();
  if(local)for(const [i,cell] of geometry.cells.entries()){
    const before=previous.geometry.cells[i];
    const heightChanged=cell&&before&&cell!==before&&cell.some((pieces,half)=>{
      const prior=before[half];
      return pieces.length!==prior.length||pieces.some((tri,t)=>tri.some((point,p)=>point.some((v,k)=>v!==prior[t][p][k])));
    });
    if(materials[i]!==previous.materials[i]||Boolean(cell)!==Boolean(before)||heightChanged)dirty.add(i);
  }
  const stats=(cache.stats??={}).placementSupports??={runs:0,hits:0,ms:0};
  cache.placementSupports={layout,collision,doodads,rows,geometry,materials:[...materials],
    profiled,hasStructures:source.structures.length>0,hasWater:source.water.length>0};
  const waterChanged=source.water.length>0||previous?.hasWater;

  function affected(placed,prop) {
    if(!dirty.size&&!cache.regions)return false;
    const reach=prop?.type==='cliff'?prop.rimDistance/27.5:0;
    const [left,top,right,bottom]=placementBounds({...placed,radius:Math.max(placed.radius,reach)});
    const firstX=Math.max(0,Math.floor((left-x-EPS)/m)),lastX=Math.min(width-1,Math.floor((right-x+EPS)/m));
    const firstY=Math.max(0,Math.floor((top-y-EPS)/m)),lastY=Math.min(height-1,Math.floor((bottom-y+EPS)/m));
    for(let cy=firstY;cy<=lastY;cy++)for(let cx=firstX;cx<=lastX;cx++)if(dirty.has(cy*width+cx))return true;
    // A new fan can reach past the edited cell. Check actual faces over
    // the footprint before retaining a placement from another collision.
    if(cache.regions){
      if(placed.terrainMount||placed.attachment||placed.slopeAdapt)return true;
      const support=index=>[...index.faces(left,top,right,bottom)].filter(f=>f.kind!=='water'&&
        f.max.x>=left-EPS&&f.min.x<=right+EPS&&f.max.y>=top-EPS&&f.min.y<=bottom+EPS);
      const before=support(previous.collision),now=support(collision);
      return now.length!==before.length||now.some((face,i)=>{
        const prior=before[i];
        return face.kind!==prior.kind||face.surfaceId!==prior.surfaceId||face.material!==prior.material||
          face.vertices.some((v,j)=>v.x!==prior.vertices[j].x||v.y!==prior.vertices[j].y||v.z!==prior.vertices[j].z);
      });
    }
    return false;
  }

  return row=>{
    const input=JSON.stringify(row),prior=compatible&&previous.rows.get(row.id);
    const prop=row.kind==='doodad'&&Object.hasOwn(doodads,row.asset)?doodads[row.asset]:undefined;
    if(prior?.input===input&&(sameCollision||
      local&&(!waterChanged||prop||cteActor(row)?.building)&&!affected(prior.placed,prop))){
      rows.set(row.id,prior);
      stats.hits++;
      return prior.placed;
    }
    const start=performance.now();
    stats.runs++;
    try {
      const placed=resolveCteSupport(row,{collision,movement,doodads,referenceGridForTests});
      rows.set(row.id,{input,placed});
      return placed;
    } finally {
      stats.ms+=performance.now()-start;
    }
  };
}

export function cteFoundationMask(source,geometry,doodads) {
  const {width,height,origin:[ox,oy],cellMeters:m}=geometry.grid;
  const locked=source.terrain.materials.map(material=>material==='path');
  function rect(x,y,right,bottom,pad=0) {
    if(![x,y,right,bottom,pad].every(finite))return;
    const left=Math.max(0,Math.floor((x-pad-ox-EPS)/m)),top=Math.max(0,Math.floor((y-pad-oy-EPS)/m));
    const endX=Math.min(width-1,Math.floor((right+pad-ox+EPS)/m));
    const endY=Math.min(height-1,Math.floor((bottom+pad-oy+EPS)/m));
    if(left>endX||top>endY)return;
    for(let row=top;row<=endY;row++)locked.fill(true,row*width+left,row*width+endX+1);
  }
  for(const row of source.structures)if(pair(row?.start)&&pair(row.end)){
    const [[ax,ay],[bx,by]]=[row.start,row.end];
    rect(Math.min(ax,bx),Math.min(ay,by),Math.max(ax,bx),Math.max(ay,by),Math.max(.1,(row.width??0)/2+.05));
  }
  for(const row of source.locations){
    // A rest site annotated on existing Extension ground keeps its tessellation.
    if(row?.id?.startsWith('rest-site-'))continue;
    const r=row?.rect;
    if(r)rect(r.x,r.y,r.x+r.width,r.y+r.height);
  }
  for(const pad of source.terrain.supportPads??[]){
    check(Array.isArray(pad)&&pad.length===3&&pad.every(finite)&&pad[2]>0,'terrain.supportPads','expected [x,y,radius]');
    rect(pad[0],pad[1],pad[0],pad[1],pad[2]);
  }
  for(const row of source.entities){
    if(!row||row.attachment||row.mount||row.airborne)continue;
    // An encounter roster sits on the terrain and cannot reshape a shared map.
    if(row.kind==='unit'&&!cteActor(row)?.building)continue;
    // A root on a named embedded ledge is checked against that actual
    // surface at placement time. It has no foundation on the ground below.
    if(source.terrainBodies?.some(b=>b.embed&&b.id===row.surfaceId))continue;
    const prop=doodads[row.asset];
    // Surface decorations validate their actual supporting triangle separately.
    // They have no ground foundation to protect, including in Boolean cavities.
    if(row.kind==='doodad'&&row.terrainMount&&prop?.surfaceMount&&!prop.physical&&!prop.movement&&!prop.projectile)continue;
    const scale=row.scale??1;
    const rings=prop&&doodadFoundations(row,prop,scale);
    for(const ring of rings??[]){
      const x=ring.map(p=>p.x),y=ring.map(p=>p.y);
      rect(Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y));
    }
    if(!rings||row.slopeAdapt){
      const radius=row.radius??(prop?Math.max(prop.rx/40,prop.ry/27.5)*scale:.36);
      const reach=row.slopeAdapt?Math.min(radius,(vegetationProfile(row.asset)?.contactRadius??0)*scale):radius;
      rect(row.x,row.y,row.x,row.y,reach);
    }
  }
  const grotto=source.campaign?.grotto?.bounds;
  if(grotto)rect(grotto[0],grotto[1],grotto[3],grotto[4]);
  return locked;
}

export function protectedGround(source,geometry,hydrology,doodads) {
  const locked=cteFoundationMask(source,geometry,doodads);
  // Hydrology operates on authored halves. Its clipping remains exact because
  // every wet half and its bank edges use the original piecewise planar surface.
  for(const water of [...source.water,...(hydrology?.water??[])]){
    const halves=waterHalfRefs({cells:Array.isArray(water?.cells)?water.cells:[],
      halves:Array.isArray(water?.halves)?water.halves:undefined});
    for(const point of halves){
      if(!Array.isArray(point)||!Number.isInteger(point[0])||!Number.isInteger(point[1]))continue;
      const i=geometry.cell(point[0],point[1]);
      if(i>=0)locked[i]=true;
    }
  }
  for(const {index} of hydrology?.patches??[])locked[index>>1]=true;
  return locked;
}

// The reference evaluator is available only to geometry tests and paired
// measurements. No map, URL, editor setting or build flag selects it.
export function buildCtePacket(source,doodads={}, {draft=false,cache,adaptiveStats,referenceGridForTests=false}={}) {
  const adaptive=!referenceGridForTests;
  check(source?.schemaVersion===CTE_SCHEMA,'schemaVersion','unsupported CTE schema');
  check(typeof source.mapId==='string'&&/^[a-z0-9][a-z0-9-]*$/.test(source.mapId),'mapId','expected a stable lowercase ID');
  const {terrain,water,structures,entities,locations,environment,campaign}=source;
  check(source.fences===undefined||Array.isArray(source.fences),'fences','expected an array');
  check([water,structures,entities,locations].every(Array.isArray),'source','water, structures, entities and locations must be arrays');
  const bodies=source.terrainBodies??[],volumes=cteVolumeRegions(source);
  check(Array.isArray(bodies)&&bodies.length<=32,'terrainBodies','expected at most 32 independent terrain bodies');
  check(volumes.length<=16&&volumes.every(r=>r&&Array.isArray(r.cells)&&r.cells.length===4&&r.cells.every(Number.isInteger)),
    'terrain.volumeSculpt','expected at most 16 bounded local regions');
  if(volumes.length||bodies.length)check(structures.every(s=>['bridge','ramp','stairs'].includes(s.kind)&&pair(s.start)&&pair(s.end)),
    'terrain.volumeSculpt','unsupported authored connectors require a separate integration');
  // X2 is bounded and opt-in. Do not reuse a heightmap-only placement or collision cache for a body edit.
  const editor=draft&&(adaptive||!bodies.length&&!volumes.length)?cache:undefined;
  const memo=!bodies.length&&!volumes.length?editor:undefined;
  const priorBodies=editor?.bodies;
  if(editor)editor.bodies=new Map();
  let geometry=draftGeometry(source,editor);
  const {grid}=geometry;
  const {width:w,height:h,origin:[x,y],cellMeters:m}=grid;
  const {terrainBounds:bounds,playBounds,cameraBounds}=validateCteBounds(source);
  const ids=new Set([terrain.surfaceId]);
  const diagnostics=[],draftPlacements=[];
  const attempt=(row,kind,build)=>{
    if(!draft)return build();
    try{return build();}
    catch(error){diagnostics.push({id:row?.id,kind,message:error.message});}
  };
  const requireWater=(ok,id,message)=>{
    if(!ok)attempt({id},'water',()=>fail(id,message));
  };
  const claim=(row,group)=>{
    const id=row?.id;
    check(typeof id==='string'&&id&&!ids.has(id),group,`missing or duplicate ID ${id}`);
    ids.add(id);
    return id;
  };
  const grotto=campaign?.grotto?ritualGrotto(campaign.grotto):null;
  validateVisualMaterials(terrain,w*h);
  const bodyStyles=new Map();
  for(const part of [...bodies,...volumes]){
    if(part.visualMaterial===undefined)continue;
    const style=Object.hasOwn(CAVE_MATERIALS,part.visualMaterial)&&CAVE_MATERIALS[part.visualMaterial];
    check(style&&style.physical==='rock','terrainBody','invalid visualMaterial: '+part.visualMaterial);
    check(!volumes.some(v=>(v.bodyIds??[]).includes(part.id)),'terrainBody','joined body material belongs to its volume region');
    bodyStyles.set(part.id,style.code);
  }
  // The higher adjoining rock paint owns an explicit wall; the lower
  // adjoining rock paint is the fallback. The physical 'cliff' ID is retained.
  const cliffStyles=new Map();
  if(terrain.visualMaterials)for(const edge of geometry.edges.values()){
    const [a,b,c,d]=cliffCorners(geometry,edge);
    const high=a[2]+b[2]>=c[2]+d[2]?edge.cells:edge.cells.toReversed();
    for(const i of high){const style=CAVE_MATERIALS[terrain.visualMaterials[i]];if(style?.physical==='rock'){cliffStyles.set(edge.id,style.code);break;}}
  }
  const mesh=builder(grotto,bodyStyles,cliffStyles);
  mesh.emptyTerrain=!bodies.length&&!volumes.length&&terrain.voidMask.every(Boolean)&&Boolean(source.authoring?.terrainPreset);
  const auto=autoHydrology(source);
  let resolved=auto?draftHydrology(source,geometry,editor):null;
  const locked=protectedGround(source,geometry,resolved,doodads);
  const profile=rockSurfaceProfile(terrain.surfaceProfile,grid);
  const shape=editor?[geometry,locked.map(Number).join(''),
    JSON.stringify([terrain.surfaceSeed,volumes.map(v=>v.cells),profile])]:[];
  const baseGround=cachedDraft(editor,'groundSurface',editor?[...shape,
    JSON.stringify([terrain.materials,terrain.visualMaterials])]:[],()=>{
    // Local repaint is safe only on the identical base geometry, locks,
    // noise and reservations. Custom profiles also aggregate global stats.
    const prior=editor?.paint;
    const reuse=prior&&shape.every((v,i)=>v===prior.shape[i]);
    const paint=editor&&!profile?{shape}:undefined;
    const result=cteGroundSurface(geometry,locked,terrain,volumes,profile,paint,reuse?prior:null);
    if(editor)editor.paint=paint;
    return result;
  });
  const ground=editor&&adaptive?baseGround.slice():baseGround;
  if(adaptive&&(resolved?.falls.length||terrain.cliffEdges.some(e=>e.guide))){
    const originals=addCliffs(geometry,{triangle(){}});
    const chart=restoreChart(source,geometry,ground,resolved,doodads,cteFoundationMask,originals);
    if(chart){
      geometry=chart;
      if(auto)resolved=resolveHydrology(source,geometry);
      const next=protectedGround(source,geometry,resolved,doodads);
      check(next.every((v,i)=>!v||locked[i]),'adaptive','wet footprint escaped the protected chart');
    }
  }
  const batch=adaptive&&terrainBatch(source,geometry,locked,adaptiveStats,editor);
  if(batch)mesh.collect(batch);
  if(profile)mesh.surfaceEffects.rockCreases=[];
  // Region restrictions apply to the actual edit and its untouched seam,
  // not to unrelated legacy terrain elsewhere in the map.
  const volumeLocked=locked.slice();
  const mark=(x,y)=>{if(x>=0&&x<w&&y>=0&&y<h)volumeLocked[y*w+x]=true;};
  const fallTop=new Map();
  // Hydrology's authored/derived wet halves and flow patches are already
  // locked. Also protect the XY projection of freefall curtains, including
  // dry cells underneath: multi-level water is not supported by X3.
  // Do not alter the legacy ground tessellation lock or resolve water anew.
  if(volumes.length||bodies.length)for(const fall of resolved?.falls??[])for(const {top,bottom} of fall.spans){
    const points=[...top,...bottom];
    const left=Math.max(0,Math.floor((Math.min(...points.map(p=>p[0]))-x-EPS)/m));
    const right=Math.min(w-1,Math.floor((Math.max(...points.map(p=>p[0]))-x+EPS)/m));
    const near=Math.max(0,Math.floor((Math.min(...points.map(p=>p[1]))-y-EPS)/m));
    const far=Math.min(h-1,Math.floor((Math.max(...points.map(p=>p[1]))-y+EPS)/m));
    const crest=Math.max(...points.map(p=>p[2]));
    for(let cy=near;cy<=far;cy++)for(let cx=left;cx<=right;cx++){
      mark(cx,cy);const at=cy*w+cx;fallTop.set(at,Math.max(fallTop.get(at)??-Infinity,crest));
    }
  }
  for(const {x,y} of [...terrain.cliffEdges,...terrain.splitVertices])
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)mark(x+dx,y+dy);
  const joined=new Set(),patches=[];
  const separated=(a,b)=>a[2]<b[0]||b[2]<a[0]||a[3]<b[1]||b[3]<a[1];
  for(const volume of volumes){
    claim(volume,'terrain.volumeSculpt');
    check(patches.every(p=>separated(volume.cells,p.volume.cells)),volume.id,'local regions overlap or lack an untouched cell between them');
    const bodyIds=volume.bodyIds??[];
    check(Array.isArray(bodyIds)&&new Set(bodyIds).size===bodyIds.length&&bodyIds.every(id=>!joined.has(id)&&bodies.some(b=>b.id===id&&b.embed===undefined&&b.scenic===undefined)),
      volume.id,'unknown or multiply joined body (embed/scenic cannot join)');
    const patch=meshHeightRegion(ground,grid,volume,{referenceGridForTests,locked:volumeLocked,materials:terrain.materials,bodies:bodies.filter(b=>bodyIds.includes(b.id))});
    bodyIds.forEach(id=>joined.add(id));
    patches.push({...patch,volume});
  }
  // The ritual recess cuts only heightmap ground and cliff faces. A local
  // volume or rock body may share the map, but not the recess's own XY.
  const recess=campaign?.grotto?.bounds,nearRecess=(x0,y0,x1,y1)=>recess&&x1>recess[0]-m&&x0<recess[3]+m&&y1>recess[1]-m&&y0<recess[4]+m;
  for(const {volume} of patches)check(!nearRecess(x+volume.cells[0]*m,y+volume.cells[1]*m,x+volume.cells[2]*m,y+volume.cells[3]*m),
    volume.id,'local region overlaps the ritual grotto');
  const selected=new Set(patches.flatMap(p=>[...p.selected]));
  // Only the outside cells matched by the validated rim can split. Two
  // disjoint patches may still share one outside cell. Keep patch order.
  const seams=new Map();
  for(const patch of patches)for(const cell of patch.seamCells){
    if(!seams.has(cell))seams.set(cell,[]);
    seams.get(cell).push(patch);
  }
  for(const [i,halves] of ground.entries()){
    if(selected.has(i))continue;
    const adjacent=seams.get(i);
    for(const [half,pieces] of (halves??[]).entries())for(const [part,face] of pieces.entries()){
      const prefix=pieces.length===1?terrain.surfaceId:`${terrain.surfaceId}/sub/${part}`;
      const id=`${prefix}/cell/${i}/${half}`;
      if(!adjacent){
        mesh.triangle('ground',terrain.surfaceId,terrain.surfaceId,true,face,terrain.materials[i],null,id);
        continue;
      }
      const parts=adjacent.reduce((pieces,patch)=>pieces.flatMap(p=>patch.splitFace(p)),[face]);
      for(const [j,piece] of parts.entries())mesh.triangle('ground',terrain.surfaceId,terrain.surfaceId,true,piece,terrain.materials[i],null,
        parts.length===1?id:`${prefix}/seam/${j}/cell/${i}/${half}`);
    }
  }
  for(const {volume,faces,apron} of patches)for(const [i,face] of faces.entries()){
    const [a,b,c]=face;
    const up=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>EPS;
    const before=mesh.surfaces.bodyRock?.length??0;
    mesh.triangle('terrainBody',volume.id,terrain.surfaceId,up,face,'rock',batch?{apron:up&&face.every(p=>apron.has(p))}:null,volume.id+'/body/'+i);
    if(mesh.surfaces.bodyRock?.length>before&&up&&face.every(p=>apron.has(p)))
      (mesh.surfaceEffects.bodyGround??=[]).push(before/9);
  }
  const independentBounds=[];
  const hasTransformedBodies=bodies.some(b=>!b.embed&&!b.scenic&&(b.transform||['island','cavern'].includes(b.base?.shape)));
  let macroFaces=0;
  for(const body of bodies){
    claim(body,'terrainBodies');
    if(joined.has(body.id))continue; // the common Boolean owns the emitted surface
    const key=editor&&JSON.stringify(body);
    const faces=priorBodies?.get(key)??meshTerrainBody(body,{referenceGridForTests});
    editor?.bodies.set(key,faces);
    const macro=['island','cavern'].includes(body.base?.shape);
    if(macro){macroFaces+=faces.length;check(macroFaces<=220000,body.id,'macro terrain triangle budget exceeded; reduce density or size');}
    check(body.embed===undefined||body.embed===true,body.id,'embed must be true or omitted');
    check(body.scenic===undefined||body.scenic===true&&!body.embed,body.id,'scenic must be true (and not embedded) or omitted');
    // A cave roof: drawn, solid to shots and bodies, and nothing ever stands on it.
    check(body.overhead===undefined||body.overhead===true&&body.embed===true,body.id,'overhead must be true (and embedded) or omitted');
    if(body.scenic){
      // WORLDCRAFT scenery: visible far rock beyond the collision grid. Keeping it
      // outside the terrain bounds means nothing can walk into or shoot through it.
      check(faces.length<=SCENIC_FACES,body.id,'scenic body is too dense; raise its step');
      check(faces.every(f=>outsideCteBounds(f,bounds)),
        body.id,'scenic body must lie outside the terrain bounds');
      if(batch)batch.scenic(body.id,faces,(id,face)=>{
        check(outsideCteBounds(face,bounds),id,'remeshed scenery inside terrain');
        mesh.scenery(id,face);
      });
      else for(const face of faces)mesh.scenery(body.id,face);
      continue;
    }
    if(body.embed){
      // WORLDCRAFT embedded rock: a closed body may pierce the heightmap and other
      // embedded bodies. Collision already resolves burial per body winding and
      // per ground column; only protected ground needs real clearance below it.
      const floor=new Map(),roof=new Map();
      for(const face of faces){
        const fx=face.map(p=>p[0]),fy=face.map(p=>p[1]),fz=face.map(p=>p[2]),low=Math.min(...fz),top=Math.max(...fz);
        const c0=Math.max(0,Math.floor((Math.min(...fx)-x-EPS)/m)),c1=Math.min(w-1,Math.floor((Math.max(...fx)-x+EPS)/m));
        const r0=Math.max(0,Math.floor((Math.min(...fy)-y-EPS)/m)),r1=Math.min(h-1,Math.floor((Math.max(...fy)-y+EPS)/m));
        for(let yy=r0;yy<=r1;yy++)for(let xx=c0;xx<=c1;xx++){
          const at=yy*w+xx;
          floor.set(at,Math.min(floor.get(at)??Infinity,low));roof.set(at,Math.max(roof.get(at)??-Infinity,top));
        }
      }
      for(const [at,bottom] of floor){
        if(!locked[at]&&!fallTop.has(at))continue;
        const heights=(ground[at]??[]).flat(2).map(p=>p[2]),high=Math.max(fallTop.get(at)??-Infinity,...heights);
        // A root that stays wholly under this cell's ground neither covers nor
        // pierces it: nothing of it can be seen, stood on or hit there.
        if(heights.length&&!fallTop.has(at)&&roof.get(at)<Math.min(...heights)-EPS)continue;
        check(bottom>high+EMBED_CLEARANCE,body.id,'embedded body must clear protected ground, paths or water by '+EMBED_CLEARANCE+
          `m (cell ${at%w},${Math.floor(at/w)}: rock bottom ${bottom.toFixed(2)}, protected top ${high.toFixed(2)})`);
      }
    }else if(hasTransformedBodies||patches.length||auto||water.length||structures.length){
      const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
      for(const face of faces)for(const p of face)for(let axis=0;axis<3;axis++){
        lo[axis]=Math.min(lo[axis],p[axis]);hi[axis]=Math.max(hi[axis],p[axis]);
      }
      const rect=[Math.floor((lo[0]-x-EPS)/m),Math.floor((lo[1]-y-EPS)/m),Math.floor((hi[0]-x+EPS)/m),Math.floor((hi[1]-y+EPS)/m)];
      check(patches.every(p=>rect[2]<p.volume.cells[0]||rect[0]>=p.volume.cells[2]||rect[3]<p.volume.cells[1]||rect[1]>=p.volume.cells[3]),
        'CTE-X3 height region','independent body intersects region XY; explicitly join it or move it away');
      check(independentBounds.every(([a,b])=>lo.some((v,i)=>v>b[i]+EPS||hi[i]<a[i]-EPS)),body.id,'overlapping independent bodies require an explicit Boolean union');
      independentBounds.push([lo,hi]);
      for(let yy=Math.max(0,rect[1]);yy<=Math.min(h-1,rect[3]);yy++)for(let xx=Math.max(0,rect[0]);xx<=Math.min(w-1,rect[2]);xx++){
        const at=yy*w+xx;
        check(!volumeLocked[at],body.id,'independent body overlaps protected geometry or water');
        if(patches.length||hasTransformedBodies){
          const high=Math.max(-Infinity,...(ground[at]??[]).flat(2).map(p=>p[2]));
          check(lo[2]>high+EPS,body.id,'independent body intersects heightmap; explicitly join it to the region');
        }
      }
    }
    for(const [i,face] of faces.entries()){
      check(face.every(p=>p[0]>=bounds[0]-EPS&&p[0]<=bounds[2]+EPS&&p[1]>=bounds[1]-EPS&&p[1]<=bounds[3]+EPS),body.id,'body outside terrain XY bounds');
      check(!recess||!nearRecess(Math.min(...face.map(p=>p[0])),Math.min(...face.map(p=>p[1])),Math.max(...face.map(p=>p[0])),Math.max(...face.map(p=>p[1]))),
        body.id,'terrain body overlaps the ritual grotto');
      const [a,b,c]=face;
      const up=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>EPS;
      mesh.triangle('terrainBody',body.id,body.id,up&&!body.overhead,face,'rock',null,body.id+'/body/'+i);
    }
  }
  const cliffs=addCliffs(geometry,mesh);
  if(grotto)grotto.walls(mesh);
  if(batch)mesh.flush();
  for(const {id} of cliffs)claim({id},'terrain.cliffEdges');
  if(auto){
    const names=new Set(ids);
    for(const row of water)attempt(row,'water',()=>{
      const id=row?.id;
      check(typeof id==='string'&&id&&!names.has(id),'water',`missing or duplicate ID ${id}`);
      names.add(id);
      check(finite(row.level)&&Math.abs(row.level)<=1e5&&pair(row.flow)&&Array.isArray(row.cells)&&row.cells.length&&
        (row.halves===undefined||Array.isArray(row.halves)),id,'invalid water level, flow or membership');
      check(row.fallThrow===undefined||finite(row.fallThrow)&&row.fallThrow>=0&&row.fallThrow<=6,id,'fallThrow must be 0..6 m');
    });
  }
  const hydrology=resolved&&{...resolved,diagnostics:[...resolved.diagnostics]};
  const depthPolicy=auto||source.waterPolicy==='depth'||water.some(row=>row?.halves!==undefined)
    ||structures.some(row=>row?.kind==='waterfall'&&row.lip!==undefined);
  if(auto)mesh.surfaceEffects.waterCurrent=[];
  const polished=auto&&source.hydrology.flowVersion===2;
  if(polished)mesh.setWaterShore(hydrology);
  if(adaptive&&resolved?.falls.length)mesh.setCurrent(upstreamField(geometry,hydrology));
  const {regions,deepWater}=depthPolicy?addDepthWater(hydrology?.water??water,geometry,mesh,terrain.materials,claim,attempt,requireWater,auto)
    :{regions:addLegacyWater(water,geometry,mesh,claim,attempt,requireWater)};
  if(auto)addFlowSurfaces(hydrology,mesh,terrain.materials,deepWater);
  // A source basin may throw its freefall clear of the cliff (water.fallThrow, metres at the foot).
  const fallThrow=id=>{
    const from=hydrology?.outlets?.find(o=>o.id===id)?.from;
    return water.find(row=>row?.id===from)?.fallThrow;
  };
  // Clip landing and take-off boundaries together, before any indexing.
  const sheets=new Map();
  let domain;
  if(adaptive&&resolved?.falls.length){
    domain=fallDomain(hydrology.falls,geometry,mesh.pool,mesh.collision,structures,
      Math.max(0,...hydrology.falls.map(f=>fallThrow(f.id)||0)));
    for(const f of hydrology.falls)sheets.set(f.id,curvedSheet(f,geometry,grotto,domain,fallThrow(f.id)));
    mesh.joinSheets(sheets);
  }
  const candidates=depthPolicy?waterfallCandidates(geometry,regions):undefined;
  const orderedStructures=candidates?[...structures.filter(row=>row?.kind!=='waterfall'),
    ...structures.filter(row=>row?.kind==='waterfall')]:structures;
  // Only authored structures need a ground/water index before they are
  // checked. On a water-only map include automatic falls in the sole index.
  const needsFootings=orderedStructures.length>0;
  const terrainInputs=memo?[baseGround,JSON.stringify(terrain.materials),
    adaptive,JSON.stringify([geometry.displacement,campaign?.grotto,structures,entities.map(e=>e.terrainMount)]),
    water.length?(resolved??JSON.stringify(water)):source.hydrology?.flowVersion,depthPolicy,needsFootings]:[];
  const terrainCollision=needsFootings?
    cachedDraft(memo,'terrainCollision',terrainInputs,()=>collisionFor(mesh,bounds,grid)):null;
  const {links,falls}=terrainCollision?
    addStructures(orderedStructures,mesh,terrainCollision,regions,m,claim,attempt,candidates):{links:[],falls:[]};
  if(auto){
    const overrides=falls.flatMap(fall=>fall.segments??[]);
    for(const link of links.filter(link=>link.kind==='ramp')){
      const reach=hydrology.patches.find(({polygon,flow})=>{
        const across=Math.abs(flow[0]*link.across[0]+flow[1]*link.across[1]);
        if(across<.15)return false;
        const [x,y,z]=[0,1,2].map(axis=>polygon.reduce((sum,p)=>sum+p[axis],0)/polygon.length);
        if(!linkContains(link,x,y))return false;
        const along=(x-link.start[0])*link.dir[0]+(y-link.start[1])*link.dir[1];
        return z<link.endZ[0]+(link.endZ[1]-link.endZ[0])*along/link.length-EPS;
      });
      if(reach)hydrology.diagnostics.push({id:reach.id,kind:'hydrology',code:'blocked-ramp',
        message:`물길에 지면까지 채운 경사로 ${link.id}가 있습니다. 주변 지형과 통과 경로를 확인하세요.`});
    }
    for(const derived of hydrology.falls){
      const fall=trimAutoFall(derived,overrides);
      if(!fall.curtain.length)continue;
      const {spans,...visual}=fall;
      for(const {top,bottom,flow} of spans){
        const blocked=links.find(link=>connectorOverlap({start:top[0],end:top[1],normal:flow,
          upperZ:Math.max(...top.map(p=>p[2])),lowerZ:Math.min(...bottom.map(p=>p[2]))},link));
        if(blocked&&!hydrology.diagnostics.some(d=>d.id===fall.id&&d.code==='blocked-deck'))
          hydrology.diagnostics.push({id:fall.id,kind:'hydrology',code:'blocked-deck',message:`낙수가 교량 ${blocked.id}의 상판을 가로지릅니다.`});
        if(!adaptive)mesh.quad('water',fall.id,fall.id,false,[top[0],top[1],bottom[1],bottom[0]]);
      }
      if(adaptive){
        const {parts,pieces}=overrides.length?curvedSheet(fall,geometry,grotto,domain,fallThrow(fall.id)):sheets.get(fall.id);
        for(const {part,points} of pieces){
          const [a,b,c]=points;
          if(Math.hypot((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]),
            (b[2]-a[2])*(c[0]-a[0])-(c[2]-a[2])*(b[0]-a[0]),signedArea(a,b,c))<=EPS)continue;
          mesh.emitTriangle('water',part.id,fall.id,false,points,undefined,null,'fall/'+part.id+'/'+part.curtain.length/9);
          for(const [x,y,z,u,v] of points){part.curtain.push(x,z,y);part.uv.push(u,v);}
        }
        falls.push(...parts);
      }else if(grotto?.fallId===fall.id)falls.push(...grotto.waterfall(visual));
      else falls.push(visual);
    }
  }
  if(grotto&&!falls.some(fall=>fall.ritualWindow))fail(grotto.fallId,'missing actual ritual waterfall');
  for(const location of locations)attempt(location,'locations',()=>{
    claim(location,'locations');
    validateCteLocation(location,bounds);
  });
  const cte={schemaVersion:CTE_SCHEMA,mapId:source.mapId,grid:{width:w,height:h,cellMeters:m,origin:[x,y]},
    ...(adaptive?{adaptiveVersion:adaptivePolicy.version,chart:geometry.displacement??[],
      paint:terrain.materials.map(v=>GROUND_MATERIALS.indexOf(v)+1).join('')}:{}),
    terrainSurfaceId:terrain.surfaceId,groundSurfaceVersion:2,surfaceSeed:terrain.surfaceSeed??1701,solidSceneryVersion:1,voidMask:terrain.voidMask,cliffs,links,playBounds,
    ...(profile?{surfaceProfile:profile,surfaceProfileStats:baseGround.profileStats}:{}),
    ...(patches.length?{terrainBodyIds:[...patches.map(p=>p.volume.id),...bodies.filter(b=>!joined.has(b.id)&&!b.scenic).map(b=>b.id)],volumeSurfaceId:terrain.surfaceId,
      volumeRegion:{id:patches[0].volume.id,cells:patches[0].volume.cells,samples:patches[0].samples,seamEdges:patches[0].seamEdges},
      ...(patches.length>1?{volumeRegions:patches.map(({volume,samples,seamEdges})=>({id:volume.id,cells:volume.cells,samples,seamEdges}))}:{})}:
      bodies.some(b=>!b.scenic)?{terrainBodyIds:bodies.filter(b=>!b.scenic).map(b=>b.id)}:{}),
    ...(bodies.some(b=>b.embed)?{embeddedBodyIds:bodies.filter(b=>b.embed).map(b=>b.id)}:{}),
    ...(bodies.some(b=>b.overhead)?{overheadBodyIds:bodies.filter(b=>b.overhead).map(b=>b.id)}:{}),
    ...(depthPolicy?{waterDepthLimit:WATER_DEPTH_LIMIT,deepWater}:{})};
  const hasStructuralFaces=terrainCollision&&(links.length||falls.length);
  const collision=!terrainCollision?cachedDraft(memo,'terrainCollision',terrainInputs,()=>collisionFor(mesh,bounds,grid)):
    hasStructuralFaces?cachedDraft(memo,'sceneCollision',memo?[terrainCollision,JSON.stringify(structures)]:[],
      ()=>collisionFor(mesh,bounds,grid)):terrainCollision;
  if(memo&&!hasStructuralFaces)delete memo.sceneCollision;
  const movement=createCteMovement({cte:{...cte,solidSceneryVersion:undefined},bounds},collision);
  const placements=[],placementIndex=createCtePlacementIndex(),placementCandidates=draft?[]:null;
  const supportFor=draftSupports(memo,source,{grid,cells:ground},{collision,movement,doodads,referenceGridForTests});
  const authorOrder=entities.some(row=>row?.mount)?
    [...entities.filter(row=>!row?.mount),...entities.filter(row=>row?.mount)]:entities;
  for(const row of authorOrder) {
    let support;
    const placed=attempt(row,'entities',()=>{
      claim(row,'entities');
      support=mountedCteSupport(row,placements,doodads,placementIndex)??supportFor(row);
      placementCandidates?.push(support);
      return validatePlacementOverlap(support,placementIndex.query(support));
    });
    if(placed){
      placements.push(placed);
      placementIndex.add(placed);
    }else if(draft){
      const fallback=draftCtePlacement(row,collision,doodads,support?.vegetationPose?support:undefined);
      if(fallback)draftPlacements.push(fallback);
    }
  }
  if(source.fences?.length){
    cte.fences=[];
    for(const row of source.fences)attempt(row,'fences',()=>{
      claim(row,'fences');
      const path=fitFence(row,collision);
      for(const span of path.segments){
        claim(span,'fences');
        addSceneryHull(mesh,span,FENCES[span.style].material,fenceHull(span),0,false);
      }
      cte.fences.push(path);
    });
  }
  for(const p of placements){
    if(!p.blocksProjectile)continue;
    const prop=doodads[p.asset];
    if(memo)for(const [key,faces] of cachedSceneryFaces(p,prop,grid))mesh.collision.set(key,faces);
    else addScenery(mesh,p,prop,grid);
  }
  const floors=placements.filter(p=>p.floor&&p.blocksProjectile);
  if(floors.length)cte.terrainBodyIds=[...cte.terrainBodyIds??[],...floors.map(p=>p.id),
    ...floors.flatMap(p=>[...mesh.collision.values()].filter(s=>s.id===p.id&&s.kind==='terrainBody'&&s.landable).map(s=>s.surfaceId))];
  const zones=environmentZones([...bodies,...volumes],mesh.collision.values());
  const packet={version:2,cte,metersPerCell:m,bounds,cameraBounds,connectors:[],bridges:[],falls,placements,
    ...(zones.length?{environmentZones:zones}:{}),
    environment,campaign,collision:readFaces(mesh),surfaces:mesh.surfaces,
    surfaceFields:mesh.surfaceFields,surfaceEffects:mesh.surfaceEffects,
    ...(Object.keys(terrain.visualMaterials??{}).length?{visualMaterials:{...terrain.visualMaterials}}:{}),
    ...(auto?{hydrology:{mode:'auto',autoBasins:source.hydrology.autoBasins!==false,
      outlets:hydrology.outlets,reaches:hydrology.reaches,
      ...(source.hydrology.limitFlowHead===true?{limitFlowHead:true}:{}),...(source.hydrology.containFlow===true?{containFlow:true}:{}),
      ...(polished?{flowVersion:2,boundary:hydrology.boundary}:{}),
      generated:hydrology.generated,diagnostics:hydrology.diagnostics}}:{}),
    ...(draft?{diagnostics,draftPlacements}:{})};
  let editorMovement;
  if(draft)Object.defineProperties(packet,{
    editorCollision:{value:collision},
    editorSupportMovement:{value:movement},
    editorPlacementCandidates:{value:placementCandidates},
    editorMovement:{get:()=>editorMovement??=(cte.fences?.length||links.some(l=>l.members)||placements.some(p=>p.blocksMovement)?
      createCteMovement(packet,buildWorldCollision(packet),{placementIndex}):movement)},
    editorWaters:{value:regions},
    editorWaterfallCandidates:{value:candidates??[]}
  });
  return packet;
}

// Compatibility units are unprojected. Only the camera/minimap use pixel scaling.
export function cteRuntimeMap(packet) {
  const {width,height,cellMeters,origin}=packet.cte.grid;
  const cell=cellMeters*SCALE,tileWidth=64,tileHeight=44;
  const anchors=Object.fromEntries(packet.placements.filter(p=>p.kind==='unit').map(p=>[p.id,{
    x:(p.x-origin[0])/cellMeters,y:(p.y-origin[1])/cellMeters
  }]));
  anchors.crosswind??=anchors['p-archer']??{x:width/2,y:height/2};
  const objects=packet.placements.filter(p=>p.kind==='doodad').map(p=>({...p.visual,id:p.id,asset:p.asset,
    x:(p.x-origin[0])/cellMeters,y:(p.y-origin[1])/cellMeters,cteAnchor:p,size:p.scale??1}));
  return {width,height,cell,tileWidth,tileHeight,objects,anchors,decks:[],river:[],blockedWater:[],
    terrain:[],trails:[],meta:{cte:true,stage:packet.campaign?.stage??1,title:packet.environment?.title??packet.cte.mapId,
      climate:packet.environment?.climate??'pass',revision:packet.elevationRevision,
      visualHash:packet.elevationRevision,elevationRevision:packet.elevationRevision}};
}

// Both authoring entry points preview the real compiled Boolean, including
// protection/placement validation, and commit the identical source recipe.
export function previewCteVolumeSculpt(source,operation,doodads={},beforePacket,regionId){
  const regions=cteVolumeRegions(source);
  const body=regionId===undefined&&regions.length===1?regions[0]:regions.find(r=>r.id===regionId);
  if(!body)throw Error('CTE-X3: select one local volume region');
  const candidate={...body,ops:[...body.ops,structuredClone(operation)]};
  return {...previewCteVolumeRecipe(source,candidate,doodads,beforePacket),operation};
}
// Shared preview/commit for region options as well as brush operations.
export function previewCteVolumeRecipe(source,candidate,doodads={},beforePacket){
  const body=cteVolumeRegions(source).find(r=>r.id===candidate.id);
  if(!body)throw Error('CTE-X3: select one local volume region');
  const next=setCteVolumeRegion(source,candidate);
  const faces=packet=>packet.collision.surfaces.filter(s=>s.kind==='terrainBody'&&s.id===body.id).flatMap(s=>{
    const result=[];for(let i=0;i<s.points.length;i+=9)result.push([s.points.slice(i,i+3),s.points.slice(i+3,i+6),s.points.slice(i+6,i+9)]);
    return result;
  });
  const before=faces(beforePacket??buildCtePacket(source,doodads));
  const after=faces(buildCtePacket(next,doodads));
  const old=new Set(before.map(faceKey)),now=new Set(after.map(faceKey));
  return {body,candidate,before,after,removed:before.filter(f=>!now.has(faceKey(f))),
    added:after.filter(f=>!old.has(faceKey(f))),volume:true,blocked:false};
}
