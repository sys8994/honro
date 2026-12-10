import {buildCtePacket, CTE_SCHEMA, GROUND_MATERIALS, cteTerrainTopology, cteWaterGeometry} from '../src/cte/map.mjs';
import {paintTerrainCell,remapVisualMaterials,visualMaterialAt} from '../src/cte/environment-catalog.mjs';
import {vegetationProfile} from '../src/cte/vegetation.mjs';
import {mapDrainedBasins,remapAutoBasin,uniqueId} from './document.mjs';
import {copyTerrain, pasteTerrain, transformMap} from './terrain-edit.mjs';
import {terrainNoise} from './terrain-noise.mjs';

const EPS=1e-7;
const finite=Number.isFinite;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const smooth=n=>n*n*(3-2*n);
const indexOf=(width,x,y)=>y*width+x;
const colors={grass:[104,123,88],dirt:[152,115,79],rock:[139,146,147],path:[191,165,114]};
const contains=(rect,x,y)=>x>=rect.x&&y>=rect.y&&x<rect.x+rect.width&&y<rect.y+rect.height;

function validRect(grid,rect) {
  if(!rect||![rect.x,rect.y,rect.width,rect.height].every(Number.isInteger)||rect.x<0||rect.y<0||
      rect.width<1||rect.height<1||rect.x+rect.width>grid.width||rect.y+rect.height>grid.height)
    throw Error('지도 안에서 셀 영역을 선택하세요.');
}

function heightInCell(topology,x,y,cellX,cellY,allowVoid=false) {
  const cell=topology.cell(cellX,cellY);
  if(cell<0&&!allowVoid)return;
  const a=topology.corner(cellX,cellY,cell)[2];
  const c=topology.corner(cellX+1,cellY+1,cell)[2];
  const u=x-cellX,v=y-cellY;
  if(v<=u){
    const b=topology.corner(cellX+1,cellY,cell)[2];
    return a+(b-a)*u+(c-b)*v;
  }
  const d=topology.corner(cellX,cellY+1,cell)[2];
  return a+(c-d)*u+(d-a)*v;
}

function referenceHeight(topology,x,y) {
  const {width,height}=topology.grid;
  const local=heightInCell(topology,x,y,Math.min(width-1,Math.floor(x)),Math.min(height-1,Math.floor(y)));
  if(local!==undefined)return local;
  let nearest=Infinity,value;
  for(let cy=0;cy<height;cy++)for(let cx=0;cx<width;cx++){
    if(topology.cell(cx,cy)<0)continue;
    const distance=(x-cx-.5)**2+(y-cy-.5)**2;
    if(distance>=nearest)continue;
    nearest=distance;
    value=heightInCell(topology,cx+.5,cy+.5,cx,cy);
  }
  if(value===undefined)throw Error('기준 고도를 얻을 실제 지면이 없습니다.');
  return value;
}

function thumbnail(source,topology) {
  const {width,height}=source.grid,k=16/Math.max(width,height);
  const w=Math.max(1,Math.round(width*k)),h=Math.max(1,Math.round(height*k));
  const shore=new Set(source.water.flatMap(row=>row.cells.map(([x,y])=>indexOf(width,x,y))));
  const dots=[];
  const midpoint=referenceHeight(topology,width/2,height/2);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const cx=Math.floor((x+.5)/w*width),cy=Math.floor((y+.5)/h*height),i=topology.cell(cx,cy);
    if(i<0)continue;
    const z=heightInCell(topology,cx+.5,cy+.5,cx,cy),tone=1+clamp((z-midpoint)*.085,-.5,.56);
    const [r,g,b]=(shore.has(i)?[74,137,147]:colors[source.terrain.materials[i]]).map(n=>Math.min(255,Math.round(n*tone)));
    dots.push(`<path fill="rgb(${r},${g},${b})" d="M${x} ${y}h1v1h-1z"/>`);
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${dots.join('')}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function stampId(name,source) {
  const text=JSON.stringify([name,source]);
  let hash=0x811c9dc5;
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),0x01000193);
  return 'stamp-'+(hash>>>0).toString(36);
}

