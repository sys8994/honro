import {furnishEnvironment} from './environment-layout.mjs';
import {paintTerrainCell,visualMaterialAt} from '../src/cte/environment-catalog.mjs';
import {applyCteHydrology,buildCtePacket,cteBounds,cteRevisionPayload,cteVolumeRegions,serializeCteMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {vegetationProfile} from '../src/cte/vegetation.mjs';
import {createMap} from './terrain-edit.mjs';
import {addTerrainKits,regenerateTerrainKits} from './terrain-kit.mjs';
import {fbm,seedOf} from './landform-presets.mjs';
import {composeTerrain,composeChannels,paintComposedRock} from './landform-compose.mjs';
import {generateTerrainPresetPlan} from './terrain-preset.mjs';
import {draftTerrain,draftAnchorCandidates,inspectDraftAnchor} from './map-draft-terrain.mjs';
import {draftWater,seedDraftWater,assessDraftWater} from './map-draft-water.mjs';
import {draftRoutes,assessDraftRoutes,assessForbiddenRoute} from './map-draft-routes.mjs';
import {draftSurface,draftScatter} from './map-draft-ecology.mjs';
import {MAP_DRAFT_LAYERS,distanceToLine,draftSeed,normalizeMapDraftPlan,shapeDistance} from './map-draft-plan.mjs';

const EPS=1e-6;
const CHUNK=8;
const same=(a,b)=>serializeCteMap(a)===serializeCteMap(b);
const point=(x,y)=>({x,y});
const center=r=>[(r[0]+r[2])/2,(r[1]+r[3])/2];
const border=(x,y,r)=>Math.min(x-r[0],r[2]-x,y-r[1],r[3]-y);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const asAnchors=rows=>Array.isArray(rows)?Object.fromEntries(rows.map(row=>[row.id,row])):rows??{};
const status=entry=>entry?.status??(entry?.ok===true?'pass':entry?.ok===false?'fail':'pending');
const hardPass=receipt=>receipt.diagnostics.every(row=>!row.hard||status(row)==='pass');

function digest(value){
  // A compact deterministic fingerprint for authoring ownership and preview identity.
  const text=serializeCteMap(value);
  return draftSeed(0,text).toString(16).padStart(8,'0');
}

export async function mapDraftPacketRevision(packet){
  if(!packet||!globalThis.crypto?.subtle)return;
  const data=new TextEncoder().encode(serializeCteMap(cteRevisionPayload(packet)));
  const bytes=await globalThis.crypto.subtle.digest('SHA-256',data);
  return 'cte1-'+Array.from(new Uint8Array(bytes,0,8),n=>n.toString(16).padStart(2,'0')).join('');
}

function note(report,kind,id,hard,result,message,extra){
  report.diagnostics.push({kind,id,hard,status:result,message,...extra});
}

function blankReceipt(plan,catalog){
  return {generatorVersion:plan.generatorVersion,seed:plan.seed,planHash:digest(plan),
    catalogHash:digest(catalog),stages:{},diagnostics:[],ok:false};
}

function terrainFacts(map){
  const z=[...map.terrain.heights].sort((a,b)=>a-b);
  const at=p=>z[Math.round(p*(z.length-1))];
  return {min:z[0],max:z.at(-1),p05:at(.05),p50:at(.5),p95:at(.95),cliffs:map.terrain.cliffEdges.length};
}

function shapeCenter(shape){
  if(shape.rect)return center(shape.rect);
  if(shape.circle)return shape.circle.center;
  return [0,1].map(i=>shape.polygon.reduce((sum,p)=>sum+p[i],0)/shape.polygon.length);
}

/** For each requested layer, prefer the authored footprint and the actual selected route. */
export function draftProtection(plan,{anchors=[],routes=[],map,owns=row=>row.generatedBy===plan.generatorVersion}={}){
  const areas=[...plan.protectedAreas,...plan.features.filter(f=>f.kind==='keep-out'&&f.shape)];
  const resolved=asAnchors(anchors);
  const sites=plan.anchors.flatMap(row=>{
    const p=resolved[row.id];
    const where=p&&Number.isFinite(p.x)?[p.x,p.y]:row.xy;
    return where?[{where,radius:Math.max(row.siteRadius??0,row.radius??.28)+.45}]:[];
  });
  const paths=routes.flatMap(({width,points,path,waypoints,parts})=>
    (parts??[points??path??waypoints]).flatMap(line=>line?.length>1?
      [{line:line.map(p=>Array.isArray(p)?p:[p.x,p.y]),width:width??2.5}]:[]));
  const fixed=map?.entities.filter(row=>!owns(row))??[];
  const structures=map?.structures.filter(row=>row.start&&row.end)??[];
  return (x,y,layer='terrain')=>{
    for(const area of areas){
      const blocked=area.kind==='keep-out'&&!area.layers||
        area.layers?.includes(layer)||
        (layer==='terrain'&&(area.noTerrain??area.terrain))||
        (layer==='materials'&&(area.noMaterial??area.noTerrain))||
        (layer==='water'&&(area.dry??area.noWater))||
        (layer==='scatter'&&(area.noScatter??true));
      if(blocked&&shapeDistance(area.shape,x,y)>=-EPS)return true;
    }
    if(layer==='scatter'||map&&['terrain','materials'].includes(layer)){
      if(sites.some(({where:[a,b],radius})=>Math.hypot(x-a,y-b)<=radius))return true;
      if(layer!=='materials'&&paths.some(({line,width})=>distanceToLine(line,x,y)<=width/2+.7))return true;
      if(map?.fences?.some(row=>distanceToLine(row.points,x,y)<1.25))return true;
      if(fixed.some(row=>Math.hypot(x-row.x,y-row.y)<Math.max(.9,(row.scale??1)*(row.radius??1))))return true;
      if(structures.some(row=>distanceToLine([row.start,row.end],x,y)<=row.width/2+1))return true;
    }
    return false;
  };
}

function anchorAt(packet,anchor,x,y){
  const movement=packet.editorSupportMovement??packet.editorMovement;
  const site=inspectDraftAnchor(packet,{x,y},{...anchor,dry:anchor.dry!==false});
  const floor=site.valid&&movement.surfaceAt(x,y,Infinity,site.surfaceId);
  return {...site,depth:floor?movement.waterDepth(floor):null,slope:site.maxSlopeMeasured,reason:site.issue};
}

function resolveAnchors(plan,packet,proposed,{search=false}={}){
  const hints=asAnchors(proposed);
  return plan.anchors.map(anchor=>{
    const prior=hints[anchor.id],origin=anchor.xy??shapeCenter(anchor.shape);
    const preferred=Number.isFinite(prior?.x)&&Number.isFinite(prior?.y)?[prior.x,prior.y]:origin;
    const attempt=anchorAt(packet,anchor,...preferred);
    let result=attempt;
    if(attempt.reason&&search){
      for(const {x,y} of draftAnchorCandidates(anchor,plan.playBounds)){
        if(x===preferred[0]&&y===preferred[1])continue;
        const candidate=anchorAt(packet,anchor,x,y);
        if(!candidate.reason){result=candidate;break;}
      }
    }
    return {...prior,id:anchor.id,...result,xy:origin,ok:!result.reason,
      moved:result.x===undefined?null:Math.hypot(result.x-origin[0],result.y-origin[1])};
  });
}

function addPlannedRows(map,plan,anchors,report){
  const resolved=asAnchors(anchors);
  for(const row of plan.entities){
    const {anchor,xy,...data}=row,p=resolved[anchor];
    const pos=anchor&&p?.ok?[p.x,p.y]:!anchor?(xy??[row.x,row.y]):null;
    if(!pos||!pos.every(Number.isFinite)){
      note(report,'entity',row.id,true,'fail','명시 배치가 유효한 XY 또는 앵커를 요구합니다.');
      continue;
    }
    map.entities.push({...data,x:pos[0],y:pos[1],surfaceId:row.surfaceId??p?.surfaceId??map.terrain.surfaceId});
  }
  for(const a of plan.anchors){
    const p=resolved[a.id];
    if(!p?.ok)continue;
    const r=Math.max(.25,Math.min(a.siteRadius??1,p.x-map.grid.origin[0],p.y-map.grid.origin[1]));
    const [, ,right,bottom]=cteBounds(map).terrainBounds;
    map.locations.push({id:'draft-anchor-'+a.id,name:a.name??a.id,
      note:[a.note,`XY ${p.x.toFixed(2)}, ${p.y.toFixed(2)} · Z ${p.z.toFixed(2)} m · ${p.surfaceId}`].filter(Boolean).join('\n'),
      rect:{x:Math.max(map.grid.origin[0],p.x-r),y:Math.max(map.grid.origin[1],p.y-r),
        width:Math.min(r*2,right-Math.max(map.grid.origin[0],p.x-r)),
        height:Math.min(r*2,bottom-Math.max(map.grid.origin[1],p.y-r))}});
  }
  for(const row of plan.locations){
    const p=resolved[row.anchor],r=row.radius??1;
    map.locations.push({id:row.id,name:row.name??row.id,note:row.note??'',
      rect:row.rect??(p?.ok?{x:p.x-r,y:p.y-r,width:r*2,height:r*2}:undefined)});
  }
}

function assertionResult(map,plan,packet,report,constraint,context){
  const {kind,ref,from,to}=constraint;
  const row=list=>list?.find(item=>item.id===ref);
  if(kind==='anchorValid'||kind==='anchorDry'||kind==='drySite'){
    const anchor=row(report.anchors);
    return anchor?{ok:anchor.ok&&(kind==='anchorValid'||!anchor.wet&&anchor.depth<=EPS),xy:anchor.xy}:
      {ok:false,message:'거점 ID를 찾을 수 없습니다.'};
  }
  if(kind==='routeConnected'){
    const route=row(report.routes);
    return {ok:route?.connected??route?.ok??false,xy:route?.points?.[0]};
  }
  if(kind==='outletConnected'){
    const outlet=row(report.water?.outlets);
    return {ok:outlet?.ok??outlet?.connected??false,xy:outlet?.xy};
  }
  if(kind==='protectedUnchanged')return {ok:context.protection?context.protection.ok:undefined,
    message:context.protection?'보호 영역 변경 검사':'비교 원본을 제공해야 보호 영역 변경을 평가합니다.'};
  if(kind==='noPath'||kind==='routeBlocked')
    return assessForbiddenRoute(map,plan,packet,asAnchors(report.anchors),constraint);
  if(kind==='lineOfSight'){
    const anchors=asAnchors(report.anchors),a=anchors[from],b=anchors[to];
    if(!a?.ok||!b?.ok)return {ok:false,message:'사선의 양쪽 거점이 유효하지 않습니다.'};
    if(!context.collision)context.collision=buildWorldCollision(packet);
    const start={x:a.x,y:a.y,z:a.z+(constraint.eyeHeight??1.2)};
    const end={x:b.x,y:b.y,z:b.z+(constraint.targetHeight??1.2)};
    const range=Math.hypot(end.x-start.x,end.y-start.y,end.z-start.z);
    const hit=context.collision.sweep(start,end,0,face=>face.kind!=='water');
    return {ok:(!hit||hit.t>=1-EPS)&&(!constraint.maxDistance||range<=constraint.maxDistance),range,hit:hit?.id};
  }
  return {message:'현재 생성기의 기하 검사 범위를 벗어난 조건입니다.'};
}

function finishAssessment(map,plan,packet,report,{anchors,routes,protection}={}){
  report.terrain={...report.terrain,...terrainFacts(map)};
  report.anchors=resolveAnchors(plan,packet,anchors);
  report.water=assessDraftWater(map,plan,packet);
  report.routes=assessDraftRoutes(map,plan,packet,asAnchors(report.anchors),routes);
  report.protection=protection??null;
  for(const a of report.anchors){
    if(!a.ok)note(report,'anchor',a.id,plan.anchors.find(row=>row.id===a.id)?.required!==false,'fail',a.reason,{xy:a.xy});
  }
  for(const r of report.routes){
    if(!(r.connected??r.ok))note(report,'route',r.id,plan.routes.find(row=>row.id===r.id)?.required!==false,
      'fail',r.message??r.reason??'실제 지지면에서 전체 경로가 연결되지 않습니다.',{xy:r.points?.[0]});
  }
  for(const w of report.water?.diagnostics??[])if(!report.diagnostics.some(d=>d.id===w.id&&d.message===w.message))
    report.diagnostics.push({hard:false,status:'fail',...w});
  for(const issue of packet.diagnostics??[]){
    const entity=map.entities.find(row=>row.id===issue.id);
    const xy=issue.xy??(entity&&[entity.x,entity.y]);
    note(report,issue.kind,issue.id,true,'fail',issue.message,xy?{xy}:undefined);
  }
  const context={protection};
  for(const constraint of plan.constraints){
    const result=assertionResult(map,plan,packet,report,constraint,context)??{};
    const {ok,message,status:verdict,...extra}=result;
    note(report,constraint.kind,constraint.ref??constraint.id??constraint.kind,constraint.hard!==false,
      ok===undefined?(verdict??'pending'):ok?'pass':'fail',message??constraint.kind,extra);
  }
  if(protection&&!protection.ok)note(report,'protection','protected-area',true,'fail','보호 영역이나 선택 밖의 원천에 영향이 있습니다.',protection);
  report.ok=hardPass(report);
  if(report.ok)report.packetFingerprint=digest(cteRevisionPayload(packet));
  return report;
}

function runStage(report,name,callback){
  const start=performance.now();
  try{return callback();}
  catch(error){note(report,'generation',name,true,'fail',error.message);}
  finally{report.stages[name]=Math.round((performance.now()-start)*100)/100;}
}

// Report actual compiler measurements, including hand edits, rather than
// estimating costs from the rectangular footprint alone.
function regionFacts(map,packet){
  const stats=packet.cte.volumeRegions??[packet.cte.volumeRegion];
  return cteVolumeRegions(map).map(({id,cells,layers,ops})=>({
    id,cells,layers,strokes:ops.length,...stats.find(row=>row?.id===id)
  }));
}

// Worldcraft uses the existing MapPlan dialog and its transaction. There is no
// route solving, stand-site repair, or gameplay assessment for a terrain draft.
function worldcraftDraft(map,plan,catalog,report){
  const {grid,seed,worldcraft:spec}=plan;
  const comp={...spec,seed,worldcraft:true};
  const {width,cellMeters:m,origin:[ox,oy]}=grid;
  const protect=draftProtection(plan);
  draftTerrain(map,plan,report,{catalog,protectedAt:protect});
  if(!hardPass(report))throw Error(report.diagnostics.map(d=>d.message).join(' · '));
  if(map.terrain.splitVertices.length||map.terrain.cliffEdges.length)
    throw Error('Worldcraft · 명시 절벽 팬은 조합 후 편집하세요.');
  const base=map.terrain.heights;
  const result=composeTerrain({grid,base,playBounds:plan.playBounds,composition:comp});
  report.compose=result.report;
  map.terrain.heights=result.heights.map((z,i)=>protect(ox+i%(width+1)*m,oy+Math.floor(i/(width+1))*m,'terrain')?base[i]:z);
  for(const row of comp.voids??[]){
    for(let i=0;i<map.terrain.voidMask.length;i++){
      const x=ox+(i%width+.5)*m,y=oy+(Math.floor(i/width)+.5)*m;
      if(shapeDistance(row.shape,x,y)>=0&&!protect(x,y,'terrain'))map.terrain.voidMask[i]=true;
    }
  }
  map=composeChannels(map,comp,result);
  for(const water of map.water)for(const [i,j] of water.cells){
    if(protect(ox+(i+.5)*m,oy+(j+.5)*m,'water'))throw Error('Worldcraft · 물길이 건조 보호 영역과 겹칩니다. '+water.id);
  }
  map.structures=structuredClone(comp.structures??[]);
  addPlannedRows(map,plan,[],report);
  if(!hardPass(report))throw Error(report.diagnostics.map(d=>d.message).join(' · '));
  const preserve=(x,y,layer)=>protect(x,y,layer)||(spec.keep??[]).some(row=>shapeDistance(row.shape,x,y)>=0);
  const keep=(x,y)=>preserve(x,y,'materials');
  map=draftSurface(map,plan,{catalog,protectedAt:keep,paths:result.paths,report});
  report.rockCells=paintComposedRock(map,comp,result,keep);
  let volumes,bodies;
  if(comp.kits?.length){
    // Reserve every X3 footprint and its untouched rim before scatter.
    // Only heightfield cells outside this exclusion are candidates, so do
    // not remesh the rocks on each vegetation pass. Compile the whole
    // combined HMAP strictly once all actual root locks are known.
    const assembled=addTerrainKits(map,comp,preserve);
    map.terrain.materials=assembled.map.terrain.materials;
    volumes=assembled.map.terrain.volumeSculpt;
    bodies=assembled.map.terrainBodies;
    report.bodies=assembled.bodies;
    report.regions=assembled.regions;
    report.ports=assembled.ports;
    // Continue each rock bed past its rectangular X3 sampling boundary.
    // Only the fresh draft paints this apron. Edits on a saved HMAP leave
    // all neighbouring material choices alone.
    if(comp.apron)for(const {id,cells:[a,b,c,d]} of report.regions){
      const salt=seedOf(seed,id);
      for(let j=Math.max(0,b-7);j<Math.min(grid.height,d+7);j++)for(let i=Math.max(0,a-7);i<Math.min(width,c+7);i++){
        const k=j*width+i,x=ox+(i+.5)*m,y=oy+(j+.5)*m;
        const dist=Math.hypot(Math.max(a-i,i-c+1,0),Math.max(b-j,j-d+1,0));
        if(!dist||dist>3.6+fbm(salt,x,y,6)*4.8||keep(x,y)||map.terrain.voidMask[k]||
          report.regions.some(({cells:[l,t,r,b]})=>i>=l&&j>=t&&i<r&&j<b)||
          map.terrain.materials[k]==='path'||map.terrain.visualMaterials?.[k])continue;
        paintTerrainCell(map.terrain,k,comp.apron);
      }
    }
  }
  let protectedAt=draftProtection(plan,{map});
  const reserve=(x,y,layer)=>protectedAt(x,y,layer)||
    report.bodies?.some(({mode,bounds:[l,t,r,b]})=>mode==='embed'&&x>=l&&x<=r&&y>=t&&y<=b)||
    (report.regions??[]).some(({cells:[l,t,r,b]})=>
    x>=ox+(l-1)*m-1.35&&x<=ox+(r+1)*m+1.35&&y>=oy+(t-1)*m-1.35&&y<=oy+(b+1)*m+1.35);
  report.environment=furnishEnvironment(map,catalog,{plan,paths:result.paths,reserved:reserve,bridges:true});
  protectedAt=draftProtection(plan,{map});
  map=draftScatter(map,plan,{catalog,protectedAt:reserve,paths:result.paths,report});
  if(volumes)map.terrain.volumeSculpt=volumes;
  if(bodies)map.terrainBodies=bodies;
  const packet=buildCtePacket(map,catalog);
  report.regions=regionFacts(map,packet);
  report.terrain.composed=terrainFacts(map);
  report.ok=true;
  recordDraft(map,plan,report);
  return {map,packet,receipt:report};
}

function newDraft(plan,catalog,{onStage}={}){
  const report=blankReceipt(plan,catalog), cache={};
  const {grid,tileset,title,mapId,terrain}=plan;
  let map=createMap({...grid,surfaceSeed:plan.seed,id:mapId,title,tileset,initialHeight:terrain.base,
    ...(plan.water.length?{hydrology:{mode:'auto',autoBasins:true,flowVersion:2}}:{})});
  map.grid.origin=[...grid.origin];
  map.playBounds=[...plan.playBounds];
  if(plan.cameraBounds)map.environment.cameraBounds=[...plan.cameraBounds];
  if(plan.look)map.environment.look=plan.look;
  if(plan.worldcraft)return worldcraftDraft(map,plan,catalog,report);
  const initial=map.terrain.heights.slice();
  const stage=(name,work)=>{onStage?.(name);return runStage(report,name,work);};
  const protection=draftProtection(plan);
  const compile=()=>buildCtePacket(map,catalog,{draft:true,cache});
  const hints=stage('terrain',()=>draftTerrain(map,plan,report,{protectedAt:protection,catalog}))??[];
  map=stage('water',()=>draftWater(map,plan,report,{protectedAt:protection}))??map;
  const first=stage('support',compile);
  const anchors=first?resolveAnchors(plan,first,hints,{search:true}):[];
  map=stage('routes',()=>draftRoutes(map,plan,report,{catalog,anchors:asAnchors(anchors),protectedAt:protection,packet:first}))??map;
  if(map.water.length)map=stage('resolveWater',()=>applyCteHydrology(map,{cache}))??map;
  const paths=report.routes??[];
  addPlannedRows(map,plan,anchors,report);
  const protectedAt=draftProtection(plan,{anchors,routes:paths,map});
  const ecology={catalog,protectedAt,paths,report};
  map=stage('materials',()=>draftSurface(map,plan,ecology))??map;
  report.environment=stage('environment',()=>furnishEnvironment(map,catalog,{plan,anchors,paths,reserved:protectedAt,bridges:true}));
  ecology.protectedAt=draftProtection(plan,{anchors,routes:paths,map});
  map=stage('scatter',()=>draftScatter(map,plan,ecology))??map;
  let protectedVertices=0,firstChanged;
  const [x,y]=grid.origin,m=grid.cellMeters;
  for(let i=0;i<initial.length;i++){
    if(Math.abs(initial[i]-map.terrain.heights[i])<=EPS)continue;
    const p=[x+i%(grid.width+1)*m,y+Math.floor(i/(grid.width+1))*m];
    if(protection(...p,'terrain')){protectedVertices++;firstChanged??=p;}
  }
  const compiled=stage('assessment',compile);
  if(compiled)stage('checks',()=>finishAssessment(map,plan,compiled,report,{anchors,routes:paths,
    protection:{ok:protectedVertices===0,protectedVertices,...(firstChanged?{xy:firstChanged}:{})}}));
  const packet=report.ok?stage('strict',()=>buildCtePacket(map,catalog)):undefined;
  report.ok=Boolean(packet)&&hardPass(report);
  recordDraft(map,plan,report);
  return {map,receipt:report,packet,previewPacket:compiled};
}

function chunkHashes(map){
  const {width:w,height:h}=map.grid,{heights,materials,voidMask,cliffEdges,splitVertices}=map.terrain;
  const byChunk=new Map();
  for(const [kind,rows] of [['edge',cliffEdges],['split',splitVertices]])for(const row of rows){
    // A vertex on a boundary participates in the fans of both adjacent chunks.
    for(const x of new Set([Math.floor(row.x/CHUNK),Math.floor(Math.max(0,row.x-1)/CHUNK)]))
      for(const y of new Set([Math.floor(row.y/CHUNK),Math.floor(Math.max(0,row.y-1)/CHUNK)])){
        const key=x+','+y;
        if(!byChunk.has(key))byChunk.set(key,[]);
        byChunk.get(key).push([kind,row]);
      }
  }
  const chunks={};
  for(let y=0;y<h;y+=CHUNK)for(let x=0;x<w;x+=CHUNK){
    const right=Math.min(w,x+CHUNK),bottom=Math.min(h,y+CHUNK);
    const z=[],surfaces=[];
    for(let b=y;b<=bottom;b++){
      z.push(heights.slice(b*(w+1)+x,b*(w+1)+right+1));
      if(b<bottom)surfaces.push([Array.from({length:right-x},(_,i)=>visualMaterialAt(map.terrain,b*w+x+i)),voidMask.slice(b*w+x,b*w+right)]);
    }
    const key=x/CHUNK+','+y/CHUNK;
    chunks[key]={terrain:digest([z,surfaces.map(row=>row[1]),byChunk.get(key)??[]]),materials:digest(surfaces.map(row=>row[0]))};
  }
  return chunks;
}

function recordDraft(map,plan,receipt,{previous,dirty}={}){
  const chunks=chunkHashes(map);
  for(const key of Object.keys(chunks))for(const layer of ['terrain','materials'])
    if(dirty?.[layer].has(key))chunks[key][layer]=previous.chunks[key]?.[layer]??null;
  const generated={};
  for(const row of [...map.entities,...map.water]){
    if(!previous){
      if(row.generatedBy===plan.generatorVersion||map.water.includes(row))generated[row.id]=digest(row);
    }else if(Object.hasOwn(previous.generated??{},row.id))generated[row.id]=previous.generated[row.id];
  }
  map.authoring={...map.authoring,draft:{plan,planHash:receipt.planHash,catalogHash:receipt.catalogHash,chunks,
    anchors:receipt.anchors??[],routes:(receipt.routes??[]).map(({id,width,points,parts,earthwork,paintedCells})=>
      ({id,width,points,parts,earthwork,paintedCells})),generated}};
  return generated;
}

function rectForSelection(grid,selection){
  if(!selection)return [grid.origin[0],grid.origin[1],grid.origin[0]+grid.width*grid.cellMeters,
    grid.origin[1]+grid.height*grid.cellMeters];
  const {x,y,width,height}=selection,{origin:[a,b],cellMeters:m}=grid;
  if(![x,y,width,height].every(Number.isInteger)||x<0||y<0||width<1||height<1||
    x+width>grid.width||y+height>grid.height)throw Error('국소 생성 영역이 지도를 벗어났습니다.');
  return [a+x*m,b+y*m,a+(x+width)*m,b+(y+height)*m];
}

function waterOutside(packet,canWrite){
  const triangles=[];
  for(const face of packet.collision.surfaces){
    if(face.kind!=='water')continue;
    for(let j=0;j<face.points.length;j+=9){
      const v=face.points.slice(j,j+9);
      if(![0,3,6].every(i=>canWrite(v[i],v[i+1],'water')))triangles.push(v.map(n=>Math.round(n*1e6)).join(','));
    }
  }
  return triangles.sort();
}

function localized(plan,catalog,{base,selection,region,layers=MAP_DRAFT_LAYERS,onStage,reserveScatter}){
  const report=blankReceipt(plan,catalog),previous=base.authoring?.draft;
  if(!Array.isArray(layers)||!layers.length||layers.some(layer=>!MAP_DRAFT_LAYERS.includes(layer)))
    throw Error('갱신할 생성 계층을 선택하세요.');
  if(base.mapId!==plan.mapId||!same(base.grid,plan.grid))throw Error('국소 생성은 같은 지도 ID, 월드 원점 및 격자를 사용해야 합니다.');
  const map=structuredClone(base);
  if(!previous?.chunks){
    note(report,'protection','source',true,'fail','이 지도에는 생성 소유권이 없습니다. 기존 지도는 에디터 편집 도구로 수정할 수 있습니다.');
    return {map,receipt:report};
  }
  const grid=map.grid,{width:w,cellMeters:m,origin:[ox,oy]}=grid;
  const scope=rectForSelection(grid,selection),startChunks=chunkHashes(base);
  const selectedRegion=region===undefined?null:plan.regions.find(row=>row.id===region);
  if(region!==undefined&&!selectedRegion)throw Error('국소 생성에 사용할 계획 지역을 찾을 수 없습니다.');
  const domainDistance=(x,y)=>Math.min(border(x,y,scope),selectedRegion?
    shapeDistance(selectedRegion.shape,x,y):Infinity);
  const dirty={terrain:new Set(),materials:new Set()};
  for(const [key,chunk] of Object.entries(startChunks))
    for(const layer of ['terrain','materials'])if(chunk[layer]!==previous.chunks[key]?.[layer])dirty[layer].add(key);
  const saved=previous.generated??{};
  const owned=row=>saved[row.id]===digest(row);
  const protection=draftProtection({ ...plan,anchors:previous.plan.anchors,protectedAreas:[...previous.plan.protectedAreas,...plan.protectedAreas]},
    {map,owns:owned,anchors:previous.anchors,routes:previous.routes});
  const retainedSupports=base.entities.filter(row=>!layers.includes('scatter')||!row.generatedBy||!owned(row)||
    domainDistance(row.x,row.y)<-EPS||protection(row.x,row.y,'scatter')).map(row=>{
    const profile=vegetationProfile(row.asset),prop=catalog[row.asset],scale=row.scale??1;
    const radius=row.radius??(prop?Math.max(prop.rx/40,prop.ry/27.5)*scale:.36);
    const contact=profile?Math.min(radius,profile.contactRadius*scale):radius;
    return {x:row.x,y:row.y,reach:contact+m*Math.SQRT2};
  }).filter(({x,y,reach})=>domainDistance(x,y)>=-reach);
  const canWrite=(x,y,layer)=>{
    if(domainDistance(x,y)<-EPS||protection(x,y,layer))return false;
    if(layer==='scatter'&&plan.ecology?.playBoundsOnly&&border(x,y,map.playBounds)<-EPS)return false;
    const c=Math.floor((x-ox)/m),r=Math.floor((y-oy)/m);
    if(layer!=='terrain'&&layer!=='materials')return true;
    if(retainedSupports.some(row=>(x-row.x)**2+(y-row.y)**2<row.reach**2))return false;
    for(const a of new Set([c,c-Number(layer==='terrain'&&Math.abs((x-ox)/m-c)<EPS)]))
      for(const b of new Set([r,r-Number(layer==='terrain'&&Math.abs((y-oy)/m-r)<EPS)])){
        if(dirty[layer].has(Math.floor(a/CHUNK)+','+Math.floor(b/CHUNK)))return false;
      }
    return true;
  };
  const generated=new Map(),stage=(name,work)=>{onStage?.(name);return runStage(report,name,work);};
  const counts={vertices:0,materials:0,water:0,scatterRemoved:0,scatterAdded:0};
  const needsTerrain=layers.includes('terrain');
  let seedMap;
  if(needsTerrain){
    // Use the same global field as the original recipe, then merge only the
    // requested interior. Expensive scatter and route search stay local/unchanged.
    seedMap=stage('regionalField',()=>{
      const seed=createMap({...grid,id:plan.mapId,tileset:plan.tileset,initialHeight:plan.terrain.base});
      seed.grid.origin=[...grid.origin];
      seed.playBounds=map.playBounds;
      const terrainPlan={...plan,anchors:[]};
      draftTerrain(seed,terrainPlan,report,{catalog});
      return seed;
    });
  }
  if(seedMap&&layers.includes('terrain')){
    const v=(index)=>[ox+(index%(w+1))*m,oy+Math.floor(index/(w+1))*m];
    const edgeAt=(row)=>[ox+row.x*m,oy+row.y*m];
    const allowFan=row=>{
      const [x,y]=edgeAt(row);
      return domainDistance(x,y)>2*m&&[[-1,-1],[1,-1],[1,1],[-1,1],[0,0]].every(([a,b])=>canWrite(x+a*m,y+b*m,'terrain'));
    };
    const merging=(key)=>[...map.terrain[key].filter(row=>!allowFan(row)),...seedMap.terrain[key].filter(allowFan)];
    for(const key of ['cliffEdges','splitVertices'])map.terrain[key]=merging(key);
    const fixedVertices=new Set(map.terrain.splitVertices.filter(row=>!allowFan(row)).map(row=>row.x+','+row.y));
    const before=map.terrain.heights;
    map.terrain.heights=before.map((z,i)=>{
      const [x,y]=v(i),distance=domainDistance(x,y);
      if(distance<=EPS||!canWrite(x,y,'terrain')||fixedVertices.has((i%(w+1))+','+Math.floor(i/(w+1))))return z;
      const weight=smooth(distance/Math.max(3,2*m));
      const next=Math.round((z+weight*(seedMap.terrain.heights[i]-z))*1e6)/1e6;
      if(Math.abs(z-next)>EPS)counts.vertices++;
      return next;
    });
  }
  const waterInScope=row=>row.cells?.every(([a,b])=>canWrite(ox+(a+.5)*m,oy+(b+.5)*m,'water'));
  const beforePacket=base.water.length||plan.water.length&&layers.includes('water')?
    stage('originalSupport',()=>buildCtePacket(base,catalog,{draft:true})):null;
  if(layers.includes('water')){
    const component=(plan.water??[]).filter(row=>canWrite(...row.seed,'water'));
    const eligibleIds=new Set(component.map(row=>row.id));
    const blocked=base.water.some(row=>eligibleIds.has(row.id)&&(!owned(row)||!waterInScope(row)));
    if(blocked)note(report,'protection','water',true,'fail','선택한 수역이 원본 편집분 또는 선택 밖과 이어져 있습니다.');
    else if(component.length){
      const dryPlan={...plan,water:component,outlets:plan.outlets.filter(row=>eligibleIds.has(row.from)&&(!row.to||eligibleIds.has(row.to)))};
      const next=stage('water',()=>seedDraftWater(map,dryPlan,report));
      const old=new Map(map.water.map(row=>[row.id,row]));
      const updated=next?.water.filter(row=>!same(row,old.get(row.id)))??[];
      const invalidChange=updated.some(row=>!waterInScope(row)||old.has(row.id)&&
        (!owned(old.get(row.id))||!waterInScope(old.get(row.id))));
      if(next&&!invalidChange){
        for(const row of updated)generated.set(row.id,digest(row));
        map.water=next.water;
        map.hydrology=next.hydrology;
        counts.water=updated.length;
      }else note(report,'protection','water',true,'fail','생성된 수역 또는 지형의 영향이 선택을 벗어납니다.');
    }
  }
  const options={catalog,paths:previous.routes,report,protectedAt:(x,y,layer)=>!canWrite(x,y,layer)||
    layer==='scatter'&&reserveScatter?.(x,y)};
  if(layers.includes('materials')){
    const previousMaterials=map.terrain.materials.map((_,i)=>visualMaterialAt(map.terrain,i));
    const painted=stage('materials',()=>draftSurface(map,plan,options));
    if(painted){
      map.terrain=painted.terrain;
      counts.materials=previousMaterials.filter((n,i)=>n!==visualMaterialAt(map.terrain,i)).length;
    }
  }
  if(layers.includes('scatter')){
    const kept=map.entities.filter(row=>!row.generatedBy||!owned(row)||!canWrite(row.x,row.y,'scatter'));
    counts.scatterRemoved=map.entities.length-kept.length;
    map.entities=kept;
    const beforeIds=new Set(kept.map(row=>row.id));
    stage('scatter',()=>draftScatter(map,plan,options));
    for(const row of map.entities){
      if(beforeIds.has(row.id))continue;
      counts.scatterAdded++;
      generated.set(row.id,digest(row));
    }
  }
  report.local={scope,...(region?{region}:{}),layers,counts,manualChunks:{terrain:dirty.terrain.size,materials:dirty.materials.size}};
  const compiled=stage('assessment',()=>buildCtePacket(map,catalog,{draft:true}));
  if(compiled){
    const waterChanged=beforePacket&&!same(waterOutside(beforePacket,canWrite),waterOutside(compiled,canWrite));
    const escaped=map.terrain.heights.findIndex((z,i)=>z!==base.terrain.heights[i]&&
      !canWrite(ox+i%(w+1)*m,oy+Math.floor(i/(w+1))*m,'terrain'));
    const protectedMaterials=map.terrain.materials.some((value,i)=>visualMaterialAt(map.terrain,i)!==visualMaterialAt(base.terrain,i)&&
      !canWrite(ox+(i%w+.5)*m,oy+(Math.floor(i/w)+.5)*m,'materials'));
    stage('checks',()=>finishAssessment(map,plan,compiled,report,{anchors:previous.anchors,routes:previous.routes,
      protection:{ok:escaped<0&&!protectedMaterials&&!waterChanged,waterChanged:Boolean(waterChanged)}}));
  }
  const packet=report.ok?stage('strict',()=>buildCtePacket(map,catalog)):undefined;
  report.ok=Boolean(packet)&&hardPass(report);
  if(report.ok){
    const ownedRows=recordDraft(map,plan,report,{previous,dirty});
    for(const [id,hash] of generated)ownedRows[id]=hash;
  }
  return {map,receipt:report,packet,previewPacket:compiled};
}

// The same explicit, additive preview drives both the palette and draft-edit.
export function previewDraftEnvironment(source,catalog){
  const map=structuredClone(source),{plan,anchors,routes:paths=[]}=map.authoring?.draft??{};
  const reserved=plan?draftProtection(plan,{anchors,routes:paths,map}):undefined;
  const environment=furnishEnvironment(map,catalog,{plan,anchors,paths,reserved});
  return {map,environment};
}

export function generateMapDraft(raw,catalog={},options={}){
  if(raw?.kind==='terrain-preset'){
    if(options.base)throw Error('지형 프리셋의 부분 재생성은 지원하지 않습니다. 새 지도에서 생성하세요.');
    const map=generateTerrainPresetPlan(raw),packet=buildCtePacket(map,catalog);
    const receipt={generatorVersion:raw.version,seed:raw.seed,planHash:digest(raw),ok:true,diagnostics:[],stages:{},kind:'terrain-preset'};
    return {map,packet,previewPacket:packet,receipt};
  }
  const plan=normalizeMapDraftPlan(raw);
  if(options.base&&(plan.worldcraft||options.base.authoring?.draft?.plan?.worldcraft)){
    const {base,selection,layers}=options;
    if(!selection||options.region!==undefined||layers?.length!==1||layers[0]!=='terrain')throw Error('Worldcraft · 키트만 선택 영역의 지형 계층으로 재생성하세요.');
    rectForSelection(base.grid,selection);
    const {map,ports}=regenerateTerrainKits(base,plan,selection);
    const packet=buildCtePacket(map,catalog),receipt=blankReceipt(plan,catalog);
    receipt.ports=ports;
    receipt.regions=regionFacts(map,packet);
    map.authoring.draft.planHash=receipt.planHash;
    receipt.ok=true;
    return {map,packet,receipt};
  }
  // A kit may have been stamped onto a historic height-only MapPlan.
  // Its old chunk hashes have no ownership information about the new rock.
  if(options.base&&(options.base.terrain.volumeSculpt||options.base.terrainBodies?.length))
    throw Error('직접 추가한 입체 지형은 기존 높이장 Plan으로 재생성할 수 없습니다. HMAP에서 직접 편집하세요.');
  return options.base?localized(plan,catalog,options):newDraft(plan,catalog,options);
}

export function assessMapDraft(map,raw=map.authoring?.draft?.plan,catalog={}){
  const plan=normalizeMapDraftPlan(raw),report=blankReceipt(plan,catalog);
  if(plan.worldcraft){
    if(plan.mapId!==map.mapId||!same(plan.grid,map.grid))throw Error('Worldcraft · HMAP과 기획의 지도 ID·격자를 확인하세요.');
    const packet=runStage(report,'strict',()=>buildCtePacket(map,catalog));
    report.ok=Boolean(packet);
    if(packet)report.regions=regionFacts(map,packet);
    return {map,packet,receipt:report};
  }
  const compiled=runStage(report,'assessment',()=>buildCtePacket(map,catalog,{draft:true}));
  const generated=map.authoring?.draft;
  if(compiled)runStage(report,'checks',()=>finishAssessment(map,plan,compiled,report,{
    anchors:generated?.anchors,routes:generated?.routes}));
  const packet=report.ok?runStage(report,'strict',()=>buildCtePacket(map,catalog)):undefined;
  report.ok=Boolean(packet)&&hardPass(report);
  return {map,receipt:report,packet};
}
