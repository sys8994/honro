import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const imp=p=>import(pathToFileURL(resolve(p)));
const {generateMapDraft,assessMapDraft,mapDraftPacketRevision}=await imp('topview/editor/map-draft.mjs');
const {seedDraftWater}=await imp('topview/editor/map-draft-water.mjs');
const {buildCtePacket,serializeCteMap}=await imp('topview/src/cte/map.mjs');
const {createEditorPlacements}=await imp('topview/editor/placement-edit.mjs');
const {indexMapRows,writeMapRow}=await imp('topview/editor/document.mjs');
const {CTE_ACTORS}=await imp('topview/src/cte/editor-actors.mjs');
const {applyMapDraftEdit}=await imp('topview/editor/map-draft-edit.mjs');
const [dir,out]=process.argv.slice(2);
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const save=async(n,o)=>fs.writeFile(out+'/'+n,serializeCteMap(o));
await fs.mkdir(out,{recursive:true});
const source=await read(dir+'/river-source-v4.json'), base=await read(dir+'/stage03-v4.mapplan.json');
const catalog=await read('topview/editable/terrain/doodads.json');
const attempts=[];
function segment(x,y,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
}
async function assess(map,plan){
 const a=assessMapDraft(map,plan,catalog);
 if(a.packet)a.receipt.packetRevision=await mapDraftPacketRevision(a.packet);
 return a;
}
function riverStats(map){
 const w=map.water.find(x=>x.id===source.id), cells=w?.cells??[];
 return {cells:cells.length,minX:cells.length?Math.min(...cells.map(p=>p[0]))*map.grid.cellMeters:null,
  maxX:cells.length?(Math.max(...cells.map(p=>p[0]))+1)*map.grid.cellMeters:null,
  span:cells.length?(Math.max(...cells.map(p=>p[0]))-Math.min(...cells.map(p=>p[0]))+1)*map.grid.cellMeters:0};
}
function refine(map,receipt){
 let packet=buildCtePacket(map,catalog,{draft:true});
 // Only remove wet/invalid generated natural props from newly flooded bank;
 // do not alter or invent any terrain samples.
 const wet=new Set(packet.placements.filter(row=>row.generatedBy&&packet.editorSupportMovement.waterDepth(row)>.035).map(row=>row.id));
 for(const d of packet.diagnostics)if(map.entities.some(x=>x.id===d.id&&x.generatedBy))wet.add(d.id);
 if(wet.size)map.entities=map.entities.filter(x=>!wet.has(x.id));
 packet=buildCtePacket(map,catalog,{draft:true});
 const indexed=indexMapRows(map), editor=createEditorPlacements(packet,catalog,indexed);
 const a=id=>{const p=receipt.anchors.find(x=>x.id===id);return [p.x,p.y];};
 const delta=(p,dx,dy)=>[p[0]+dx,p[1]+dy];
 const rows=[],failures=[];
 const roads=receipt.routes.flatMap(r=>(r.parts??[r.points]).flatMap(p=>Array.isArray(p)?p.slice(1).map((b,i)=>({a:p[i],b,half:r.width/2})):[])).filter(r=>Number.isFinite(r.a?.x)&&Number.isFinite(r.b?.x));
 // Some receipts represent route parts as objects; the direct resolved points are a safe fallback.
 if(!roads.length)for(const r of receipt.routes)for(let i=1;i<r.points.length;i++)roads.push({a:r.points[i-1],b:r.points[i],half:r.width/2});
 const roadClear=(x,y,r)=>roads.every(s=>segment(x,y,s.a,s.b)>s.half+r+.25);
 function place(id,asset,center,kind,opts={}){
  const actor=CTE_ACTORS[asset],prop=catalog[asset],scale=opts.scale??1;
  const rad=kind==='unit'?actor.radius:Math.max(prop.rx/40,prop.ry/27.5)*scale;
  const offsets=[[0,0]];
  const reach=opts.reach??4.8;
  for(let r=.65;r<=reach+.001;r+=.65)for(let k=0;k<12;k++)offsets.push([r*Math.cos(k*Math.PI/6),r*Math.sin(k*Math.PI/6)]);
  let reason='no support';
  for(const [dx,dy] of offsets){
   const x=Math.round((center[0]+dx)*1000)/1000,y=Math.round((center[1]+dy)*1000)/1000;
   const ground=packet.editorSupportMovement.surfaceAt(x,y,Infinity,map.terrain.surfaceId);
   if(!ground||packet.editorSupportMovement.waterDepth(ground)>.015)continue;
   if(kind==='doodad'&&prop.movement&&!roadClear(x,y,rad))continue;
   const row={id,kind,asset,x,y,surfaceId:map.terrain.surfaceId,rotation:opts.rotation??0,
    ...(kind==='unit'?{radius:actor.radius,team:opts.team??actor.team,...(actor.airborne?{airborne:true,z:Math.round((ground.z+2.2)*1000)/1000}:{})}:{scale})};
   const result=editor.preview(row);
   if(result.issue){reason=result.issue;continue;}
   writeMapRow(map,indexed,'entities',id,row);
   editor.update(new Set([id]),indexed);
   rows.push({id,asset,requested:center,actual:[x,y],z:result.row.z,kind,team:row.team,shift:Math.hypot(dx,dy)});
   return true;
  }
  failures.push({id,asset,requested:center,reason});
  return false;
 }
 // A compact dock hamlet, with separate working yards and a larger collection of existing props.
 const buildings=[['shed-west','shed',[31,44],1.05,.15],['hut-west','hut',[39,45],.92,-.3],
  ['ledger-hut','hut',[61,42],1.0,.18],['shed-east','shed',[71,43],.93,-.18],
  ['bank-shed','shed',[28,53],.78,.38],['middle-work-hut','hut',[50,44],.92,-.45],['shore-store','shed',[33,54],.8,.6]];
 for(const [id,asset,xy,scale,rotation] of buildings)place(id,asset,xy,'doodad',{scale,rotation,reach:4.6});
 const decor=[['dock-pier','broken_pier',[23,55],1.05,.1],['dock-crate-1','cargo_crate',[26,51],1.15,.4],
  ['dock-crate-2','cargo_crate',[28,50],1.0,-.2],['dock-basket','cargo_basket',[27,49],1.05,.3],['dock-sack','cargo_sack',[29,51],1.1,-.4],
  ['dock-basket-2','cargo_basket',[25,52],1.05,0],['dock-cart','grain_cart',[33,49],.85,.2],
  ['shed-crate','cargo_crate',[36,44],1.0,.35],['shed-stack','firewood-stack',[39,42],1,.2],
  ['ledger-sack','cargo_sack',[62,43],1.1,0],['ledger-crate','cargo_crate',[66,42],1.0,.2],
  ['ledger-basket','cargo_basket',[68,41],.95,0],['seonang','seonang-cairn',[34,32],1.1,0],
  ['watch-post','jangseung-watch',[74,44],1.1,.5],['quiet-post','jangseung-quiet',[76,44],1.0,.45],
  ['stone-offering','stone-offering-altar',[33,33],1.0,.35],['workyard-wall','terrace_wall',[47,45],.9,.5],['shore-crate','cargo_crate',[32,52],1.0,.4],['shore-sacks','cargo_sack',[31,53],1.15,.1],['shore-basket','cargo_basket',[29,54],1.0,.2],['ledger-fence','palisade',[73,45],.85,.3],['dock-flag','funeral_flags',[23,53],.9,.4],['dock-stump','stump',[21,54],1.0,.2],['dock-bell','bell_rack',[27,48],.8,0]];
 for(const [id,asset,xy,scale,rotation] of decor)place(id,asset,xy,'doodad',{scale,rotation,reach:3.9});
 place('p-archer','seolo',delta(a('start'),-.8,0),'unit',{reach:2.6});
 place('p-mage','damheo',delta(a('start'),.9,.9),'unit',{reach:2.6});
 place('npc-hwigyeom','hwigyeom',a('hwigyeom-meet'),'unit',{team:'neutral',reach:2.6});
 place('midboss-stage3','ferry_warden',[42,54],'unit',{reach:5.2});
 const roster=[
  ['mourner',delta(a('landing'),-.9,-2.2)],['human',delta(a('landing'),3,.2)],['human',delta(a('landing'),4,-2)],
  ['mourner',[34,35]],['mourner',[39,37]],['hound',[42,39]],
  ['crow',delta(a('upper-lookout'),-5,-2)],['crow',delta(a('upper-lookout'),1,-3)],
  ['hound',delta(a('lower-yard'),-2,-1.5)],['hound',delta(a('lower-yard'),2,1)],['ghost',delta(a('lower-yard'),5,-2)],
  ['human',delta(a('east-shoulder'),1,2)],['human',delta(a('east-shoulder'),5,3)]];
 roster.forEach(([asset,xy],i)=>place('site-3-patrol-'+i,asset,xy,'unit',{reach:4.6}));
 return {rows,failures,removedWetOrInvalidScatter:[...wet],issues:editor.issues(),
  actors:rows.filter(r=>r.kind==='unit'),buildings:rows.filter(r=>r.kind==='doodad'&&catalog[r.asset]?.type==='building')};
}
for(const seed of [129519,129173,129063,129631]){
 const plan=structuredClone({...base,seed});
 const entry={seed};
 attempts.push(entry);
 try{
  console.log('Generate seed',seed);
  const g=generateMapDraft(plan,catalog);
  entry.generation=g.receipt.ok;
  if(!g.receipt.ok){entry.diagnostics=g.receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass');continue;}
  const dry=structuredClone(g.map);
  // Use the same Flood authoring command as draft-edit, rather than shapeWater's radial bowl.
  const flood=applyMapDraftEdit(dry,{operation:'flood',source},catalog);
  const riverMap=flood.map;
  const fullPlan={...plan,water:[source]};
  let check=await assess(riverMap,fullPlan);
  entry.river=riverStats(riverMap);
  entry.terrain=check.receipt.terrain;
  entry.water=check.receipt.water?.basins;
  const actual=check.receipt.anchors??[],h=actual.find(a=>a.id==='upper-lookout'),l=actual.find(a=>a.id==='lower-yard');
  entry.highLow=h&&l?h.z-l.z:null;
  const relief=check.receipt.terrain.max-check.receipt.terrain.min;
  if(!check.receipt.ok||entry.river.span<97||relief<12||entry.highLow<4||entry.water?.[0]?.area<450||entry.water?.[0]?.area>1050){
   entry.diagnostics=check.receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass');
   continue;
  }
  const draft=structuredClone(riverMap), draftReceipt=check.receipt;
  const refined=refine(riverMap,draftReceipt);
  entry.refinement={placed:refined.rows.length,failures:refined.failures,actors:refined.actors.length,buildings:refined.buildings.length,issues:refined.issues};
  check=await assess(riverMap,fullPlan);
  entry.final=check.receipt.ok;
  if(!check.receipt.ok||refined.actors.length!==17||refined.buildings.length<3||refined.issues.length){
    entry.diagnostics=check.receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass');continue;
  }
  // Strict compile is already invoked by assessMapDraft; verify again through the standalone CLI in CI.
  await save('selected.mapplan.json',plan);
  await save('selected.final-plan.json',fullPlan);
  await save('stage03.dry-draft.hmap.json',dry);
  await save('stage03.draft.hmap.json',draft);
  await save('stage03.draft.receipt.json',draftReceipt);
  await save('stage03.hmap.json',riverMap);
  await save('stage03.final.receipt.json',check.receipt);
  await save('refinement.json',refined);
  entry.selected=true;
  console.log('Accepted technical candidate',seed,entry.river.span,relief,entry.highLow);
  break;
 }catch(error){entry.error=error.stack??String(error);console.log(entry.error);}
 finally{await save('attempts.json',attempts);}
}
if(!attempts.some(x=>x.selected))throw Error('No candidate passed actual map, water, terrain, routes, actors and building acceptance.');