function cleanStamp({id,name,source,warnings=[]}) {
  if(typeof name!=='string'||!(name=name.trim())||name.length>80)throw Error('스탬프 이름은 1~80자로 지정하세요.');
  if(source?.schemaVersion!==CTE_SCHEMA||!Array.isArray(source.water)||!Array.isArray(source.structures))
    throw Error('지원하는 CTE 스탬프 원본이 아닙니다.');
  if(!source.structures.every(row=>row?.kind==='waterfall'))throw Error('스탬프는 수역과 폭포만 함께 담을 수 있습니다.');
  const entities=source.entities??[];
  if(!Array.isArray(entities)||entities.some(row=>row?.kind!=='doodad'||!vegetationProfile(row.asset)||
      typeof row.id!=='string'||![row.x,row.y].every(finite)))throw Error('스탬프 자연물 좌표와 에셋을 확인하세요.');
  const clip={schemaVersion:CTE_SCHEMA,mapId:'stamp-source',grid:structuredClone(source.grid),terrain:structuredClone(source.terrain),
    water:structuredClone(source.water),structures:structuredClone(source.structures),entities:structuredClone(entities),locations:[],
    ...(source.hydrology?{hydrology:structuredClone(source.hydrology)}:{}),
    ...(source.waterPolicy==='depth'?{waterPolicy:'depth'}:null)};
  const topology=cteTerrainTopology(clip),{width,height}=clip.grid;
  if(clip.water.length||clip.structures.length)buildCtePacket({...clip,entities:[]});
  const storedId=id??stampId(name,clip);
  if(typeof storedId!=='string'||!/^stamp-[a-z0-9-]{1,64}$/.test(storedId))throw Error('유효한 스탬프 ID가 아닙니다.');
  return {id:storedId,name,width,height,baseHeight:referenceHeight(topology,width/2,height/2),
    thumbnail:thumbnail(clip,topology),source:clip,warnings:Array.isArray(warnings)?warnings.filter(v=>typeof v==='string'):[]};
}

export function createTerrainStamp(map,rect,{name='새 스탬프',includeWater=false,includeVegetation=false}={}) {
  validRect(map.grid,rect);
  const clip=copyTerrain(map,rect,{vegetation:includeVegetation}),warnings=[];
  if(clip.entities.some(row=>row.attachment?.invalid))warnings.push('스탬프 경계에서 잘린 절벽 부착은 배치 검사에 표시됩니다.');
  const complete=new Set(map.water.filter(row=>row.cells.every(([x,y])=>contains(rect,x,y))).map(row=>row.id));
  if(includeWater){
    const clipped=clip.water.filter(row=>!complete.has(row.id));
    if(clipped.length)warnings.push(`선택 경계를 가로지르는 수역 제외 · ${clipped.map(row=>row.id).join(', ')}`);
    clip.water=clip.water.filter(row=>complete.has(row.id));
    clip.structures=clip.structures.filter(row=>complete.has(row.from)&&complete.has(row.to));
  }else {
    clip.water=[];
    clip.structures=[];
    delete clip.hydrology;
  }
  return cleanStamp({name,source:clip,warnings});
}

export function readStampLibrary(input) {
  const value=typeof input==='string'?JSON.parse(input):input;
  if(value?.version!==1||!Array.isArray(value.stamps))throw Error('혼로 스탬프 라이브러리 JSON을 선택하세요.');
  const seen=new Set();
  return value.stamps.map(row=>{
    const stamp=cleanStamp(row??{});
    if(seen.has(stamp.id))throw Error(`중복 스탬프 ID · ${stamp.id}`);
    seen.add(stamp.id);
    return stamp;
  });
}

export function writeStampLibrary(stamps) {
  return JSON.stringify({version:1,stamps:stamps.map(({id,name,source})=>({id,name,source}))},null,2)+'\n';
}

