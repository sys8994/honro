// Stage remake through the composition pipeline (preset → composed draft → game edits).
// Usage: node topview/tools/compose-stage.mjs <stage> [--dry]
// Input:  topview/editable/cte/act1-XX/composition.json + pre-compose.final.hmap.json (the
//         pre-remake final; created from final.hmap.json on first run and kept as the base
//         for keep-zones, structures, authored rows, locations and rest).
// Output: final.hmap.json, compose.receipt.json. Campaign/rest bindings are re-validated.
import {readFile,writeFile,access} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {applyCteHydrology,buildCtePacket,serializeCteMap} from '../src/cte/map.mjs';
import {paintTerrainCell} from '../src/cte/environment-catalog.mjs';
import {resizeMap} from '../editor/terrain-edit.mjs';
import {composeTerrain,COMPOSE_VERSION} from '../editor/landform-compose.mjs';
import {shapeSigned} from '../editor/landform-presets.mjs';
import {terrainMetrics} from '../editor/terrain-metrics.mjs';
import {draftSurface,draftScatter} from '../editor/map-draft-ecology.mjs';
import {draftProtection} from '../editor/map-draft.mjs';
import {normalizeMapDraftPlan} from '../editor/map-draft-plan.mjs';
import {makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {makeRockProfile} from '../src/cte/rock-surface.mjs';

const root=new URL('../',import.meta.url);
const read=async u=>JSON.parse(await readFile(u,'utf8'));
const exists=u=>access(u).then(()=>true,()=>false);
const r2=v=>Math.round(v*100)/100;

function extendGrid(map,extend){
  // Add backdrop rows/columns outside the play area; play bounds stay in world space.
  for(const [side,meters] of Object.entries(extend??{})){
    const n=Math.round(meters/map.grid.cellMeters);if(!n)continue;
    const horizontal=side==='west'||side==='east';
    const anchor={north:'bottom-left',south:'top-left',west:'top-right',east:'top-left'}[side];
    map=resizeMap(map,map.grid.width+(horizontal?n:0),map.grid.height+(horizontal?0:n),anchor,
      {extend:{preset:'rolling',range:2,correlation:14,detail:20,seed:917}}).map;
  }
  return map;
}

function spireBody(spec,ground,seed){
  const half=[spec.radius,spec.radius*(spec.aspect??.8),spec.height/2];
  const center=[spec.center[0],spec.center[1],ground+spec.height/2-(spec.sink??1.2)];
  const b=makeTerrainBody(spec.id,center,half,{shape:'island',step:Math.max(.3,Math.min(...half)/7)});
  b.base={...b.base,seed:seed>>>0,variation:spec.variation??.75,features:[],artVersion:2};
  b.surfaceProfile=makeRockProfile(spec.profile??'vertical-joints',seed>>>0,b.step);
  return b;
}

export async function composeStage(stage,{dry=false}={}){
  const tag=String(stage).padStart(2,'0'),folder=new URL(`editable/cte/act1-${tag}/`,root);
  const recipe=await read(new URL('composition.json',folder));
  const source=new URL('pre-compose.final.hmap.json',folder);
  if(!await exists(source))await writeFile(source,await readFile(new URL('final.hmap.json',folder)));
  const catalog=await read(new URL('editable/terrain/doodads.json',root));
  const plan=normalizeMapDraftPlan(await read(new URL(recipe.plan??'rest-assessment.mapplan.json',folder)));
  if(recipe.ecology)plan.ecology={...plan.ecology,...recipe.ecology};
  if(recipe.regions)for(const patch of recipe.regions){
    const row=plan.regions.find(r=>r.id===patch.id);
    if(row)Object.assign(row,patch);else plan.regions.push(patch);
  }
  if(recipe.protectedAreas)plan.protectedAreas.push(...recipe.protectedAreas);
  const start=extendGrid(await read(source),recipe.extend);
  let map=start;
  plan.grid=structuredClone(map.grid);
  const comp=structuredClone(recipe.composition),base=map.terrain.heights.slice();
  const campaign=await read(new URL('campaign.json',folder));
  // Game edit: level building footprints and every campaign stand site before keep-zones.
  comp.pads=[...(comp.pads??[])];
  for(const e of map.entities){
    const radius=recipe.padAssets?.[e.asset]??((recipe.padSkip??[]).includes(e.asset)?0:recipe.padDefault??0);
    if(radius&&!e.generatedBy)comp.pads.push({id:'pad-'+e.id,center:[e.x,e.y],radius:radius*(e.scale??1),feather:2.2});
  }
  // Game edit: the campaign convoy legs are woven exactly (ground legs only; structures carry the rest).
  if(recipe.convoyRoute&&campaign.convoy?.length){
    let part=[];const parts=[];
    for(const row of campaign.convoy){
      if(row.surfaceId&&row.surfaceId!=='ground'){if(part.length>1)parts.push(part);part=[];continue;}
      part.push(row.xy);
    }
    if(part.length>1)parts.push(part);
    comp.routes=[...(comp.routes??[]),...parts.map((points,i)=>({id:'convoy-'+i,points,gate:false,
      width:recipe.convoyRoute.width??3,maxSlope:recipe.convoyRoute.maxSlope??22,smoothMeters:3}))];
  }
  // A shared geography (09 = 10 terrain) must also seat the partner stage's rows and sites.
  const partner=recipe.shareWith?{tag:String(recipe.shareWith).padStart(2,'0')}:null;
  if(partner){
    partner.folder=new URL(`editable/cte/act1-${partner.tag}/`,root);
    partner.source=new URL('pre-compose.final.hmap.json',partner.folder);
    if(!await exists(partner.source))await writeFile(partner.source,await readFile(new URL('final.hmap.json',partner.folder)));
    partner.map=extendGrid(await read(partner.source),recipe.extend);
    partner.campaign=await read(new URL('campaign.json',partner.folder));
    for(const e of partner.map.entities){
      if(e.generatedBy||e.kind!=='unit'&&map.entities.some(r=>r.id===e.id))continue;
      const radius=recipe.padAssets?.[e.asset]??((recipe.padSkip??[]).includes(e.asset)?0:recipe.padDefault??0);
      if(radius)comp.pads.push({id:'pad-'+partner.tag+'-'+e.id,center:[e.x,e.y],radius:radius*(e.scale??1),feather:2.2});
    }
  }
  if(recipe.padSites){
    const rows=[];
    for(const c of [campaign,partner?.campaign].filter(Boolean))rows.push(...Object.entries(c.actorSites??{}).map(([id,r])=>[id,r.site]),
      ...Object.entries(c.spawnSites??{}).map(([id,r])=>[id,r.site]));
    for(const [id,xy] of rows)if(!(recipe.padSites.skip??[]).includes(id))
      comp.pads.push({id:'site-'+id,center:xy,radius:recipe.padSites.radius??.9,feather:recipe.padSites.feather??1.6});
  }
  // Game-edit repair loop: an authored prop the strict compiler rejects (slope/steep footing)
  // gets its own pad, widened each round, and the stage is recomposed.
  const repairs={},dropIds=new Set();
  const repair=(row,id)=>{const prior=repairs[id]?.radius??comp.pads.find(p=>p.id==='pad-'+id)?.radius??.6;
    repairs[id]={xy:[row.x,row.y],radius:prior+.7};console.error('repair',id,repairs[id].radius.toFixed(1));};
  for(let round=0;;round++){
  map=structuredClone(start);
  for(const [id,{xy,radius}] of Object.entries(repairs)){
    const old=comp.pads.find(p=>p.id==='repair-'+id);
    if(old)old.radius=Math.max(old.radius,radius);else comp.pads.push({id:'repair-'+id,center:xy,radius,feather:2.2});
  }
  // Keep zones are evaluated on the extended grid; vertices outside the source map have no base.
  const result=composeTerrain({grid:map.grid,base,playBounds:map.playBounds,composition:comp});
  map.terrain.heights=result.heights;
  map.terrain.cliffEdges=[];map.terrain.splitVertices=[];
  // Airborne rows keep their clearance above the new ground.
  const sampleOn=(heights,x,y)=>{const {width:w,cellMeters:cm,origin:[x0,y0]}=map.grid,W1=w+1;
    const fx=(x-x0)/cm,fy=(y-y0)/cm,i=Math.floor(fx),j=Math.floor(fy),u=fx-i,v=fy-j,k=j*W1+i;
    return (heights[k]*(1-u)+heights[k+1]*u)*(1-v)+(heights[k+W1]*(1-u)+heights[k+W1+1]*u)*v;};
  for(const e of map.entities)if(e.airborne&&Number.isFinite(e.z))
    e.z=Math.round((sampleOn(result.heights,e.x,e.y)+Math.max(2.5,e.z-sampleOn(base,e.x,e.y)))*1000)/1000;
  const keepAt=(x,y)=>(comp.keep??[]).some(k=>shapeSigned(k.shape,x,y)<=0);
  if(result.report.water.length&&!map.hydrology)map.hydrology={mode:'auto',autoBasins:true,flowVersion:2};
  // Water: re-seed each source row inside its new channel; auto hydrology re-floods it.
  for(const w of result.report.water){
    const row=map.water.find(r=>r.id===w.id);
    const spec=comp.water.find(r=>r.id===w.id);
    const seedXY=spec.seed??w.seed;
    const next={...(row??{}),id:w.id,level:w.level,seed:{x:seedXY[0],y:seedXY[1]},flow:spec.flow??w.flow};
    const {width,cellMeters:m,origin:[ox,oy]}=map.grid,cell=[Math.floor((seedXY[0]-ox)/m),Math.floor((seedXY[1]-oy)/m)];
    next.cells=[cell];delete next.halves;
    if(row)map.water[map.water.indexOf(row)]=next;else map.water.push(next);
  }
  map.water=map.water.filter(r=>!(recipe.dropWater??[]).includes(r.id));
  if(map.water.length)map=applyCteHydrology(map);
  // Terrain bodies (rock spires / backdrop crags). Ground height is read from the composed field.
  const {width:gw,cellMeters:gm,origin:[gox,goy]}=map.grid;
  const groundAt=(x,y)=>{const i=Math.round((x-gox)/gm),j=Math.round((y-goy)/gm);return map.terrain.heights[j*(gw+1)+i];};
  map.terrainBodies=(map.terrainBodies??[]).filter(b=>!b.id?.startsWith('compose-'));
  for(const [i,spec] of (comp.bodies??[]).entries())
    map.terrainBodies.push(spireBody({...spec,id:'compose-'+spec.id},groundAt(...spec.center),(comp.seed+i*7919)>>>0));
  // Materials: re-derive from the composed slopes; exposed rock follows module masks.
  const {materials}=map.terrain,{width,cellMeters:m,origin:[ox,oy]}=map.grid,W=width+1;
  for(let i=0;i<materials.length;i++){
    const x=ox+(i%width+.5)*m,y=oy+(Math.floor(i/width)+.5)*m;
    if(!keepAt(x,y))paintTerrainCell(map.terrain,i,'grass');
  }
  map.authoring={...map.authoring,initialMaterial:'grass'};
  map=draftSurface(map,plan,{catalog,protectedAt:(x,y)=>keepAt(x,y),paths:result.paths,report:{}});
  let rockCells=0;
  for(let i=0;i<materials.length;i++){
    const c=i%width,r=Math.floor(i/width),k=r*W+c;
    const x=ox+(c+.5)*m,y=oy+(r+.5)*m;
    if(keepAt(x,y))continue;
    const rock=(result.rock[k]+result.rock[k+1]+result.rock[k+W]+result.rock[k+W+1])/4;
    const lock=Math.max(result.lock[k],result.lock[k+1],result.lock[k+W],result.lock[k+W+1]);
    if(rock>(comp.rockThreshold??.42)&&lock<.3&&map.terrain.materials[i]!=='path'){paintTerrainCell(map.terrain,i,'rock');rockCells++;}
  }
  // Scatter: authored rows and keep-zone vegetation stay; generated vegetation is re-grown.
  const generator=plan.generatorVersion;
  map.entities=map.entities.filter(e=>!e.generatedBy||keepAt(e.x,e.y));
  const protection=draftProtection(plan,{map,routes:result.paths});
  const before=new Set(map.entities.map(e=>e.id));
  // Same campaign reservations as refine-campaign-ecology: stand sites and convoy stay clear.
  const reserved=[campaign,partner?.campaign].filter(Boolean).map(c=>{
    const xy=site=>typeof site==='string'?xy(c.anchors[site]):Array.isArray(site)?site:site?.xy;
    const sites=[...Object.values(c.anchors??{}),...[...Object.values(c.actorSites??{}),...Object.values(c.spawnSites??{})].map(r=>r.site)].map(xy).filter(Boolean);
    const convoy=(c.convoy??[]).map(r=>r.xy);
    return (x,y)=>sites.some(([a,b])=>(x-a)**2+(y-b)**2<.85**2)||
      convoy.slice(1).some((b,i)=>{const a=convoy[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
        return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)<1.24;});
  });
  map=draftScatter(map,plan,{catalog,paths:result.paths,report:{},
    protectedAt:(x,y,layer)=>protection(x,y,layer)||keepAt(x,y)||layer==='scatter'&&reserved.some(r=>r(x,y))}) ?? map;
  map.entities=map.entities.filter(e=>!dropIds.has(e.id));
  const ids=new Set();
  for(const e of map.entities){if(ids.has(e.id)&&!before.has(e.id)||ids.has(e.id))e.id=e.id+'-c';ids.add(e.id);}
  for(const e of map.entities)if(e.generatedBy&&!before.has(e.id))e.generatedBy=generator;
  map.authoring={...map.authoring,compose:{version:COMPOSE_VERSION,seed:comp.seed,source:'pre-compose.final.hmap.json',
    modules:result.report.modules.map(m=>m.id),routes:result.report.routes.map(r=>r.id)}};
  // Strict compile + campaign site check.
  // Drop generated vegetation the strict compiler rejects (roots on new rock/steep ground).
  const dropped=[];let packet;
  for(let tries=0;;tries++){
    try{packet=buildCtePacket(map,catalog);break;}
    catch(error){
      const id=String(error.message).split(':')[0],row=map.entities.find(e=>e.id===id);
      if(row&&!row.generatedBy&&/slope|steep/.test(error.message)&&round<24){repair(row,id);packet=null;break;}
      if(!row?.generatedBy||tries>400){
        await writeFile(new URL('../_local/compose/fail.hmap.json',root),serializeCteMap(map)).catch(()=>{});
        throw error;
      }
      dropped.push(id);map.entities=map.entities.filter(e=>e!==row);
    }
  }
  if(!packet)continue;
  // Partner stage: same terrain/water/structures/non-unit rows; its own units, bounds and metadata.
  let partnerOut=null;
  if(partner){
    const pm=structuredClone(partner.map);
    pm.terrain=structuredClone(map.terrain);pm.water=structuredClone(map.water);pm.structures=structuredClone(map.structures);
    pm.terrainBodies=structuredClone(map.terrainBodies??[]);pm.hydrology=structuredClone(map.hydrology);
    const units=pm.entities.filter(e=>e.kind==='unit');
    for(const e of units)if(e.airborne&&Number.isFinite(e.z))
      e.z=Math.round((sampleOn(result.heights,e.x,e.y)+Math.max(2.5,e.z-sampleOn(base,e.x,e.y)))*1000)/1000;
    pm.entities=[...map.entities.filter(e=>e.kind!=='unit'),...units];
    pm.authoring={...pm.authoring,compose:{...map.authoring.compose,sharedFrom:stage}};
    try{buildCtePacket(pm,catalog);}
    catch(error){
      const id=String(error.message).split(':')[0],row=pm.entities.find(e=>e.id===id);
      if(row&&!row.generatedBy&&/slope|steep/.test(error.message)&&round<24){repair(row,id);continue;}
      if(row?.generatedBy&&round<60){dropIds.add(id);console.error('drop partner veg',id);continue;}
      throw error;
    }
    partnerOut=pm;
  }
  const draftPacket=buildCtePacket(map,catalog,{draft:true});
  const movement=draftPacket.editorSupportMovement;
  const sites=[];
  const ownCampaign=campaign;
  const pushSite=(kind,id,xy,surfaceId)=>{if(Array.isArray(xy)&&xy.length>=2&&Number.isFinite(xy[0]))sites.push({kind,id,xy,surfaceId});};
  for(const [tagName,campaign] of [['',ownCampaign],[partner?partner.tag+':':'',partner?.campaign]].filter(([,c])=>c)){
  for(const [id,xy] of Object.entries(campaign.anchors??{}))pushSite(tagName+'anchor',id,Array.isArray(xy)?xy:xy?.xy);
  for(const [id,row] of Object.entries(campaign.actorSites??{}))pushSite(tagName+'actor',id,row.site);
  for(const [id,row] of Object.entries(campaign.spawnSites??{}))pushSite(tagName+'spawn',id,row.site);
  for(const [id,rows] of Object.entries(campaign.waveSites??{}))for(const [n,p] of rows.entries())pushSite(tagName+'wave',id+'#'+n,p);
  for(const [n,row] of (campaign.convoy??[]).entries())pushSite(tagName+'convoy',String(n),row.xy,row.surfaceId);
  }
  const siteIssues=[];
  for(const s of sites){
    const support=movement?.surfaceAt?.(s.xy[0],s.xy[1],Infinity,s.surfaceId);
    if(!support)siteIssues.push({...s,issue:'no-support'});
    else if(support.kind==='water'||support.wet)siteIssues.push({...s,issue:'wet',z:r2(support.z)});
  }
  const metrics=terrainMetrics(map,{routes:result.paths.map((p,i)=>({...p,sinuosity:result.report.routes[i].sinuosity})),
    water:result.report.water,profile:recipe.gateProfile??'mountain'});
  const receipt={stage,version:COMPOSE_VERSION,seed:comp.seed,grid:map.grid,compose:result.report,rockCells,
    entities:{total:map.entities.length,generated:map.entities.filter(e=>e.generatedBy).length},
    bodies:map.terrainBodies.length,droppedVegetation:dropped.length,sites:sites.length,siteIssues,metrics};
  receipt.repairs=repairs;
  if(!dry){
    await writeFile(new URL('final.hmap.json',folder),serializeCteMap(map));
    await writeFile(new URL('compose.receipt.json',folder),serializeCteMap(receipt));
    if(partnerOut)await writeFile(new URL('final.hmap.json',partner.folder),serializeCteMap(partnerOut));
  }
  return {map,receipt,packet};
  }
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [stage,...flags]=process.argv.slice(2);
  const {receipt}=await composeStage(Number(stage),{dry:flags.includes('--dry')});
  console.log(JSON.stringify({compose:{routes:receipt.compose.routes,water:receipt.compose.water,pads:receipt.compose.pads},
    rockCells:receipt.rockCells,entities:receipt.entities,bodies:receipt.bodies,siteIssues:receipt.siteIssues,metrics:receipt.metrics},null,1));
}
