import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const imp=p=>import(pathToFileURL(resolve(p)));
const {generateMapDraft,assessMapDraft,mapDraftPacketRevision}=await imp('topview/editor/map-draft.mjs');
const {buildCtePacket,serializeCteMap}=await imp('topview/src/cte/map.mjs');
const {createEditorPlacements}=await imp('topview/editor/placement-edit.mjs');
const {indexMapRows,writeMapRow}=await imp('topview/editor/document.mjs');
const {CTE_ACTORS}=await imp('topview/src/cte/editor-actors.mjs');
const [stageArg,dir,output,previous]=process.argv.slice(2);
const stage=Number(stageArg),tag=n=>String(n).padStart(2,'0');
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const write=async(p,o)=>{await fs.mkdir(resolve(p,'..'),{recursive:true});await fs.writeFile(p,serializeCteMap(o));};
const path=n=>output+'/topview/editable/cte/act1-'+tag(n);
const evidence=n=>output+'/topview/evidence/cte3/'+tag(n);
const recipes=await read(dir+'/cte3-recipes.json'),cfg=recipes.configs.find(c=>c.stage===stage);
const catalog=await read('topview/editable/terrain/doodads.json');
const oldMap=async n=>read('topview/data/act1-'+tag(n)+'-map3.json');
function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
function distanceSegment(x,y,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(x-a.x-t*dx,y-a.y-t*dy);
}
async function assess(map,plan){
 const a=assessMapDraft(map,plan,catalog);
 if(a.packet)a.receipt.packetRevision=await mapDraftPacketRevision(a.packet);
 return a;
}
function author(map,receipt,conf,legacy,{props=true,priorUnits=[]}={}){
 const packet=buildCtePacket(map,catalog,{draft:true});
 const indexed=indexMapRows(map),editor=createEditorPlacements(packet,catalog,indexed);
 const actualAnchors=Object.fromEntries(receipt.anchors.filter(a=>a.ok).map(a=>[a.id,[a.x,a.y]]));
 const anchors={},placements={},actorSites={},spawnSites={},waveSites={};
 const rows=[],failures=[],reserved=[];
 const roads=receipt.routes.flatMap(r=>(r.parts??[r.points]).flatMap(p=>Array.isArray(p)?p.slice(1).map((b,i)=>({a:p[i],b,half:r.width/2})):[])).filter(r=>Number.isFinite(r.a?.x)&&Number.isFinite(r.b?.x));
 const roadClear=(x,y,r)=>roads.every(s=>distanceSegment(x,y,s.a,s.b)>s.half+r+.15);
 const offsets=(reach)=>{const list=[[0,0]];for(let r=.65;r<=reach+.01;r+=.65)for(let k=0;k<12;k++)list.push([r*Math.cos(k*Math.PI/6),r*Math.sin(k*Math.PI/6)]);return list;};
 const center=id=>Array.isArray(id)?id:actualAnchors[id]??anchors[id];
 const add=(a,dx,dy)=>[a[0]+dx,a[1]+dy];
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const play=map.playBounds;
 function groundNear(p,reach=5){
   if(!p)return null;
   for(const [dx,dy] of offsets(reach)){
    const x=Math.round((p[0]+dx)*1000)/1000,y=Math.round((p[1]+dy)*1000)/1000;
    if(x<play[0]+.4||y<play[1]+.4||x>play[2]-.4||y>play[3]-.4)continue;
    const g=packet.editorSupportMovement.surfaceAt(x,y,Infinity,map.terrain.surfaceId);
    if(!g||packet.editorSupportMovement.waterDepth(g)>.3||!packet.editorSupportMovement.canStand(g,.28))continue;
    return [x,y];
   }
   return null;
 }
 function place(id,asset,p,kind,opt={}){
  const actor=CTE_ACTORS[asset],prop=catalog[asset];if(kind==='unit'&&!actor||kind==='doodad'&&!prop){failures.push({id,asset,reason:'not in catalog'});return;}
  const scale=opt.scale??1,rad=kind==='unit'?actor.radius:Math.max(prop.rx/40,prop.ry/27.5)*scale;
  let reason='no valid support';
  for(const [dx,dy] of offsets(opt.reach??6)){
   const x=Math.round((p[0]+dx)*1000)/1000,y=Math.round((p[1]+dy)*1000)/1000;
   if(x<play[0]+rad||y<play[1]+rad||x>play[2]-rad||y>play[3]-rad)continue;
   const g=packet.editorSupportMovement.surfaceAt(x,y,Infinity,map.terrain.surfaceId);
   if(!g||packet.editorSupportMovement.waterDepth(g)>.015)continue;
   if(kind==='doodad'&&prop.movement&&(!roadClear(x,y,rad)||Object.values(actualAnchors).some(a=>distance(a,[x,y])<rad+1.0)))continue;
   if(opt.reserve&&reserved.some(a=>distance(a,[x,y])<1))continue;
   const row={id,kind,asset,x,y,surfaceId:map.terrain.surfaceId,rotation:opt.rotation??0,
    ...(kind==='unit'?{radius:actor.radius,team:opt.team??actor.team,...(actor.airborne?{airborne:true,z:Math.round((g.z+2.2)*1000)/1000}:{})}:{scale})};
   const result=editor.preview(row);
   if(result.issue){reason=result.issue;continue;}
   if(!opt.reserve){writeMapRow(map,indexed,'entities',id,row);editor.update(new Set([id]),indexed);rows.push({id,asset,xy:[x,y],z:result.row.z,kind,team:row.team,shift:Math.hypot(dx,dy)});}
   else reserved.push([x,y]);
   return [x,y];
  }
  failures.push({id,asset,p,reason,optional:kind==='doodad'});return null;
 }
 for(const [id,alias] of Object.entries(conf.aliases)){
  if(typeof alias==='string'&&priorUnits.some(u=>u.id===alias))continue;
  const p=center(alias);
  const xy=groundNear(p??null,5);
  if(xy)anchors[id]=xy;else if(p)failures.push({id,reason:'anchor support',p});
 }
 const oldAnchor=id=>{
  if(anchors[id])return anchors[id];
  const a=legacy.anchors[id];if(!a)return;
  // Only fallback for a previously undocumented display socket. Explicit primary
  // mission anchors must be authored above and separately reviewed.
  const x=play[0]+a.x/legacy.width*(play[2]-play[0]),y=play[1]+a.y/legacy.height*(play[3]-play[1]);
  const p=groundNear([x,y],7);if(p){anchors[id]=p;fallbackAnchors.push(id);}else failures.push({id,reason:'fallback anchor unsupported'});
  return p;
 };
 const fallbackAnchors=[];
 if(props)for(const [i,p] of (conf.props??[]).entries())place('stage-'+conf.stage+'-prop-'+i,p.asset,p.xy,'doodad',{...p,reach:5});
 const existing=priorUnits.length?priorUnits.slice():[];
 const takePrior=(asset,team,p)=>{const a=existing.filter(u=>u.asset===asset&&u.team===team).sort((a,b)=>distance([a.x,a.y],p)-distance([b.x,b.y],p))[0];if(a)existing.splice(existing.indexOf(a),1);return a;};
 function unit(id,asset,p,team='enemy',reach=6){
  if(!p){failures.push({id,asset,reason:'missing semantic group anchor'});return null;}
  const prior=takePrior(asset,team,p);
  if(prior){const xy=[prior.x,prior.y];const newRow={...prior,id};writeMapRow(map,indexed,'entities',id,newRow);editor.update(new Set([id]),indexed);rows.push({id,asset,xy,z:packet.editorSupportMovement.surfaceAt(...xy)?.z,kind:'unit',team,prior:true});return xy;}
  return place(id,asset,p,'unit',{team,reach});
 }
 const start=anchors.start;
 const playerCount=conf.players??2;
 for(const [i,[id,asset]] of [['p-archer','seolo'],['p-mage','damheo'],['p-knight','hwigyeom']].slice(0,playerCount).entries()){
  const p=unit(id,asset,add(start,[-1.05,1.05,0][i],[0,0,1.5][i]),'player',4);
  if(p){anchors[id]=p;placements[id]=id;}
 }
 const npcAssets={'npc-hwigyeom':'hwigyeom','npc-chunrye':'village_woman','resident-1':'village_woman','resident-2':'village_woman','resident-3':'woodcutter','ally-ropeguard':'hwigyeom','npc-sodan':'sodan'};
 const named={'midboss-stage3':'ferry_warden','midboss-stage6':'pier_warden'};
 const counts={};let normal=0;
 for(const [id,s] of Object.entries(legacy.actorSites??{})){
  const idx=counts[s.role]??0;counts[s.role]=idx+1;
  const role=s.role??'legacy',group=conf.groups?.[role];
  const base=group?add(group,1.7*Math.cos(idx*2.4)*Math.sqrt(idx),1.7*Math.sin(idx*2.4)*Math.sqrt(idx)):anchors[id]??oldAnchor(id)??start;
  const asset=CTE_ACTORS[s.kind]&&s.kind!=='binding'?s.kind:named[id]??npcAssets[id];
  const isNPC=!!npcAssets[id],isBoss=!!named[id];
  let p;
  if(asset){
   p=unit(id,asset,isNPC||isBoss?(anchors[id]??base):base,isNPC?'neutral':'enemy',7);
   if(p){normal+=Number(!isNPC&&!isBoss);if(isNPC||isBoss)anchors[id]=p;}
  }else{
   p=groundNear(anchors[id]??base,6);
   if(p)anchors[id]=p;else failures.push({id,reason:'special runtime actor site unsupported'});
  }
  if(p)actorSites[id]={site:p,role,...(typeof s.kind==='string'?{kind:s.kind}:null),...(s.elite?{elite:true}:null)};
 }
 // Any documented placed marker/objective must retain its original semantic ID.
 for(const [id,key] of Object.entries(legacy.placements??{})){
   const p=anchors[key]??anchors[id]??oldAnchor(key)??oldAnchor(id);
   if(p){anchors[key]=p;placements[id]=key;}
   else failures.push({id,key,reason:'missing placement'});
 }
 for(const id of Object.keys(legacy.anchors))if(!anchors[id])oldAnchor(id);
 for(const [id,kind] of Object.entries(npcAssets))if(anchors[id]&&!actorSites[id]&&Object.hasOwn(legacy.anchors,id)){
   const p=unit(id,kind,anchors[id],'neutral',5);if(p){anchors[id]=p;actorSites[id]={site:p,kind:'npc',role:'narrative'};}
 }
 const scount={};
 for(const [id,s] of Object.entries(legacy.spawnSites??{})){
  const idx=scount[s.role]??0;scount[s.role]=idx+1;
  const group=conf.groups?.[s.role]??conf.groups?.[id.startsWith('west')?'R1':id.startsWith('east')?'R3':'R2']??start;
  const p0=add(group,2*Math.cos(idx*2.4)*Math.sqrt(idx),2*Math.sin(idx*2.4)*Math.sqrt(idx));
  const p=CTE_ACTORS[s.kind]?place('preview-'+id,s.kind,p0,'unit',{reserve:true,reach:7}):groundNear(p0,8);
  if(p){spawnSites[id]={site:p,role:s.role??'spawn',...(typeof s.kind==='string'?{kind:s.kind}:null),...(s.elite?{elite:true}:null)};
   const prefix=id.includes('/')?id.split('/')[0]:id;(waveSites[prefix]??=[]).push(p);}
  else if(!CTE_ACTORS[s.kind])failures.push({id,reason:'spawn site support'});
 }
 let convoy=[];
 if(conf.convoyRoute){const r=receipt.routes.find(r=>r.id===conf.convoyRoute);convoy=(r?.points??[]).map(p=>({xy:[p.x,p.y],surfaceId:p.surfaceId}));}
 const manifest={schemaVersion:1,stage:conf.stage,mapId:map.mapId,anchors,placements,actorSites,spawnSites,convoy,waveSites,triggerRadii:{}};
 return {manifest,rows,failures,issues:editor.issues(),fallbackAnchors,normal,spawnCount:Object.keys(spawnSites).length};
}
async function finalize(n,draft,plan,draftReceipt,conf,priorUnits=[]){
 const legacy=await oldMap(n),map=structuredClone(draft);
 map.campaign={...map.campaign,stage:n};map.environment={...map.environment,title:conf.title??plan.title,climate:legacy.meta.climate};
 const detail=author(map,draftReceipt,conf,legacy,{props:n!==3,priorUnits});
 const checked=await assess(map,plan);
 const expected=Object.values(legacy.actorSites??{}).filter(s=>CTE_ACTORS[s.kind]&&CTE_ACTORS[s.kind].team==='enemy').length;
 const fatal=detail.failures.filter(x=>!x.optional);
 const ok=checked.receipt.ok&&!detail.issues.length&&!fatal.length&&detail.normal>=expected&&detail.spawnCount===Object.keys(legacy.spawnSites??{}).length;
 const result={stage:n,seed:plan.seed,ok,strict:checked.receipt.ok,expectedEnemy:expected,normalEnemies:detail.normal,placed:detail.rows.length,spawnCount:detail.spawnCount,expectedSpawn:Object.keys(legacy.spawnSites??{}).length,failures:detail.failures,issues:detail.issues,fallbackAnchors:detail.fallbackAnchors,diagnostics:checked.receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass'),blockers:conf.blockers??[],campaign:'UNVERIFIED'};
 if(!ok)return {result,map,receipt:checked.receipt,detail};
 const folder=path(n);
 await write(folder+'/plan.mapplan.json',plan);
 await write(folder+'/draft.hmap.json',draft);
 await write(folder+'/draft.receipt.json',draftReceipt);
 await write(folder+'/final.hmap.json',map);
 await write(folder+'/final.receipt.json',checked.receipt);
 await write(folder+'/campaign.json',detail.manifest);
 await write(folder+'/refinement.json',{rows:detail.rows,failures:detail.failures,source:'common editor placement functions; no raw height authoring'});
 await write(evidence(n)+'/technical.json',result);
 return {result,map,receipt:checked.receipt,detail};
}
const attempts=[];
await fs.mkdir(evidence(stage),{recursive:true});
try {
if(stage===3){
 const original=await read(previous+'/stage03.hmap.json');
 const originalDraft=await read(previous+'/stage03.draft.hmap.json');
 const plan=await read(previous+'/selected.final-plan.json');
 const prior=original.entities.filter(x=>x.kind==='unit');
 const base={...original,entities:original.entities.filter(x=>x.kind!=='unit')};
 const g=await assess(base,plan);
 const final=await finalize(3,base,plan,g.receipt,cfg,prior);
 attempts.push(final.result);
 if(final.result.ok){await write(path(3)+'/original-v4-draft.hmap.json',originalDraft);await write(path(3)+'/original-v4-plan.json',await read(previous+'/selected.mapplan.json'));}
 else throw Error('03 binding validation failed');
}else{
 const seeds=stage===7?[cfg.plan.seed,129519,129173]:[cfg.plan.seed,129519,519078];
 for(const seed of [...new Set(seeds)]){
  const plan=structuredClone({...cfg.plan,seed});
  console.log('Generate',stage,seed);
  global.gc?.();
  await write(evidence(stage)+'/attempts.json',[...attempts,{stage,seed,pending:true}]);
  let g;
  try{g=generateMapDraft(plan,catalog);}catch(e){attempts.push({stage,seed,ok:false,error:e.stack??String(e)});continue;}
  if(!g.receipt.ok||!g.packet){attempts.push({stage,seed,ok:false,generation:false,diagnostics:g.receipt.diagnostics.filter(x=>x.hard&&x.status!=='pass'),routes:g.receipt.routes.filter(x=>!x.connected).map(x=>({id:x.id,xy:x.xy,reason:x.reason,issues:x.issues}))});continue;}
  g.receipt.packetRevision=await mapDraftPacketRevision(g.packet);
  let final;
  try{final=await finalize(stage,g.map,plan,g.receipt,cfg);attempts.push(final.result);}catch(e){attempts.push({stage,seed,ok:false,error:e.stack??String(e)});continue;}
  if(!final.result.ok)continue;
  if(stage===10){
   const shared=structuredClone(final.map);
   // The shared region is generated once; static terrain/water/materials/props are copied
   // byte for byte. Actor rows and stage play bounds/metadata alone are changed.
   shared.entities=shared.entities.filter(x=>x.kind!=='unit');shared.mapId='act1-09-cte3';shared.playBounds=cfg.stage9.playBounds;
   shared.environment={...shared.environment,title:cfg.stage9.title,look:'afternoon'};
   const inBounds=a=>a.xy[0]>=shared.playBounds[0]&&a.xy[0]<=shared.playBounds[2]&&a.xy[1]>=shared.playBounds[1]&&a.xy[1]<=shared.playBounds[3];
   const p9={...plan,mapId:shared.mapId,title:cfg.stage9.title,look:'afternoon',playBounds:shared.playBounds};
   p9.anchors=plan.anchors.filter(inBounds);
   const ids=new Set(p9.anchors.map(a=>a.id));
   p9.routes=plan.routes.filter(r=>[r.from,r.to,...r.via].every(id=>ids.has(id)));
   const rids=new Set(p9.routes.map(r=>r.id));
   p9.constraints=plan.constraints.filter(c=>c.kind==='anchorValid'?ids.has(c.ref):c.kind==='routeConnected'?rids.has(c.ref):true);
   const check=await assess(shared,p9);
   const f9=await finalize(9,shared,p9,check.receipt,{...cfg.stage9,props:[]});
   attempts.push(f9.result);
   if(!f9.result.ok)throw Error('09 shared terrain actor binding failed');
   const identical=['terrain','water','structures'].every(k=>serializeCteMap(f9.map[k])===serializeCteMap(final.map[k]))&&serializeCteMap(f9.map.entities.filter(x=>x.kind!=='unit'))===serializeCteMap(final.map.entities.filter(x=>x.kind!=='unit'));
   await write(evidence(9)+'/shared-with-10.json',{identical,sharedMap:final.map.mapId,sourceSeed:seed});
   if(!identical)throw Error('09/10 shared terrain changed');
  }
  break;
 }
 if(!attempts.some(a=>a.stage===stage&&a.ok))throw Error('No technical candidate passed');
}
}finally{await write(evidence(stage)+'/attempts.json',attempts);}