function scaleClip(source,scale) {
  if(scale===1)return source;
  if(source.water.length||source.structures.length||source.terrain.cliffEdges.length||source.terrain.splitVertices.length)
    throw Error('절벽이나 수역·폭포를 담은 스탬프는 1×만 사용할 수 있습니다.');
  const topology=cteTerrainTopology(source),old=source.grid;
  const width=scale*old.width,height=scale*old.height;
  if(width*height>65536)throw Error('확대된 스탬프가 65,536셀을 넘습니다.');
  const terrain={...source.terrain,heights:[],materials:[],voidMask:[]};
  for(let y=0;y<=height;y++)for(let x=0;x<=width;x++){
    terrain.heights.push(heightInCell(topology,x/scale,y/scale,Math.min(old.width-1,Math.floor(x/scale)),
      Math.min(old.height-1,Math.floor(y/scale)),true));
    if(x===width||y===height)continue;
    const i=indexOf(old.width,Math.floor(x/scale),Math.floor(y/scale));
    terrain.materials.push(source.terrain.materials[i]);
    terrain.voidMask.push(source.terrain.voidMask[i]);
  }
  remapVisualMaterials(terrain,source.terrain,width*height,i=>indexOf(old.width,Math.floor((i%width)/scale),Math.floor(Math.floor(i/width)/scale)));
  const scaled={...source,terrain,grid:{...old,width,height}};
  scaled.entities=source.entities.map(row=>({...row,x:old.origin[0]+(row.x-old.origin[0])*scale,y:old.origin[1]+(row.y-old.origin[1])*scale}));
  if(source.hydrology)scaled.hydrology=mapDrainedBasins(source.hydrology,
    point=>point.map((coordinate,i)=>old.origin[i]+(coordinate-old.origin[i])*scale));
  return scaled;
}

// Keep every unmodified fan exactly. An interior fan is feathered towards
// the original support; when a vertex has two interior fans they receive
// the same elevation delta so the authored wall cannot reverse or flatten.
function blendSeam(draft,original,rect,feather) {
  const target=cteTerrainTopology(draft),{width,height}=draft.grid,{x,y}=rect;
  const right=x+rect.width,bottom=y+rect.height;
  const oldSide=(vx,vy,fan)=>{
    const survivors=fan.filter(c=>original.cell(c%width,Math.floor(c/width))>=0);
    return survivors.length?original.corner(vx,vy,survivors[0])[2]:undefined;
  };
  const includes=i=>contains(rect,i%width,Math.floor(i/width));
  const offsets=new Map();
  for(let vy=y;vy<=bottom;vy++)for(let vx=x;vx<=right;vx++){
    const distance=Math.min(x>0?vx-x:Infinity,y>0?vy-y:Infinity,
      right<width?right-vx:Infinity,bottom<height?bottom-vy:Infinity);
    if(distance>=Math.max(1,feather))continue;
    const fans=target.fans(vx,vy).filter(fan=>fan.length),vertex=target.vertex(vx,vy);
    if(!fans.length)continue;
    const interior=fans.filter(fan=>fan.every(includes)),outside=fans.filter(fan=>fan.some(c=>!includes(c)));
    const moved=fans.find(fan=>fan.some(includes));
    const originalZ=moved&&oldSide(vx,vy,moved);
    const shift=originalZ===undefined?0:(originalZ-target.corner(vx,vy,moved[0])[2])*
      (1-smooth(clamp(distance/Math.max(1,feather),0,1)));
    const next=new Map(interior.map(fan=>[fan,target.corner(vx,vy,fan[0])[2]+shift]));
    for(const fan of outside){
      const untouched=fan.filter(c=>!includes(c)),old=oldSide(vx,vy,untouched);
      if(old!==undefined){
        if(untouched.some(c=>original.cell(c%width,Math.floor(c/width))>=0&&Math.abs(original.corner(vx,vy,c)[2]-old)>EPS))
          throw Error('선택 경계에서 기존 절벽의 서로 다른 지지면을 합칠 수 없습니다.');
        next.set(fan,old);
      }
    }
    if(!next.size)continue;
    const base=draft.terrain.heights[vertex];
    if(!target.groups.has(vertex)){
      draft.terrain.heights[vertex]=next.values().next().value;
      continue;
    }
    const changedFans=[];
    for(const [fan,z] of next){
      const cell=fan[0];
      changedFans.push({fan,z,cell});
    }
    offsets.set(vertex,{base,changedFans});
  }
  if(!offsets.size)return;
  const replaced=new Set();
  draft.terrain.splitVertices=draft.terrain.splitVertices.flatMap(row=>{
    const vertex=target.vertex(row.x,row.y),cell=target.cell(row.cellX,row.cellY);
    const change=offsets.get(vertex)?.changedFans.find(v=>v.fan.includes(cell));
    if(!change)return [row];
    replaced.add(change);
    return [{...row,z:change.z}];
  });
  for(const [vertex,{base,changedFans}] of offsets)for(const change of changedFans){
    if(replaced.has(change)||Math.abs(change.z-base)<=EPS)continue;
    draft.terrain.splitVertices.push({x:vertex%(width+1),y:Math.floor(vertex/(width+1)),
      cellX:change.cell%width,cellY:Math.floor(change.cell/width),z:change.z});
  }
  cteTerrainTopology(draft);
}

