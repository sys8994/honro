// Local exterior ecology pass only. No terrain or existing entity edits.
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const imp=p=>import(pathToFileURL(resolve(p)));
const {draftScatter}=await imp('topview/editor/map-draft-ecology.mjs');
const {buildCtePacket,cteBounds,serializeCteMap}=await imp('topview/src/cte/map.mjs');
const {assessMapDraft,mapDraftPacketRevision}=await imp('topview/editor/map-draft.mjs');
const {setMapBounds}=await imp('topview/editor/terrain-edit.mjs');
const {createEditorPlacements}=await imp('topview/editor/placement-edit.mjs');
const {indexMapRows,writeMapRow}=await imp('topview/editor/document.mjs');
const [arg,out]=process.argv.slice(2),stage=Number(arg),tag=n=>String(n).padStart(2,'0');
const folder=(n,root='.')=>root+'/topview/editable/cte/act1-'+tag(n);
const evidence=n=>out+'/topview/evidence/mr-map/'+tag(n);
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const write=async(p,o)=>{await fs.mkdir(resolve(p,'..'),{recursive:true});await fs.writeFile(p,serializeCteMap(o));};
const same=(a,b)=>serializeCteMap(a)===serializeCteMap(b);
const catalog=await read('topview/editable/terrain/doodads.json');
const map=await read(folder(stage)+'/final.hmap.json'),before=structuredClone(map);
const facts=await read(folder(stage)+'/rest-authoring.receipt.json'),plan=await read(folder(stage)+'/rest-assessment.mapplan.json');
const old=facts.sourceGrid,[ox,oy]=old.origin,m=old.cellMeters,bounds=[ox,oy,ox+old.width*m,oy+old.height*m];
const pad=facts.commands.find(c=>c.operation==='plateau').rect;
const inRect=(x,y,r,d=0)=>x>=r[0]-d&&x<=r[2]+d&&y>=r[1]-d&&y<=r[3]+d;
const protectedAt=(x,y)=>inRect(x,y,bounds,.35)||inRect(x,y,pad,.6);
const count=map.entities.filter(e=>e.generatedBy===plan.generatorVersion).length;
const report={};
const recipe={...plan,seed:741900+stage,regions:[],ecology:{...plan.ecology,density:1.55,clusterMeters:6,variation:.6,minSpacing:.88,allowCliff:false,maxObjects:count+130,assetWeights:{pine_a:1.7,pine_b:1.65,rock_large:1.4,rock_small:1.2,shrub:1.6,fern:1.35}}};
draftScatter(map,recipe,{catalog,protectedAt,paths:[{points:facts.departure.samples,width:2.1,actorRadius:.35}],report});
const added=map.entities.slice(before.entities.length);
if(!same(map.entities.slice(0,before.entities.length),before.entities)||!['terrain','grid','water','structures','locations','playBounds'].every(k=>same(map[k],before[k]))||added.some(e=>inRect(e.x,e.y,bounds)||inRect(e.x,e.y,pad)))throw Error('exterior-only preservation failed');
const full=buildCtePacket(setMapBounds(map,{playBounds:cteBounds(map).terrainBounds}),catalog,{draft:true});
const mov=full.editorMovement,ground=(p)=>mov.surfaceAt(p[0],p[1],Infinity,map.terrain.surfaceId);
for(let i=1;i<facts.departure.route.length;i++){
 const a=ground(facts.departure.route[i-1]),b=ground(facts.departure.route[i]);if(!a||!b||!mov.walk(a,b,.28).complete||!mov.walk(b,a,.28).complete)throw Error('ecology blocked departure');
}
for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++){
 const p=ground([facts.center[0]+x,facts.center[1]+y]);if(!p||!mov.canStand(p,.32)||mov.waterDepth(p)>.025)throw Error('ecology blocked camp');
}
const a=assessMapDraft(map,plan,catalog);if(!a.receipt.ok||!a.packet)throw Error('original Plan failed after exterior ecology '+JSON.stringify(a.receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass')));
a.receipt.packetRevision=await mapDraftPacketRevision(a.packet);
facts.exteriorEcology={seed:recipe.seed,added:added.length,ids:added.map(e=>e.id),report:report.scatter,oldTerrainProtected:true,geometryUnchanged:true,existingEntitiesUnchanged:true};
facts.packetRevision=a.receipt.packetRevision;
await write(folder(stage,out)+'/final.hmap.json',map);await write(folder(stage,out)+'/final.receipt.json',a.receipt);
await write(folder(stage,out)+'/rest-authoring.receipt.json',facts);await write(evidence(stage)+'/rest-authoring.receipt.json',facts);
if(stage===9){
 const ten=await read(folder(10)+'/final.hmap.json'),p10=await read(folder(10)+'/rest-assessment.mapplan.json'),f10=await read(folder(10)+'/rest-authoring.receipt.json');
 const prior=structuredClone(ten);
 if(!same(ten.entities.filter(e=>e.kind!=='unit'),before.entities.filter(e=>e.kind!=='unit')))throw Error('prior shared props already inconsistent');
 ten.entities=[...map.entities.filter(e=>e.kind!=='unit'),...ten.entities.filter(e=>e.kind==='unit')];
 const parity=['grid','terrain','water','structures'].every(k=>same(map[k],ten[k]))&&same(map.entities.filter(e=>e.kind!=='unit'),ten.entities.filter(e=>e.kind!=='unit'));
 if(!parity||!['grid','terrain','water','structures','locations','playBounds'].every(k=>same(ten[k],prior[k])))throw Error('shared ecology parity failed');
 const b=assessMapDraft(ten,p10,catalog);if(!b.receipt.ok||!b.packet)throw Error('10 assessment failed');
 b.receipt.packetRevision=await mapDraftPacketRevision(b.packet);f10.packetRevision=b.receipt.packetRevision;f10.sharedParity=parity;f10.exteriorEcology={sameAs09:true,added:added.length};
 await write(folder(10,out)+'/final.hmap.json',ten);await write(folder(10,out)+'/final.receipt.json',b.receipt);await write(folder(10,out)+'/rest-authoring.receipt.json',f10);await write(evidence(10)+'/rest-authoring.receipt.json',f10);
}
if(stage===1){
 const preview=setMapBounds(structuredClone(map),{playBounds:cteBounds(map).terrainBounds});
 const p=buildCtePacket(preview,catalog,{draft:true}),ix=indexMapRows(preview),ed=createEditorPlacements(p,catalog,ix);
 for(const [id,asset,team,xy] of [['rest-preview-seolo','seolo','player',facts.departure.from.slice(0,2)],['rest-preview-innkeeper','village_woman','neutral',facts.sockets.innkeeper.xy]]){
  const row={id,asset,kind:'unit',team,x:xy[0],y:xy[1],radius:.18,surfaceId:map.terrain.surfaceId};const v=ed.preview(row);if(!v.issue){writeMapRow(preview,ix,'entities',id,row);ed.update(new Set([id]),ix);}
 }
 if(!ed.issues().length)await write(out+'/scratch/01-preview.hmap.json',preview);
}
console.log('MR-MAP exterior ecology',stage,added.length,a.receipt.packetRevision);
