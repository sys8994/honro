// MR-MAP only: use the existing CTE editor's resize/extend, plateau, grade, placement and validation.
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const imp=p=>import(pathToFileURL(resolve(p)));
const {resizeMap,createTerrainStroke,setMapBounds}=await imp('topview/editor/terrain-edit.mjs');
const {gradeTerrain}=await imp('topview/editor/guide-terrain.mjs');
const {buildCtePacket,cteTerrainTopology,cteBounds,serializeCteMap}=await imp('topview/src/cte/map.mjs');
const {createEditorPlacements}=await imp('topview/editor/placement-edit.mjs');
const {indexMapRows,writeMapRow}=await imp('topview/editor/document.mjs');
const {assessMapDraft,mapDraftPacketRevision}=await imp('topview/editor/map-draft.mjs');
const [stageArg,root,output]=process.argv.slice(2);
const stage=Number(stageArg),tag=n=>String(n).padStart(2,'0');
const folder=(n,base=root)=>base+'/topview/editable/cte/act1-'+tag(n);
const evidence=n=>output+'/topview/evidence/mr-map/'+tag(n);
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const write=async(p,o)=>{await fs.mkdir(resolve(p,'..'),{recursive:true});await fs.writeFile(p,serializeCteMap(o));};
const catalog=await read('topview/editable/terrain/doodads.json');
const configs={
 1:{name:'고개 아래 주막',side:'west',expand:18,center:[-3.8,46.8],special:true,
    props:[['hut',-7,4,1.3,0],['shed',-7,-4,.9,0],['firewood-stack',-2.6,4.8,1.05,0],['cargo_basket',-2.5,3.8,1.0,0],['cargo_crate',-1.8,-4.6,1.0,0],['cut-log',-1.1,-3.8,1.2,0],['cut-log',1.1,3.8,1.0,0],['palisade',1.5,-5,1.2,1.57],['terrace_wall',1.5,5,1,1.57],['stone_lantern',-1.8,4.7,1,0],['jangseung-worn',4.8,2.2,.85,0]],
    scene:'A 주막 마당·생활 짐 → B 낮은 담장 끝과 장승 → C 숲 그늘·첫 전투 방향. 실제 처마등/평상/주모는 아래 소켓에 연결.'},
 3:{name:'서낭나루 내려가는 길',side:'west',expand:16,center:[-6,34],props:[['cargo_crate',-3,-4.5],['cargo_sack',-2,-4.2],['cut-log',0,4.6],['jangseung-quiet',2,4.4],['pine_a',-4,5.1]],scene:'나루의 강·잔교·창고 쪽을 바라보는 높은 안전 접근부.'},
 4:{name:'북문 바깥 길목',side:'south',expand:15,center:[49,87.5],props:[['palisade',-3,4.6,1.2,0],['cargo_sack',-2,-4.5],['grain_cart',-4,-4.8,.9,0],['cut-log',1,4.6],['jangseung-worn',3,-4.8]],scene:'목책과 피란민 짐. 산문 방어 이전의 잠시 숨 고르는 장소.'},
 5:{name:'폭포 아래 바위턱',side:'south',expand:15,center:[16,89.5],props:[['rock_large',-4,4.6,1.15],['pine_a',-4,-4.7],['cut-log',1,4.5],['cargo_sack',-2,-4.4],['seonang-cairn',3,-4.6]],scene:'안정된 마른 바위턱. 북동쪽 15m 폭포 방향. 실제 물막 사격창/의식터와 분리.'},
 6:{name:'나무다리 위 길목',side:'west',expand:16,center:[-6,58],props:[['pine_b',-4,4.6],['firewood-stack',-3,-4.6],['cargo_sack',-1,-4.4],['cut-log',1,4.6],['jangseung-watch',3,-4.7]],scene:'협곡·교량 쪽을 향하는 안전한 접근 사면, 운반 짐 흔적.'},
 7:{name:'북문 쉼터',side:'west',expand:16,center:[-6,110],props:[['hut',-5,-5.2,.85,0],['terrace_wall',-1,4.8],['cargo_basket',-2,-4.5],['cut-log',1,4.5],['jangseung-quiet',3,-4.7]],scene:'민가와 담장, 당산나무를 향하는 접근부. 구조 이전.'},
 8:{name:'창고 앞 길목',side:'east',expand:16,center:[142,89],props:[['shed',-5,4.8,1.1,0],['cargo_crate',-2,-4.5],['cargo_sack',-2,4.5],['cut-log',1,-4.6],['firewood-stack',-4,-4.6]],scene:'목조 창고와 낡은 화물·자루, 전투 접근·상여 하강로와 분리.'},
 9:{name:'아랫마당 길목',side:'west',expand:16,center:[-6,87],props:[['terrace_wall',-3,4.6,1.3,1.57],['stone_lantern',1,4.7],['pine_b',-4,-4.8],['seonang-cairn',2,-4.7],['cut-log',-1,-4.6]],scene:'사찰 담장·석등·소나무. 신수/붉은 실 방향, 10장 동일 지형 외곽에서 휴식 비활성.'}
};
if(!configs[stage])throw Error('Only 01,03–09 author rest; 02/10 direct');
const cfg=configs[stage],eps=1e-6;
const old=await read(folder(stage)+'/final.hmap.json'),plan=await read(folder(stage)+'/plan.mapplan.json'),campaign=await read(folder(stage)+'/campaign.json'),oldReceipt=await read(folder(stage)+'/final.receipt.json');
const base=buildCtePacket(old,catalog,{draft:true}),bounds=cteBounds(old).terrainBounds,pb=[...old.playBounds];
const oldStart=campaign.anchors.start;
function resolveAnchor(x){return typeof x==='string'?resolveAnchor(campaign.anchors[x]):Array.isArray(x)?x:x.xy;}
const start=resolveAnchor(oldStart),sourceSurface=old.terrain.surfaceId;
const actualStart=base.editorSupportMovement.surfaceAt(...start,Infinity,sourceSurface);
if(!actualStart)throw Error('canonical start unsupported');
const inside=(p,b=pb)=>p[0]>=b[0]-eps&&p[0]<=b[2]+eps&&p[1]>=b[1]-eps&&p[1]<=b[3]+eps;
const same=(a,b)=>serializeCteMap(a)===serializeCteMap(b);
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const r2=n=>Math.round(n*1000)/1000;
const xyz=p=>[r2(p.x),r2(p.y),r2(p.z)];
const fullBounds=m=>cteBounds(m).terrainBounds;
const unit=(dx,dy)=>{const d=Math.hypot(dx,dy);return [dx/d,dy/d];};
const heading=cfg.side==='west'?[1,0]:cfg.side==='east'?[-1,0]:[0,-1];
const tangent=[-heading[1],heading[0]];
const shifted=(c,f,s)=>[c[0]+heading[0]*f+tangent[0]*s,c[1]+heading[1]*f+tangent[1]*s];
function cells(map,rect){
 const {grid:{width,height,cellMeters:m,origin:[x,y]}}=map;
 const result=[];
 for(let j=Math.max(0,Math.ceil((rect[1]-y)/m-eps));j<Math.min(height,Math.floor((rect[3]-y)/m+eps));j++)
  for(let i=Math.max(0,Math.ceil((rect[0]-x)/m-eps));i<Math.min(width,Math.floor((rect[2]-x)/m+eps));i++)result.push([i,j]);
 return result;
}
function rectAround(c,f,s){const corners=[shifted(c,-f,-s),shifted(c,f,s)];return [Math.min(corners[0][0],corners[1][0]),Math.min(corners[0][1],corners[1][1]),Math.max(corners[0][0],corners[1][0]),Math.max(corners[0][1],corners[1][1])];}
function worldToRect(map,r){
 const {origin:[x,y],cellMeters:m,width,height}=map.grid;
 const a=Math.max(0,Math.ceil((r[0]-x)/m-eps)),b=Math.max(0,Math.ceil((r[1]-y)/m-eps)),c=Math.min(width,Math.floor((r[2]-x)/m+eps)),d=Math.min(height,Math.floor((r[3]-y)/m+eps));
 return {x:a,y:b,width:c-a,height:d-b};
}
function outsideRect(r,b=pb){return r[2]<=b[0]-eps||r[0]>=b[2]+eps||r[3]<=b[1]-eps||r[1]>=b[3]+eps;}
function extensionSide(map){
 const m=map.grid.cellMeters,k=Math.ceil(cfg.expand/m);
 return resizeMap(map,map.grid.width+(cfg.side==='south'?0:k),map.grid.height+(cfg.side==='south'?k:0),cfg.side==='west'?'top-right':'top-left',{
  expandPlayBounds:false,extend:{preset:'rolling',range:1.6,correlation:12,detail:23,seed:9200+stage,material:'adjacent'}
 }).map;
}
function flatten(map,rect,z,transition){
 if(!outsideRect([rect[0]-transition,rect[1]-transition,rect[2]+transition,rect[3]+transition]))throw Error('camp pad would touch play bounds');
 const a=cells(map,rect);
 if(!a.length)throw Error('empty camp pad');
 createTerrainStroke(map).apply(a,{tool:'plateau',level:z,plateauTransition:transition});
 createTerrainStroke(map).apply(a,{tool:'material',material:'dirt'});
}
function fullPacket(map){return buildCtePacket(setMapBounds(map,{playBounds:fullBounds(map)}),catalog,{draft:true});}
function onGround(packet,p){return packet.editorMovement.surfaceAt(...p,Infinity,sourceSurface);}
function checkCombat(before,after,oldBounds=pb){
 const t0=cteTerrainTopology(before),t1=cteTerrainTopology(after),g=before.grid,m=g.cellMeters,[ox,oy]=g.origin,[nx,ny]=after.grid.origin;
 const dx=Math.round((ox-nx)/m),dy=Math.round((oy-ny)/m);
 let changed=0,count=0,mat=0,voids=0,maxDelta=0;
 for(let j=0;j<g.height;j++)for(let i=0;i<g.width;i++){
   if(!inside([ox+(i+.5)*m,oy+(j+.5)*m],oldBounds))continue;
   count++;
   const a=t0.cell(i,j),b=t1.cell(i+dx,j+dy);
   if((a<0)!==(b<0)){voids++;continue;}
   if(a<0)continue;
   if(before.terrain.materials[a]!==after.terrain.materials[b])mat++;
   for(const [u,v] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]]){
      const z=t0.corner(u,v,a)[2],q=t1.corner(u+dx,v+dy,b)[2],delta=Math.abs(z-q);
      if(delta>eps){changed++;maxDelta=Math.max(maxDelta,delta);}
   }
 }
 const retained=before.entities.filter(e=>inside([e.x,e.y],oldBounds));
 const entityDiff=retained.filter(e=>{const a=after.entities.find(r=>r.id===e.id);return !a||a.asset!==e.asset||Math.abs(a.x-e.x)>eps||Math.abs(a.y-e.y)>eps||a.rotation!==e.rotation||a.scale!==e.scale||a.team!==e.team;}).map(e=>e.id);
 const waterKeys=(map)=>map.water.map(w=>({id:w.id,level:w.level,flow:w.flow,wet:(w.halves??w.cells.flatMap(p=>[[...p,0],[...p,1]])).map(([i,j,h])=>[r2(map.grid.origin[0]+(i+.5)*m),r2(map.grid.origin[1]+(j+.5)*m),h]).filter(p=>inside(p,oldBounds)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2])})).sort((a,b)=>a.id.localeCompare(b.id));
 const waterSame=same(waterKeys(before),waterKeys(after));
 const structuresSame=same(before.structures,after.structures);
 return {ok:!changed&&!mat&&!voids&&!entityDiff.length&&waterSame&&structuresSame&&same(before.playBounds,after.playBounds),cells:count,changedCorners:changed,maxDelta,materialChanges:mat,voidChanges:voids,changedEntityIds:entityDiff,waterSame,structuresSame,playBoundsSame:same(before.playBounds,after.playBounds)};
}
function clearExterior(map,rect,removed){
 const ids=new Set(map.entities.filter(e=>e.generatedBy&&e.kind==='doodad'&&!inside([e.x,e.y])&&inside([e.x,e.y],rect)).map(e=>e.id));
 for(const id of ids)removed.push(id);
 map.entities=map.entities.filter(e=>!ids.has(e.id));
}
function routeBetween(packet,from,to,r=.28){
 const a=onGround(packet,from),b=onGround(packet,to);
 if(!a||!b)return [];
 const mov=packet.editorMovement;
 const result=mov.route(a,b,r,{maxVisited:12000,occupied:(p)=>mov.waterDepth(p)>.04});
 if(!result.points.length)return [];
 const points=[a,...result.points];
 if(points.slice(1).some((p,i)=>!mov.walk(points[i],p,r).complete||!mov.walk(p,points[i],r).complete))return [];
 return points;
}
function denseRoute(packet,points){
 const out=[points[0]];
 for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.3));
   for(let k=1;k<=n;k++){const f=k/n,p=packet.editorMovement.surfaceAt(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,Infinity,a.surfaceId)??packet.editorMovement.surfaceAt(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);if(!p)throw Error('missing route support');out.push(p);}
 }
 return out;
}
const length=points=>points.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-points[i].x,p.y-points[i].y,p.z-points[i].z),0);
const downhill=points=>points.slice(1).reduce((s,p,i)=>s+Math.max(0,points[i].z-p.z),0);
function paintOutsideRoute(map,points){
 const {grid:{width,height,origin:[ox,oy],cellMeters:m}}=map,paint=[];
 const dseg=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p[0]-a.x)*dx+(p[1]-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a.x-t*dx,p[1]-a.y-t*dy);};
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const p=[ox+(i+.5)*m,oy+(j+.5)*m];if(inside(p))continue;
  if(points.slice(1).some((b,k)=>dseg(p,points[k],b)<.85))paint.push([i,j]);
 }
 createTerrainStroke(map).apply(paint,{tool:'material',material:'path'});
}
function propsAt(map,center,departure,route,cfg){
 const packet=fullPacket(map),indexed=indexMapRows(map),editor=createEditorPlacements(packet,catalog,indexed);
 const out=[],failed=[];
 const pre=sampleCamp({editorMovement:editor.movement},center);
 if(!pre)throw Error('camp support failed before prop placement');
 const core=rectAround(center,3.25,3.25),bp=fullBounds(map);
 const place=(asset,f,s,scale=1,rotation=0,index)=>{
  const p=shifted(center,f,s),def=catalog[asset],rad=Math.max(def.rx/40,def.ry/27.5)*scale;
  const id='rest-'+tag(stage)+'-prop-'+String(index+1).padStart(2,'0'),offsets=[[0,0]];
  for(let r=.6;r<=3.6;r+=.6)for(let k=0;k<12;k++)offsets.push([r*Math.cos(k*Math.PI/6),r*Math.sin(k*Math.PI/6)]);
  for(const [dx,dy] of offsets){
   const x=r2(p[0]+dx),y=r2(p[1]+dy);
   if(!outsideRect([x-rad,y-rad,x+rad,y+rad])||!inside([x-rad,y-rad],bp)||!inside([x+rad,y+rad],bp))continue;
   if(inside([x,y],[core[0]-rad*.85,core[1]-rad*.85,core[2]+rad*.85,core[3]+rad*.85]))continue;
   if(route.some(q=>Math.hypot(q.x-x,q.y-y)<rad+1.0)||dist([x,y],departure)<rad+1.0)continue;
   const g=packet.editorSupportMovement.surfaceAt(x,y,Infinity,sourceSurface);
   if(!g||packet.editorSupportMovement.waterDepth(g)>.025)continue;
   const row={id,kind:'doodad',asset,x,y,rotation,scale,surfaceId:sourceSurface};
   const v=editor.preview(row);if(v.issue)continue;
   writeMapRow(map,indexed,'entities',id,row);editor.update(new Set([id]),indexed);
   if(!sampleCamp({editorMovement:editor.movement},center)){writeMapRow(map,indexed,'entities',id,null);editor.update(new Set([id]),indexed);continue;}
   out.push({id,asset,x,y,z:v.row.z,scale,rotation});return;
  }
  failed.push({asset,target:p,id});
 };
 cfg.props.forEach((p,i)=>place(p[0],p[1],p[2],p[3]??1,p[4]??0,i));
 return {placed:out,failed,issues:editor.issues()};
}
function sampleCamp(packet,c){
 const arr=[];
 for(let f=-3;f<=3;f+=1)for(let s=-3;s<=3;s+=1){
  const at=shifted(c,f,s),p=onGround(packet,at);
  if(!p||packet.editorMovement.waterDepth(p)>.025||!packet.editorMovement.canStand(p,.32))return null;
  arr.push(p.z);
 }
 return {samples:arr.length,min:r2(Math.min(...arr)),max:r2(Math.max(...arr)),delta:r2(Math.max(...arr)-Math.min(...arr))};
}
const attempts=[];
let selected;
for(const off of [0,-2,2,-4,4]){
 try{
  let map=extensionSide(old);
  const center=shifted(cfg.center,0,off),departure=shifted(center,stage===1?2.8:2.5,0);
  const removed=[],commands=[{operation:'resizeMap+extendTerrain',side:cfg.side,oldGrid:old.grid,newGrid:map.grid}];
  const pad=stage===1?rectAround(shifted(center,-2.5,0),7.6,7.4):rectAround(center,4.5,5.8);
  const edge=cfg.side==='west'?[bounds[0]+.1,center[1]]:cfg.side==='east'?[bounds[2]-.1,center[1]]:[center[0],bounds[3]-.1];
  const edgeSupport=base.editorSupportMovement.surfaceAt(...edge,Infinity,sourceSurface);
  const z=stage===1?r2(actualStart.z-.9):r2((edgeSupport?.z??actualStart.z)-.08);
  clearExterior(map,[pad[0]-3,pad[1]-3,pad[2]+3,pad[3]+3],removed);
  if(stage===1)clearExterior(map,[-2,center[1]-2,6.39,center[1]+2],removed);
  flatten(map,pad,z,stage===1?2:2.4);
  commands.push({operation:'plateau',rect:pad,level:z,transition:stage===1?2:2.4,material:'dirt'});
  if(stage===1){
   const work=setMapBounds(map,{playBounds:fullBounds(map)});
   const endX=4.8,endY=center[1],goal=base.editorSupportMovement.surfaceAt(endX,endY,Infinity,sourceSurface);
   const endZ=goal?.z??actualStart.z-.08;
   const points=[[departure[0],departure[1],z],[1.4,endY,z+(endZ-z)*.42],[3.2,endY,z+(endZ-z)*.73],[endX,endY,endZ]];
   const r=worldToRect(work,[Math.min(pad[0],departure[0]-4),center[1]-4,6.4,center[1]+4]);
   const g=gradeTerrain(work,points,{rect:r,width:1.7,maxSlope:17,actorRadius:.27,paint:true,catalog});
   commands.push({operation:'gradeTerrain',points,width:1.7,rect:r,complete:!!g.map&&!(g.issues??[]).length,issues:g.issues??[]});
   if(g.map){const q=setMapBounds(g.map,{playBounds:pb});if(checkCombat(old,q).ok)map=q;}
  }
  let full=fullPacket(map);
  let route=routeBetween(full,departure,start);
  if(!route.length){
   // Use existing local terrain tools only in the exterior. Keep all combat geometry untouched.
   const target=cfg.side==='west'?[pb[0]-map.grid.cellMeters*1.8,center[1]]:cfg.side==='east'?[pb[2]+map.grid.cellMeters*1.8,center[1]]:[center[0],pb[3]+map.grid.cellMeters*1.8];
   const p=onGround(full,target);
   if(!p)throw Error('exterior approach has no ground');
   const rect=cfg.side==='west'?[fullBounds(map)[0],center[1]-6,pb[0],center[1]+6]:cfg.side==='east'?[pb[2],center[1]-6,fullBounds(map)[2],center[1]+6]:[center[0]-6,pb[3],center[0]+6,fullBounds(map)[3]];
   const work=setMapBounds(map,{playBounds:fullBounds(map)});
   const g=gradeTerrain(work,[[...departure,z],xyz(p)],{rect:worldToRect(work,rect),width:1.7,maxSlope:28,actorRadius:.27,paint:true,catalog});
   commands.push({operation:'gradeTerrain-approach',rect,points:[[...departure,z],xyz(p)],complete:!!g.map&&!(g.issues??[]).length,issues:g.issues??[]});
   if(g.map){const q=setMapBounds(g.map,{playBounds:pb});if(checkCombat(old,q).ok)map=q;}
   full=fullPacket(map);route=routeBetween(full,departure,start);
  }
  if(!route.length)throw Error('actual departure-to-start walk failed');
  const firstDense=denseRoute(full,route),len=length(firstDense),routeStart=route[0],routeEnd=route.at(-1);
  if(stage===1&&(len<9.6||len>14.4||routeEnd.z-routeStart.z<.6||routeEnd.z-routeStart.z>1.5))throw Error('01 walk length or rise outside signature target: '+len+'m / '+(routeEnd.z-routeStart.z)+'m');
  paintOutsideRoute(map,route);
  const placements=propsAt(map,center,departure,route,cfg);
  if(placements.issues.length)throw Error('placement errors: '+JSON.stringify(placements.issues.slice(0,3)));
  if(stage===1&&!placements.placed.some(p=>p.asset==='hut'))throw Error('tavern hut was not placed');
  if(placements.placed.length<3)throw Error('not enough distinctive environment props');
  full=fullPacket(map);
  const usable=sampleCamp(full,center);
  if(!usable||usable.delta>.45)throw Error('usable camp 6x6 support failed');
  route=routeBetween(full,departure,start);if(!route.length)throw Error('props blocked departure');
  const measured=denseRoute(full,route),finalLen=length(measured),rise=route.at(-1).z-route[0].z;
  if(stage===1&&(finalLen<9.6||finalLen>14.4||rise<.6||rise>1.5||downhill(measured)>.28))throw Error('final 01 route length/rise/downhill invalid '+JSON.stringify({len:finalLen,rise,downhill:downhill(measured)}));
  const fixed=buildCtePacket(map,catalog,{draft:true});
  const centerPoint=onGround(full,center);
  const oldMovement=fixed.editorMovement;
  if(oldMovement.canStand(centerPoint,.32))throw Error('combat movement unexpectedly allowed at rest center');
  const check=checkCombat(old,map);
  if(!check.ok)throw Error('combat preservation failed '+JSON.stringify(check));
  const locId='rest-act1-'+tag(stage),rect=rectAround(center,4,4);
  if(!outsideRect(rect))throw Error('rest rect overlaps play');
  const note=cfg.name+' · MAP-REST MR-MAP. 다음 장 접근부의 안전한 실제 Extension; '+cfg.scene+' 자동 공통 세트는 MR-1 소유. canonical start '+JSON.stringify(start)+'. 실제 measured world XY/Z 및 route는 rest-authoring.receipt.json 참조. 이 Note는 runtime parser용이 아님.';
  map.locations.push({id:locId,name:cfg.name,rect:{x:rect[0],y:rect[1],width:rect[2]-rect[0],height:rect[3]-rect[1]},note});
  const sockets=stage===1?{
   // These are authoring locations, not HMAP battle units or a new runtime schema.
   innkeeper:shifted(center,-1.5,2.7),platformA:shifted(center,-.8,-3.7),platformB:shifted(center,-2.8,-3.5),
   lanternA:shifted(center,-4.8,2.8),lanternB:shifted(center,-4.8,4.0),lanternC:shifted(center,-4.8,5.2)
  }:null;
  const socketFacts={};
  if(sockets)for(const [k,p] of Object.entries(sockets)){const q=onGround(full,p);socketFacts[k]={xy:p,support:q?xyz(q):null,model:k==='innkeeper'?'village_woman candidate; dedicated tavern owner visual pending':k.startsWith('lantern')?'warm hanging lantern asset pending; monster lantern forbidden':'pyeongsang asset pending'};}
  const extendedPlan={...plan,grid:map.grid,playBounds:pb};
  // The original recipe, seed and draft remain intact; this is a separate assessment recipe only.
  const assessment=assessMapDraft(map,extendedPlan,catalog);
  if(!assessment.receipt.ok||!assessment.packet)throw Error('original mission/terrain assessment failed: '+JSON.stringify(assessment.receipt.diagnostics.filter(x=>x.hard&&x.status!=='pass').slice(0,8)));
  assessment.receipt.packetRevision=await mapDraftPacketRevision(assessment.packet);
  const oldOutlet=oldReceipt.water?.outlets??[],newOutlet=assessment.receipt.water?.outlets??[];
  const badOutlet=oldOutlet.filter(a=>a.ok&&!newOutlet.some(b=>b.id===a.id&&b.ok&&b.from===a.from&&b.to===a.to));
  if(badOutlet.length)throw Error('original hydrology connection changed');
  const cam={target:xyz(centerPoint),directionTowardStart:heading,suggestedPitchDegrees:stage===1?34:40,suggestedSpanMeters:stage===1?18:23,terrainBounds:fullBounds(map),note:'camera proposal only; runtime owns final framing and clipping'};
  const result={ok:true,stage,locationId:locId,name:cfg.name,sourceMapId:old.mapId,sourcePacketRevision:oldReceipt.packetRevision,packetRevision:assessment.receipt.packetRevision,
    sourceGrid:old.grid,grid:map.grid,playBounds:pb,oldCameraBounds:cteBounds(old).cameraBounds,combatPreservation:check,commands,removedExteriorGeneratedIds:[...new Set(removed)],usable6x6:usable,center:xyz(centerPoint),heading,
    departure:{from:xyz(route[0]),to:xyz(route.at(-1)),route:route.map(xyz),length:r2(finalLen),rise:r2(rise),downhill:r2(downhill(measured)),samples:measured.map(xyz),verifiedBidirectional:true,secondsAt1p2mps:r2(finalLen/1.2),signatureTimingActual:'NOT PLAYED'},
    assets:placements,scene:cfg.scene,cameraProposal:cam,sockets:socketFacts,
    gameplay:'NOT VERIFIED; existing campaign gates retained',runtime:'MR-1 schema/API, camera/lighting/interaction/continuity pending',
    direct:false,sharedWithStage:stage===9?10:null};
  if(stage===1)result.artBlockers=['warm hanging tavern lanterns ×2–3','two pyeongsang/raised wooden platforms','innkeeper actual model/pose/costume review; candidate village_woman only','MR-1 campfire/lighting and departure timeline'];
  selected={map,result,receipt:assessment.receipt,extendedPlan};break;
 }catch(e){attempts.push({off,error:e.message});}
}
await write(evidence(stage)+'/attempts.json',attempts);
if(!selected)throw Error('No verified rest authoring candidate: '+JSON.stringify(attempts));
const {map,result,receipt,extendedPlan}=selected;
const out=folder(stage,output);
await write(out+'/pre-rest.final.hmap.json',old);
await write(out+'/pre-rest.final.receipt.json',oldReceipt);
await write(out+'/final.hmap.json',map);
await write(out+'/final.receipt.json',receipt);
await write(out+'/rest-assessment.mapplan.json',extendedPlan);
await write(out+'/rest-authoring.receipt.json',result);
await write(evidence(stage)+'/rest-authoring.receipt.json',result);
console.log('MR-MAP',stage,JSON.stringify({center:result.center,len:result.departure.length,rise:result.departure.rise,props:result.assets.placed.length,issues:result.assets.failed,combat:result.combatPreservation}));
if(stage===1){
 const preview=setMapBounds(structuredClone(map),{playBounds:fullBounds(map)});
 const p=buildCtePacket(preview,catalog,{draft:true}),ix=indexMapRows(preview),ed=createEditorPlacements(p,catalog,ix);
 for(const [id,asset,team,xy] of [['rest-preview-seolo','seolo','player',result.departure.from.slice(0,2)],['rest-preview-innkeeper','village_woman','neutral',result.sockets.innkeeper.xy]]){
   const row={id,asset,kind:'unit',team,x:xy[0],y:xy[1],radius:.18,surfaceId:sourceSurface};const v=ed.preview(row);if(!v.issue){writeMapRow(preview,ix,'entities',id,row);ed.update(new Set([id]),ix);}
 }
 if(!ed.issues().length){await write(output+'/scratch/01-preview.hmap.json',preview);}
}
if(stage===9){
 const ten=await read(folder(10)+'/final.hmap.json'),p10=await read(folder(10)+'/plan.mapplan.json'),r10=await read(folder(10)+'/final.receipt.json');
 // One shared exterior source. Replace only the same static terrain, water and props.
 const next={...ten,grid:structuredClone(map.grid),terrain:structuredClone(map.terrain),water:structuredClone(map.water),
  structures:structuredClone(map.structures),entities:[...map.entities.filter(e=>e.kind!=='unit'),...ten.entities.filter(e=>e.kind==='unit')],
  locations:[...ten.locations.filter(e=>e.id!==result.locationId),structuredClone(map.locations.find(e=>e.id===result.locationId))]};
 if(!outsideRect([map.locations.at(-1).rect.x,map.locations.at(-1).rect.y,map.locations.at(-1).rect.x+map.locations.at(-1).rect.width,map.locations.at(-1).rect.y+map.locations.at(-1).rect.height],ten.playBounds))throw Error('shared 09 rest overlaps stage 10 combat');
 const preserve=checkCombat(ten,next,ten.playBounds);
 const parity=['grid','terrain','water','structures'].every(k=>same(map[k],next[k]))&&same(map.entities.filter(e=>e.kind!=='unit'),next.entities.filter(e=>e.kind!=='unit'));
 const pp={...p10,grid:next.grid};
 const a=assessMapDraft(next,pp,catalog);
 if(!preserve.ok||!parity||!a.receipt.ok||!a.packet)throw Error('09/10 shared parity or stage 10 assessment failed '+JSON.stringify({preserve,parity,diagnostics:a.receipt.diagnostics.filter(x=>x.hard&&x.status!=='pass').slice(0,6)}));
 a.receipt.packetRevision=await mapDraftPacketRevision(a.packet);
 const tenResult={stage:10,direct:true,restActive:false,sharedLocationId:result.locationId,sharedParity:parity,combatPreservation:preserve,packetRevision:a.receipt.packetRevision,runtime:'direct; no camp generation'};
 await write(folder(10,output)+'/pre-rest.final.hmap.json',ten);await write(folder(10,output)+'/pre-rest.final.receipt.json',r10);
 await write(folder(10,output)+'/final.hmap.json',next);await write(folder(10,output)+'/final.receipt.json',a.receipt);
 await write(folder(10,output)+'/rest-assessment.mapplan.json',pp);await write(folder(10,output)+'/rest-authoring.receipt.json',tenResult);
 await write(evidence(10)+'/rest-authoring.receipt.json',tenResult);
}