export function previewTerrainStamp(map,stamp,{x,y,rotation=0,flipX=false,flipY=false,scale=1,
  heightMode='relative',zOffset=0,feather=0,includeWater=true,includeVegetation=true}={}) {
  if(!stamp?.source)throw Error('배치할 지형 스탬프를 선택하세요.');
  if(![0,90,180,270].includes(rotation)||![1,2].includes(scale)||
      !['relative','absolute'].includes(heightMode)||!finite(zOffset)||!finite(feather)||feather<0||feather>8)
    throw Error('회전, 배율, 높이 모드와 경계 혼합 값을 확인하세요.');
  const size=stamp.source.grid;
  if(Math.abs(map.grid.cellMeters-size.cellMeters)>EPS)throw Error('스탬프와 지도의 셀 크기가 같아야 합니다.');
  let clip=stamp.source;
  if(!includeWater){
    clip={...clip,water:[],structures:[]};
    delete clip.hydrology;
  }
  const remapped=new Set();
  const options={onWaterRemap:ids=>ids.forEach(id=>remapped.add(id))};
  if(flipX&&flipY){rotation=(rotation+180)%360;flipX=flipY=false;}
  const actions=flipX?['flipX','transpose','flipY','antiTranspose']:
    flipY?['flipY','antiTranspose','flipX','transpose']:[null,'rotateCW','rotate180','rotateCCW'];
  const action=actions[rotation/90];
  if(action)clip=transformMap(clip,action,options);
  clip=scaleClip(clip,scale);
  const {width,height}=clip.grid,rect={x,y,width,height};
  validRect(map.grid,rect);
  const original=cteTerrainTopology(map),topology=cteTerrainTopology(clip);
  const level=heightMode==='relative'?referenceHeight(original,x+width/2,y+height/2)-referenceHeight(topology,width/2,height/2):0;
  const offset=level+zOffset,draft=structuredClone(map),existingWater=draft.water,existingStructureCount=draft.structures.length;
  const touching=existingWater.filter(row=>row.cells.some(([a,b])=>contains(rect,a,b)));
  // Existing water/structure IDs are never implicitly removed by a stamp.
  // Paste its own members using the same compiler-facing clipboard routine,
  // then merge with the existing registry and remap only the imported refs.
  draft.water=[];
  pasteTerrain(draft,clip,x,y,offset,{vegetation:includeVegetation});
  const incoming=draft.water,ids=new Map();
  draft.water=existingWater;
  for(const row of incoming){
    const id=uniqueId(draft,'water');
    ids.set(row.id,id);draft.water.push({...row,id});
  }
  for(let i=draft.water.length-incoming.length;i<draft.water.length;i++)draft.water[i]=remapAutoBasin(draft.water[i],ids);
  for(const row of draft.structures.slice(existingStructureCount)){
    row.from=ids.get(row.from)??row.from;
    row.to=ids.get(row.to)??row.to;
  }
  blendSeam(draft,original,rect,feather);
  const warnings=[...stamp.warnings??[]];
  if(remapped.size)warnings.push('회전·반전한 수역의 삼각면 주소를 새 대각선에 맞췄습니다.');
  if(touching.length)warnings.push(`기존 수역 유지 · 접점과 물 깊이를 검사하세요 · ${touching.map(row=>row.id).join(', ')}`);
  return {map:draft,zOffset:offset,warnings,rect};
}

function triangleSlope([a,b,c]) {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  return Math.atan2(Math.hypot(y*w-z*v,z*u-x*w),Math.abs(x*v-y*u))*180/Math.PI;
}

function distanceToWet(x,y,z,polygon) {
  let min=Infinity;
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],dx=b[0]-a[0],dy=b[1]-a[1];
    const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
    min=Math.min(min,(x-a[0]-t*dx)**2+(y-a[1]-t*dy)**2+(z-a[2])**2);
  }
  return min;
}

/** Material-only draft built from the same exact wet polygons and fan
 * triangles as terrain rendering and the common validator. */
