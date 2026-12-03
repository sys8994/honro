// Stage 01 natural site survey only. No leveling, dirt painting, or prop placement.
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const imp=p=>import(pathToFileURL(resolve(p)));
const {resizeMap,generateTerrain,setMapBounds}=await imp('topview/editor/terrain-edit.mjs');
const {draftScatter,draftSurface}=await imp('topview/editor/map-draft-ecology.mjs');
const {buildCtePacket,cteBounds,cteTerrainTopology,serializeCteMap}=await imp('topview/src/cte/map.mjs');
const {createEditorPlacements}=await imp('topview/editor/placement-edit.mjs');
const {indexMapRows}=await imp('topview/editor/document.mjs');
const out=process.argv[2],only=process.argv[3],baseDir='topview/editable/cte/act1-01';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const write=async(p,o)=>{await fs.mkdir(resolve(p,'..'),{recursive:true});await fs.writeFile(p,serializeCteMap(o));};
const original=await read(baseDir+'/pre-rest.final.hmap.json'),recipe=await read(baseDir+'/plan.mapplan.json'),catalog=await read('topview/editable/terrain/doodads.json');
const pb=original.playBounds,step=original.grid.cellMeters,sid=original.terrain.surfaceId,start=[11.2,46.8];
const same=(a,b)=>serializeCteMap(a)===serializeCteMap(b),round=n=>Math.round(n*1000)/1000;
const inside=(x,y,r)=>x>=r[0]&&y>=r[1]&&x<=r[2]&&y<=r[3];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const variants=[
 {id:'A-context',description:'Original terrain context extension, no regeneration of old strip',seed:9201,preset:'rolling',range:1.6,correlation:12,detail:23},
 {id:'B-foothill',description:'Broad gently rolling western foothill, locally generated before choosing any site',seed:129061+831,preset:'rolling',range:2.8,base:-.55,correlation:16,detail:24,direction:-20,patch:true},
 {id:'C-valley',description:'Lower oblique fold at western mountain foot, local generated landform',seed:129061+1447,preset:'valley',range:2.5,base:-.65,correlation:16,detail:29,direction:64,patch:true}
];
function preservation(map){
 const a=cteTerrainTopology(original),b=cteTerrainTopology(map),g=original.grid,k=Math.round(-map.grid.origin[0]/step);
 let changed=0,materials=0,voids=0;
 for(let j=0;j<g.height;j++)for(let i=0;i<g.width;i++){
  if(!inside((i+.5)*step,(j+.5)*step,pb))continue;
  const c=a.cell(i,j),d=b.cell(i+k,j);
  if((c<0)!==(d<0)){voids++;continue;}if(c<0)continue;
  if(original.terrain.materials[c]!==map.terrain.materials[d])materials++;
  for(const [x,y] of [[i,j],[i+1,j],[i,j+1],[i+1,j+1]])if(Math.abs(a.corner(x,y,c)[2]-b.corner(x+k,y,d)[2])>1e-6)changed++;
 }
 // Extending west shifts the grid indices of cliff attachments but not their world anchors.
 const retained=(e,q)=>{
  if(!q)return false;
  if(e.attachment?.kind!=='cliff')return same(e,q);
  const u=e.attachment,v=q.attachment;
  if(!v||v.kind!=='cliff'||u.edge.axis!==v.edge.axis||u.edge.x!==v.edge.x-k||u.edge.y!==v.edge.y||u.side!==v.side||Math.abs(u.along-v.along)>1e-7||Math.abs(u.heightRatio-v.heightRatio)>1e-7)return false;
  return same(e,{...q,attachment:{...v,edge:{...v.edge,x:v.edge.x-k},along:u.along,heightRatio:u.heightRatio}});
 };
 const entities=original.entities.filter(e=>inside(e.x,e.y,pb)).filter(e=>!retained(e,map.entities.find(q=>q.id===e.id))).map(e=>e.id);
 const water=original.water.map(w=>{const q=map.water.find(a=>a.id===w.id);return q&&w.level===q.level&&same(w.cells,q.cells.map(([x,y])=>[x-k,y]))&&same(w.halves??[],(q.halves??[]).map(([x,y,z])=>[x-k,y,z]));}).every(Boolean);
 return {ok:!changed&&!materials&&!voids&&!entities.length&&water&&same(original.structures,map.structures)&&same(pb,map.playBounds),changed,materials,voids,entities,water,structures:same(original.structures,map.structures),playBounds:same(pb,map.playBounds)};
}
function make(v){
 let map=resizeMap(original,original.grid.width+40,original.grid.height,'top-right',{expandPlayBounds:false,extend:{preset:v.preset,seed:v.seed,range:v.range,correlation:v.correlation,detail:v.detail,material:'adjacent'}}).map;
 const ops=[{operation:'resizeMap+extendTerrain',addedWest:32,seed:v.seed,preset:v.preset,range:v.range,correlation:v.correlation,detail:v.detail}];
 if(v.patch){
  // Only the west exterior; shared boundary x=5.6m and north/south seams are protected by generator.
  const rect={x:0,y:32,width:47,height:44};
  map=generateTerrain(map,{preset:v.preset,mode:'replace',range:v.range,base:v.base,correlation:v.correlation,detail:v.detail,direction:v.direction,seed:v.seed,rect});
  ops.push({operation:'generateTerrain',preset:v.preset,rect,base:v.base,range:v.range,correlation:v.correlation,detail:v.detail,direction:v.direction,seed:v.seed});
 }
 let packet=buildCtePacket(map,catalog,{draft:true});const rejected=new Set(packet.diagnostics.filter(d=>d.kind==='entities').map(d=>d.id));
 const removed=map.entities.filter(e=>rejected.has(e.id)&&e.kind==='doodad'&&e.generatedBy&&!inside(e.x,e.y,pb)).map(e=>e.id);
 if(removed.length)map.entities=map.entities.filter(e=>!removed.includes(e.id));
 packet=buildCtePacket(map,catalog,{draft:true});
 if(packet.diagnostics.length)throw Error('candidate invalid '+JSON.stringify(packet.diagnostics.slice(0,4)));
 // Regional texture and ecology use existing natural tools; no dirt pad or road.
 const tex={...recipe,seed:v.seed,regions:[],surface:{slopeDegrees:29,transitionDegrees:10,shoreMeters:1.3}};
 map=draftSurface(map,tex,{catalog,protectedAt:(x,y)=>x>=0,report:{}});
 // No changes to existing authored material, including boundary cells.
 const protect=preservation(map);if(!protect.ok)throw Error('preservation '+JSON.stringify(protect));
 return {map,ops,removed,protect};
}
// Coarse screening and at most 4 site candidates / variant. No A* search.
function survey(map,v){
 const full=setMapBounds(map,{playBounds:cteBounds(map).terrainBounds}),packet=buildCtePacket(full,catalog,{draft:true});
 const mov=packet.editorMovement,editor=createEditorPlacements(packet,catalog,indexMapRows(full));
 const ground=(x,y)=>mov.surfaceAt(x,y,Infinity,sid),slope=q=>q?Math.acos(Math.max(-1,Math.min(1,q.normal.z)))*180/Math.PI:999;
 const safe=(p,r=.22,max=25)=>p&&slope(p)<=max&&mov.waterDepth(p)<.025&&mov.canStand(p,r);
 const goal=ground(...start),quick=[];
 for(let y=36;y<=57;y+=1.1)for(let x=-3.6;x<=4.8;x+=.9){
  const d=dist([x,y],start);
  if(d<9.6||d>13.9)continue;
  const a=ground(x,y);
  if(!safe(a,.28,20)||a.z>goal.z-.14)continue;
  const near=[[-1,-.8],[0,-1.4],[1.1,-.7],[-1.2,.9],[0,1.4],[1.1,.9]].map(([u,w])=>ground(x+u,y+w));
  const count=near.filter(p=>safe(p,.2,25)).length;
  if(count<4)continue;
  quick.push({a,standing:count,rank:Math.abs(goal.z-a.z-.65)*2.5+Math.abs(d-12)*.4+(6-count)*.25});
 }
 quick.sort((a,b)=>a.rank-b.rank);
 const shortlisted=[];
 // Spatially diverse shortlist, not dozens of adjacent points.
 for(const c of quick){if(shortlisted.every(q=>dist([q.a.x,q.a.y],[c.a.x,c.a.y])>2.1))shortlisted.push(c);if(shortlisted.length===4)break;}
 let tests=0;const measured=[];
 for(const c of shortlisted){
  const a=c.a,x=a.x,y=a.y,house=[];
  for(const [hx,hy] of [[x-4.2,y-2.8],[x-3.8,y+3.4],[x-4.6,y],[x-1.5,y-4.9],[x-1.5,y+4.9]]){
   if(hx+2.5>=pb[0])continue;
   const p=ground(hx,hy);if(!p||slope(p)>25||mov.waterDepth(p)>.025)continue;
   const support=[-1,0,1].flatMap(i=>[-1,0,1].map(j=>ground(hx+i,hy+j)?.z));
   if(support.some(z=>!Number.isFinite(z)))continue;
   const relief=Math.max(...support)-Math.min(...support);
   const rotation=Math.atan2(x-hx,y-hy);
   const check=editor.preview({id:'survey-hut',kind:'doodad',asset:'hut',x:hx,y:hy,surfaceId:sid,rotation,scale:.93});
   if(!check.issue||relief<.7&&check.issue.includes('slope'))house.push({xy:[round(hx),round(hy)],z:round(p.z),rotation,needsFoundation:!!check.issue,foundationRelief:round(relief),issue:check.issue});
  }
  house.sort((p,q)=>Number(p.needsFoundation)-Number(q.needsFoundation)+.8*(p.foundationRelief-q.foundationRelief));
  if(!house.length)continue;
  const dx=goal.x-x,dy=goal.y-y,mag=Math.hypot(dx,dy);
  // Actual support on three simple, visually legible paths. No combinatorial search.
  const pathOptions=[[a,goal],...[1.2,-1.2].map(bend=>[a,ground(x+dx*.48-dy/mag*bend,y+dy*.48+dx/mag*bend),goal])];
  for(const path of pathOptions){
   if(path.some(q=>!safe(q,.28,35)))continue;
   const approx=path.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-path[i].x,p.y-path[i].y,p.z-path[i].z),0);
   if(approx>14.4)continue;
   const samples=[a];
   for(let i=1;i<path.length;i++){const u=path[i-1],w=path[i],n=Math.ceil(Math.hypot(w.x-u.x,w.y-u.y)/.45);for(let j=1;j<=n;j++){const t=j/n;const p=ground(u.x+(w.x-u.x)*t,u.y+(w.y-u.y)*t);if(p)samples.push(p);}}
   let length=0,downhill=0;
   for(let i=1;i<samples.length;i++){const u=samples[i-1],w=samples[i];length+=Math.hypot(w.x-u.x,w.y-u.y,w.z-u.z);downhill+=Math.max(0,u.z-w.z);}
   if(length<9.6||length>14.4||downhill>.8||samples.some(p=>!p||slope(p)>35||mov.waterDepth(p)>.025))continue;
   tests++;
   if(path.slice(1).some((q,i)=>!mov.walk(path[i],q,.28,{occupied:p=>mov.waterDepth(p)>.025}).complete))continue;
   const h=house.find(h=>samples.every(q=>dist([q.x,q.y],h.xy)>1.9));if(!h)continue;
   const p=h.xy,vec=[a.x-p[0],a.y-p[1]],len=Math.hypot(...vec),center=[round(a.x),round(a.y),round(a.z)];
   measured.push({id:v.id,center,house:h,route:path.map(q=>[round(q.x),round(q.y),round(q.z)]),samples:samples.map(q=>[round(q.x),round(q.y),round(q.z)]),length:round(length),rise:round(goal.z-a.z),downhill:round(downhill),standingSamples:c.standing,rank:round(c.rank+downhill*3+Math.abs(length-12)*.4+Number(h.needsFoundation)*1.2),camera:{target:[(x+p[0])/2,a.z+.65,(y+p[1])/2],yaw:Math.atan2(vec[0]/len,vec[1]/len),pitch:Math.PI/6,span:14}});
   break;
  }
 }
 measured.sort((a,b)=>a.rank-b.rank);
 const fallback=shortlisted[0]?.a;
 return {site:measured[0]??null,candidateCount:quick.length,shortlisted:shortlisted.map(c=>[round(c.a.x),round(c.a.y),round(c.a.z)]),walkTests:tests,camera:fallback?{target:[fallback.x-1,fallback.z+.5,fallback.y],yaw:1.5,pitch:.55,span:16}:{target:[-1,.5,40],yaw:1.5,pitch:.55,span:20}};
}
for(const v of variants.filter(v=>!only||v.id===only)){
 const started=performance.now(),log=(phase,details={})=>console.log(JSON.stringify({id:v.id,phase,elapsedMs:Math.round(performance.now()-started),...details}));
 const file=out+'/candidates/'+v.id+'.hmap.json';
 try{
  log('generate');const {map,ops,removed,protect}=make(v);
  // Persist immediately, before any expensive path/placement work.
  await write(file,map);
  await write(out+'/candidates/'+v.id+'.json',{variant:v,ops,removedExteriorInvalid:removed,protection:protect,phase:'terrain-saved'});
  log('terrain-saved');
  const q=survey(map,v);log('bounded-survey',q.site?{center:q.site.center,length:q.site.length,rise:q.site.rise,walkTests:q.walkTests}:{walkTests:q.walkTests,shortlisted:q.shortlisted});
  const site=q.site,ec={...recipe,seed:v.seed,regions:[],ecology:{...recipe.ecology,density:.95,variation:.55,clusterMeters:7,minSpacing:1.0,allowCliff:false,maxObjects:map.entities.filter(e=>e.generatedBy===recipe.generatorVersion).length+160}};
  const rep={};
  draftScatter(map,ec,{catalog,protectedAt:(x,y)=>x>=-.25||!!site&&(dist([x,y],site.center)<2.5||dist([x,y],site.house.xy)<2.5),paths:site?[{points:site.samples.map(p=>p.slice(0,2)),width:1.5,actorRadius:.3}]:[],report:rep});
  const verify=preservation(map);if(!verify.ok)throw Error('preservation '+JSON.stringify(verify));
  await write(file,map);
  const record={variant:v,...q,ops,removedExteriorInvalid:removed,protection:verify,scatter:rep.scatter.accepted,phase:'natural-site-survey',elapsedMs:Math.round(performance.now()-started)};
  await write(out+'/candidates/'+v.id+'.json',record);log('survey-saved',{site:!!site,scatter:record.scatter});
 }catch(e){log('error',{message:e.message,stack:e.stack});await write(out+'/candidates/'+v.id+'.error.json',{variant:v,error:e.stack??String(e),elapsedMs:Math.round(performance.now()-started)});process.exitCode=1;}
 global.gc?.();
}
