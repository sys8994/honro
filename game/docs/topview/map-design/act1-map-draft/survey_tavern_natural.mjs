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
const out=process.argv[2],baseDir='topview/editable/cte/act1-01';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const write=async(p,o)=>{await fs.mkdir(resolve(p,'..'),{recursive:true});await fs.writeFile(p,serializeCteMap(o));};
const original=await read(baseDir+'/pre-rest.final.hmap.json'),recipe=await read(baseDir+'/plan.mapplan.json'),catalog=await read('topview/editable/terrain/doodads.json');
const pb=original.playBounds,step=original.grid.cellMeters,sid=original.terrain.surfaceId,start=[11.2,46.8];
const same=(a,b)=>serializeCteMap(a)===serializeCteMap(b),round=n=>Math.round(n*1000)/1000;
const inside=(x,y,r)=>x>=r[0]&&y>=r[1]&&x<=r[2]&&y<=r[3];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const variants=[
 {id:'A-context',description:'Original terrain context extension, no regeneration of old strip',seed:9201,preset:'rolling',range:2.6,correlation:14,detail:32},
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
 const entities=original.entities.filter(e=>inside(e.x,e.y,pb)).filter(e=>!same(e,map.entities.find(q=>q.id===e.id))).map(e=>e.id);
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
 const before=map.terrain.materials.slice();
 map=draftSurface(map,tex,{catalog,protectedAt:(x,y)=>x>=0,report:{}});
 // No changes to existing authored material, including boundary cells.
 const ec={...recipe,seed:v.seed,regions:[],ecology:{...recipe.ecology,density:.88,variation:.5,clusterMeters:7,minSpacing:.9,allowCliff:false,maxObjects:map.entities.filter(e=>e.generatedBy===recipe.generatorVersion).length+185}};
 const report={};draftScatter(map,ec,{catalog,protectedAt:(x,y)=>x>=-.25,report});
 const protect=preservation(map);if(!protect.ok)throw Error('preservation '+JSON.stringify(protect));
 return {map,ops,removed,protect,scatter:report.scatter};
}
function survey(map,v){
 const full=setMapBounds(map,{playBounds:cteBounds(map).terrainBounds}),packet=buildCtePacket(full,catalog,{draft:true}),mov=packet.editorMovement,editor=createEditorPlacements(packet,catalog,indexMapRows(full));
 const ground=(x,y)=>mov.surfaceAt(x,y,Infinity,sid),slope=q=>q?Math.acos(Math.max(-1,Math.min(1,q.normal.z)))*180/Math.PI:999;
 const safe=(p,r=.24,max=23)=>p&&slope(p)<=max&&mov.waterDepth(p)<.025&&mov.canStand(p,r);
 const goal=ground(...start);const quick=[];
 // Sample the existing terrain, rather than fit a rectangle. Prioritize natural low land
 // near the true 10–14m walking radius, with a few independent dry standing spots.
 for(let y=35;y<=58;y+=.5)for(let x=-3.5;x<=5.1;x+=.5){
  if(dist([x,y],start)<9.6||dist([x,y],start)>13.9)continue;
  const a=ground(x,y);if(!safe(a,.28,18)||a.z>goal.z-.12)continue;
  const candidates=[];
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const q=ground(x+i*.75,y+j*.75);if(safe(q,.24,22))candidates.push(q);}
  if(candidates.length<16)continue;
  const house=[];
  // Inspect plausible building supports upslope/side of clearing, not a rigid central plan.
  for(const [hx,hy] of [[x-4.2,y-2.8],[x-3.8,y+3.4],[x-4.6,y],[x-1.5,y-4.9],[x-1.5,y+4.9]]){
   if(hx+2.5>=pb[0])continue;
   const p=ground(hx,hy);if(!p||slope(p)>24||mov.waterDepth(p)>.025)continue;
   const a=editor.preview({id:'survey-hut',kind:'doodad',asset:'hut',x:hx,y:hy,surfaceId:sid,rotation:Math.atan2(x-hx,y-hy),scale:1.0});
   const support=[];
   for(const i of [-1,0,1])for(const j of [-1,0,1]){const q=ground(hx+i,hy+j);if(q)support.push(q.z);}
   if(support.length!==9)continue;
   const relief=Math.max(...support)-Math.min(...support);
   if(!a.issue||relief<.8)house.push({xy:[hx,hy],z:p.z,rotation:Math.atan2(x-hx,y-hy),needsFoundation:!!a.issue,foundationRelief:relief,issue:a.issue});
  }
  if(!house.length)continue;
  house.sort((a,b)=>Number(a.needsFoundation)-Number(b.needsFoundation)+.4*(a.foundationRelief-b.foundationRelief));
  const rise=goal.z-a.z;
  quick.push({a,house:house[0],standing:candidates.length,rank:Math.abs(rise-.65)*3+Math.abs(dist([x,y],start)-12)*.35+Number(house[0].needsFoundation)*1.5+(25-candidates.length)*.12+house[0].foundationRelief});
 }
 quick.sort((a,b)=>a.rank-b.rank);
 const measured=[];
 for(const c of quick.slice(0,24)){
  const a=c.a;const r=mov.route(a,goal,.28,{maxVisited:6500,searchRadius:18,occupied:p=>mov.waterDepth(p)>.025});
  if(!r.points.length)continue;
  const points=[a,...r.points],samples=[a];
  for(let i=1;i<points.length;i++){
   const u=points[i-1],w=points[i],n=Math.ceil(Math.hypot(w.x-u.x,w.y-u.y)/.28);
   for(let j=1;j<=n;j++){const t=j/n,p=ground(u.x+(w.x-u.x)*t,u.y+(w.y-u.y)*t);if(p)samples.push(p);}
  }
  let length=0,downhill=0;
  for(let i=1;i<samples.length;i++){const u=samples[i-1],w=samples[i];length+=Math.hypot(w.x-u.x,w.y-u.y,w.z-u.z);downhill+=Math.max(0,u.z-w.z);}
  if(length<9.6||length>14.4||downhill>.7)continue;
  const p=c.house.xy;
  if(samples.some(s=>Math.hypot(s.x-p[0],s.y-p[1])<2.1))continue;
  const vec=[a.x-p[0],a.y-p[1]],mag=Math.hypot(...vec);
  const center=[round(a.x),round(a.y),round(a.z)];
  const mid=samples[Math.floor(samples.length*.45)];
  measured.push({id:v.id,center,house:c.house,route:points.map(q=>[round(q.x),round(q.y),round(q.z)]),samples:samples.map(q=>[round(q.x),round(q.y),round(q.z)]),length:round(length),rise:round(goal.z-a.z),downhill:round(downhill),standingSamples:c.standing,rank:round(c.rank+downhill*4+Math.abs(length-12)*.5),camera:{target:[(a.x+p[0])*.5,a.z+.65,(a.y+p[1])*.5],yaw:Math.atan2(vec[0]/mag,vec[1]/mag),pitch:Math.PI/6,span:14},mid:[mid.x,mid.y,mid.z]});
 }
 measured.sort((a,b)=>a.rank-b.rank);
 return {site:measured[0]??null,candidateCount:quick.length,measuredCount:measured.length};
}
const results=[];
for(const v of variants){
 try{
  const {map,ops,removed,protect,scatter}=make(v);
  const q=survey(map,v);const record={variant:v,...q,ops,removedExteriorInvalid:removed,protection:protect,scatter:scatter.accepted};
  // Even a rejected/no-site context can be inspected visually.
  if(!q.site)record.camera={target:[-1,.5,40],yaw:1.5,pitch:.55,span:20};
  await write(out+'/candidates/'+v.id+'.hmap.json',map);results.push(record);console.log(v.id,JSON.stringify({site:q.site&&{center:q.site.center,house:q.site.house,length:q.site.length,rise:q.site.rise,downhill:q.site.downhill},count:q.candidateCount}));
 }catch(e){results.push({variant:v,error:e.stack??String(e)});console.log(e.message);}
 global.gc?.();
}
await write(out+'/site-survey.json',results);
if(!results.some(v=>v.site))throw Error('No survey site; inspect evidence and revise the exterior landform, not a camp pad.');