export function autoSurface(map,{rect,scope='all',protection='manual',slopeDegrees=31,shoreMeters=1.6,
  transitionDegrees=6,seed=0,packet,catalog={},profileAt,additionalWetPolygons=[]}={}) {
  if(!['all','selection','exterior'].includes(scope)||!['manual','initial','replace'].includes(protection)||
      !finite(slopeDegrees)||slopeDegrees<5||slopeDegrees>80||!finite(shoreMeters)||shoreMeters<0||shoreMeters>32||
      !finite(transitionDegrees)||transitionDegrees<0||transitionDegrees>20||!Number.isInteger(seed))
    throw Error('재질 보호, 경사, 수변 폭 또는 Seed 값을 확인하세요.');
  const geometry=cteWaterGeometry(map),{width,height,origin,cellMeters:m}=geometry.grid;
  if(scope==='selection')validRect(geometry.grid,rect);
  const result=structuredClone(map),materials=result.terrain.materials;
  const counts={grass:0,dirt:0,rock:0,path:0};
  const baseline=GROUND_MATERIALS.includes(map.authoring?.initialMaterial)?map.authoring.initialMaterial:'grass';
  const play=map.playBounds??[origin[0],origin[1],origin[0]+m*width,origin[1]+m*height];
  const wetCells=new Map();
  const waters=(packet?.editorWaters??(map.water.length?buildCtePacket(map,catalog,{draft:true}).editorWaters:new Map()));
  function addWet(cell,poly) {
    if(!wetCells.has(cell))wetCells.set(cell,[]);
    wetCells.get(cell).push(poly);
  }
  for(const region of waters.values())for(const [half,poly] of region.wetFaces)addWet(half>>1,poly);
  for(const {cell,polygon} of additionalWetPolygons)addWet(cell,polygon);
  const sampleZ=(a,b)=>{
    const triangle=geometry.cells[indexOf(width,a,b)][0];
    return (triangle[0][2]+triangle[2][2])/2;
  };
  const wavelength=Math.max(3,4*m);
  let changed=0,protectedCount=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=geometry.cell(x,y);
    if(i<0||scope==='selection'&&!contains(rect,x,y))continue;
    const [wx,wy]=geometry.xy(x,y);
    if(scope==='exterior'&&wx<play[2]-EPS&&wy<play[3]-EPS&&wx+m>play[0]+EPS&&wy+m>play[1]+EPS)continue;
    const current=materials[i];
    const previousVisual=visualMaterialAt(result.terrain,i);
    if((protection!=='replace'&&(current!==baseline||previousVisual!==current))||(protection==='manual'&&current==='path')){
      counts[current]++;protectedCount++;continue;
    }
    const z=sampleZ(x,y),worldX=wx+m*.5,worldY=wy+m*.5;
    const profile=profileAt?.(worldX,worldY,z);
    const localShore=profile?.shoreMeters??shoreMeters;
    const nearby=wetCells.size?Math.ceil(localShore*1.16/m)+1:0;
    const jitter=.5+.5*terrainNoise(seed,worldX/wavelength,worldY/wavelength);
    const angle=Math.max(...geometry.cells[i].map(triangleSlope));
    const surrounding=[[x-1,y,'y',x,y],[x+1,y,'y',x+1,y],[x,y-1,'x',x,y],[x,y+1,'x',x,y+1]];
    const relief=surrounding.filter(([a,b,axis,u,v])=>geometry.cell(a,b)>=0&&!geometry.edges.has(`cliff:${axis}:${u}:${v}`))
      .map(([a,b])=>sampleZ(a,b));
    const ridge=relief.length>=2&&z-relief.reduce((sum,v)=>sum+v,0)/relief.length>m*.2;
    const slope=(profile?.slopeDegrees??slopeDegrees)+(profile?.transitionDegrees??transitionDegrees)*(jitter-.5);
    let near=Infinity;
    if(!wetCells.has(i)&&nearby&&angle<slope+8)for(let b=Math.max(0,y-nearby);b<=Math.min(height-1,y+nearby);b++)
      for(let a=Math.max(0,x-nearby);a<=Math.min(width-1,x+nearby);a++)
        for(const polygon of wetCells.get(indexOf(width,a,b))??[])
          near=Math.min(near,distanceToWet(worldX,worldY,z,polygon));
    const shore=localShore*(.86+jitter*.28);
    const material=wetCells.has(i)||near<shore**2&&angle<slope+8?'dirt':angle>=slope||ridge&&angle>=slope*.66?'rock':'grass';
    paintTerrainCell(result.terrain,i,material);
    counts[material]++;
    if(previousVisual!==material)changed++;
  }
  return {map:result,counts,changed,protected:protectedCount};
}
