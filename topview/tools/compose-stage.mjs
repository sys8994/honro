import {authored} from '../src/cte/campaign-pilot.mjs';
import timeline from '../../shared/data/timeline.json' with {type:'json'};
import {nightHours,furnishEnvironment} from '../editor/environment-layout.mjs';
// Stage remake through the composition pipeline (preset → composed draft → game edits).
// Worldcraft (standalone, no campaign or route repair): --worldcraft PLAN OUT [RECEIPT]
// Usage: node topview/tools/compose-stage.mjs <stage> [--dry]
// Input:  topview/editable/cte/act1-XX/composition.json + pre-compose.final.hmap.json (the
//         pre-remake final; created from final.hmap.json on first run and kept as the base
//         for keep-zones, locations and rest). Authored objects come from the current map.
// Output: final.hmap.json, compose.receipt.json. Campaign/rest bindings are re-validated.
import {readFile,writeFile,access} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {buildCtePacket,serializeCteMap} from '../src/cte/map.mjs';
import {paintTerrainCell} from '../src/cte/environment-catalog.mjs';
import {resizeMap} from '../editor/terrain-edit.mjs';
import {composeTerrain,composeChannels,paintComposedRock,COMPOSE_VERSION} from '../editor/landform-compose.mjs';
import {shapeSigned} from '../editor/landform-presets.mjs';
import {terrainMetrics} from '../editor/terrain-metrics.mjs';
import {draftSurface,draftScatter} from '../editor/map-draft-ecology.mjs';
import {draftProtection} from '../editor/map-draft.mjs';
import {normalizeMapDraftPlan} from '../editor/map-draft-plan.mjs';
import {draftCommand} from './cte-map-cli.mjs';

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

// The historical composer repairs campaign sites and rewrites its base.
// A map with actual volume edits must never go through that path.
async function legacySource(folder,dry){
  const source=new URL('pre-compose.final.hmap.json',folder),current=new URL('final.hmap.json',folder);
  const final=await read(current),hasBase=await exists(source),base=hasBase?await read(source):final;
  for(const map of [final,base]){
    if(map.terrain.volumeSculpt||map.terrainBodies?.length||map.authoring?.draft?.plan?.worldcraft)
      throw Error('입체 편집 지도는 원본을 유지하고 별도 --worldcraft 초안 또는 draft-edit로 작업하세요.');
  }
  if(!dry&&!hasBase)await writeFile(source,await readFile(current),{flag:'wx'});
  if(hasBase){
    // The historical terrain snapshot does not own subsequent object edits or deletions.
    base.entities=final.entities;
    base.structures=final.structures;
    base.fences=final.fences;
    base.authoring.environmentSites=final.authoring?.environmentSites;
    base.authoring.environmentResults=final.authoring?.environmentResults;
    base.authoring.environmentLightSources=final.authoring?.environmentLightSources;
  }
  return base;
}

export async function composeStage(stage,{dry=false}={}){
  const tag=String(stage).padStart(2,'0'),folder=new URL(`editable/cte/${authored.entry(stage).folder}/`,root);
  const recipe=await read(new URL('composition.json',folder));
  if(recipe.worldcraft||recipe.composition.worldcraft||recipe.composition.kits||recipe.composition.bodies?.length)
    throw Error('입체 지형은 --worldcraft PLAN OUT [RECEIPT]로 조합하세요.');
  const catalog=await read(new URL('editable/terrain/doodads.json',root));
  const plan=normalizeMapDraftPlan(await read(new URL(recipe.plan??'rest-assessment.mapplan.json',folder)));
  if(plan.worldcraft)throw Error('독립 초안에는 --worldcraft를 사용하세요.');
  if(recipe.ecology)plan.ecology={...plan.ecology,...recipe.ecology};
  if(recipe.regions)for(const patch of recipe.regions){
    const row=plan.regions.find(r=>r.id===patch.id);
    if(row)Object.assign(row,patch);else plan.regions.push(patch);
  }
  if(recipe.protectedAreas)plan.protectedAreas.push(...recipe.protectedAreas);
  const start=extendGrid(await legacySource(folder,dry),recipe.extend);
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
    partner.folder=new URL(`editable/cte/${authored.entry(recipe.shareWith).folder}/`,root);
    partner.map=extendGrid(await legacySource(partner.folder,dry),recipe.extend);
    partner.campaign=await read(new URL('campaign.json',partner.folder));
    // Never silently copy one chapter's objects over independent edits on the other side.
    const fixed=m=>JSON.stringify([m.structures,m.fences,m.entities.filter(e=>!e.generatedBy&&e.kind!=='unit'),
      m.authoring?.environmentSites,m.authoring?.environmentResults,m.authoring?.environmentLightSources]);
    if(fixed(map)!==fixed(partner.map))throw Error('공유 지도 양쪽의 구조물 또는 고정물이 다릅니다. 수동 편집과 삭제를 대조하세요.');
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
  map=composeChannels(map,comp,result,recipe.dropWater);
  map.terrainBodies??=[];
  // Materials: re-derive from the composed slopes; exposed rock follows module masks.
  const {materials}=map.terrain,{width,cellMeters:m,origin:[ox,oy]}=map.grid;
  for(let i=0;i<materials.length;i++){
    const x=ox+(i%width+.5)*m,y=oy+(Math.floor(i/width)+.5)*m;
    if(!keepAt(x,y))paintTerrainCell(map.terrain,i,'grass');
  }
  map.authoring={...map.authoring,initialMaterial:'grass'};
  map=draftSurface(map,plan,{catalog,protectedAt:(x,y)=>keepAt(x,y),paths:result.paths,report:{}});
  const rockCells=paintComposedRock(map,comp,result,keepAt);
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
  const environment=furnishEnvironment(map,catalog,{plan,night:nightHours(timeline.stages[stage])||undefined,paths:result.paths,bridges:!map.authoring.environmentSites,
    reserved:(x,y,layer)=>protection(x,y,layer)||keepAt(x,y)||reserved.some(r=>r(x,y))});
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
        if(!dry)await writeFile(new URL('../_local/compose/fail.hmap.json',root),serializeCteMap(map)).catch(()=>{});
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
    pm.fences=structuredClone(map.fences);
    pm.authoring.environmentSites=map.authoring.environmentSites;
    pm.authoring.environmentResults=map.authoring.environmentResults;
    pm.authoring.environmentLightSources=map.authoring.environmentLightSources;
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
  const receipt={stage,environment,version:COMPOSE_VERSION,seed:comp.seed,grid:map.grid,compose:result.report,rockCells,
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
  if(stage==='--worldcraft'){
    if(flags.length<2||flags.length>3||flags.some(arg=>arg.startsWith('--')))throw Error('--worldcraft PLAN OUT [RECEIPT]');
    await draftCommand('draft',flags,{worldcraftOnly:true});
  }else{
    const {receipt}=await composeStage(Number(stage),{dry:flags.includes('--dry')});
    console.log(JSON.stringify({compose:{routes:receipt.compose.routes,water:receipt.compose.water,pads:receipt.compose.pads},
      rockCells:receipt.rockCells,entities:receipt.entities,bodies:receipt.bodies,siteIssues:receipt.siteIssues,metrics:receipt.metrics},null,1));
  }
}
