// Selected A-context: restored natural ground. No plateau, grade, or dirt paint.
import fs from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const imp=p=>import(pathToFileURL(resolve(p)));
const {setMapBounds}=await imp('topview/editor/terrain-edit.mjs');
const {cteBounds,buildCtePacket,serializeCteMap}=await imp('topview/src/cte/map.mjs');
const {indexMapRows,writeMapRow}=await imp('topview/editor/document.mjs');
const {createEditorPlacements}=await imp('topview/editor/placement-edit.mjs');
const {assessMapDraft,mapDraftPacketRevision}=await imp('topview/editor/map-draft.mjs');
const out=process.argv[2],root='topview/evidence/mr-map/01/natural-rework/v2',dir='topview/editable/cte/act1-01';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const save=async(p,o)=>{await fs.mkdir(resolve(p,'..'),{recursive:true});await fs.writeFile(p,serializeCteMap(o));};
const base=await read(root+'/candidates/A-context.hmap.json'),map=structuredClone(base),catalog=await read('topview/editable/terrain/doodads.json'),plan=await read(dir+'/plan.mapplan.json');
const pb=base.playBounds,sid=base.terrain.surfaceId,start=[11.2,46.8],round=x=>Math.round(x*1000)/1000;
const xyz=p=>[round(p.x),round(p.y),round(p.z)],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const packetOf=m=>buildCtePacket(setMapBounds(m,{playBounds:cteBounds(m).terrainBounds}),catalog,{draft:true});
let packet=packetOf(map),index=indexMapRows(map),ed=createEditorPlacements(packet,catalog,index);
const point=(x,y)=>ed.movement.surfaceAt(x,y,Infinity,sid),goal=point(...start),dry=p=>p&&ed.movement.waterDepth(p)<.025;
const groundSafe=p=>dry(p)&&ed.movement.canStand(p,.28);
const chosen=[],failed=[];
function tryProp(id,asset,positions,scale=1){
 const def=catalog[asset];if(!def)throw Error('missing catalog '+asset);
 for(const [x,y,rotation=0] of positions){
  const p=point(x,y);const radius=Math.max(def.rx/40,def.ry/27.5)*scale;
  if(x+radius>pb[0]-.12||!dry(p)||asset==='hut'&&p.z>=goal.z-.025)continue;
  const row={id,kind:'doodad',asset,x:round(x),y:round(y),rotation,scale,surfaceId:sid},test=ed.preview(row);
  if(test.issue){failed.push({id,xy:[x,y],issue:test.issue});continue;}
  writeMapRow(map,index,'entities',id,row);ed.update(new Set([id]),index);
  if(ed.issues().length){writeMapRow(map,index,'entities',id,null);ed.update(new Set([id]),index);continue;}
  const placed={...row,z:test.row.z};chosen.push(placed);return placed;
 }
 return null;
}
function remove(id){writeMapRow(map,index,'entities',id,null);ed.update(new Set([id]),index);const i=chosen.findIndex(x=>x.id===id);if(i>=0)chosen.splice(i,1);}
function measure(points){
 const pts=points.map(p=>point(...p));if(pts.some(p=>!groundSafe(p)))return null;
 if(pts.slice(1).some((p,i)=>!ed.movement.walk(pts[i],p,.28,{occupied:q=>ed.movement.waterDepth(q)>.025}).complete||!ed.movement.walk(p,pts[i],.28,{occupied:q=>ed.movement.waterDepth(q)>.025}).complete))return null;
 const samples=[pts[0]];
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.25);for(let j=1;j<=n;j++){const t=j/n,p=point(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);if(!dry(p))return null;samples.push(p);}}
 let len=0,down=0;for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i];len+=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);down+=Math.max(0,a.z-b.z);}
 const rise=pts.at(-1).z-pts[0].z;
 if(len<9.6||len>14.4||rise<.12||down>.35)return null;
 return {route:pts.map(xyz),samples:samples.map(xyz),length:round(len),rise:round(rise),downhill:round(down),secondsAt1p2mps:round(len/1.2),verifiedBidirectional:true};
}
// A small existing foothill hollow south of the initially shortlisted rock.
const options=[
 {house:[3.5,36.9,.16],departure:[3.4,39.4],bends:[[6.1,41.3],[7.6,44.1]]},
 {house:[3.8,36.4,.25],departure:[3.4,39.1],bends:[[5.9,41.8],[8.1,44.7]]},
 {house:[3.65,35.9,.22],departure:[3.6,38.7],bends:[[5.8,41.5],[8.4,44.8]]},
 {house:[3.2,37.1,-.12],departure:[3.8,39.9],bends:[[6.3,42.2],[8.9,44.5]]}
];
let house,selected,departure;
for(const o of options){
 house=tryProp('rest-01-tavern','hut',[o.house],.88);if(!house)continue;
 for(const bends of [o.bends,[o.bends[0]],[[6.2,41.3]],[]]){
  departure=measure([o.departure,...bends,start]);if(departure){selected=o;break;}
 }
 if(selected)break;remove(house.id);
}
if(!selected)throw Error('No tavern and path on unchanged ground: '+JSON.stringify(failed.slice(-12)));
const a=[house.x,house.y],h=house.rotation,front=[Math.sin(h),Math.cos(h)],side=[Math.cos(h),-Math.sin(h)];
const local=(u,v,rotation=0)=>[round(a[0]+front[0]*u+side[0]*v),round(a[1]+front[1]*u+side[1]*v),rotation];
const nearRoute=(p,r)=>departure.samples.some(q=>dist(p,q)<r);
function cluster(id,asset,positions,scale=1){
 const radius=Math.max(catalog[asset].rx/40,catalog[asset].ry/27.5)*scale;
 return tryProp(id,asset,positions.filter(p=>!nearRoute(p,radius+.45)),scale);
}
// The wall-side woodpile and basket belong to the house, not a perimeter grid.
cluster('rest-01-wood','firewood-stack',[local(.6,-1.95,.24),local(-.35,-2.05,.08),local(.3,1.9,.18)],.8);
cluster('rest-01-basket','cargo_basket',[local(1.65,-1.2,.6),local(1.2,-1.8,-.3),local(1.5,1.25,.5)],.82);
cluster('rest-01-crate','cargo_crate',[local(-.6,1.9,-.12),local(1.25,1.7,.15),local(-.1,-1.8,.4)],.8);
// One worn log at the edge of the natural clearing. Keep the rest center grass.
const [cx,cy]=selected.departure;
cluster('rest-01-seat-log','cut-log',[[cx-1.2,cy+.3,.65],[cx-1.5,cy-.1,.5],[cx+.8,cy+1.1,-.4]],1.0);
// A single aged waymarker near the transition, instead of a fence across the road.
cluster('rest-01-boundary','jangseung-worn',[[4.5,41.5,-.25],[2.4,41.5,.2],[3.0,41.9,.1]],.85);
const valid=measure(departure.route.map(p=>p.slice(0,2)));
if(!valid)throw Error('placed props obstruct the actual departure');
departure=valid;
const unchanged=['grid','terrain','water','structures','playBounds'].every(k=>serializeCteMap(map[k])===serializeCteMap(base[k]));
if(!unchanged||!base.entities.every((e,i)=>serializeCteMap(e)===serializeCteMap(map.entities[i])))throw Error('natural source unexpectedly modified');
const name='고개 아래 주막',locId='rest-act1-01';
map.locations.push({id:locId,name,rect:{x:.8,y:34,width:5.45,height:8.6},note:'Natural foothill chosen from A-context survey. No leveling or material painting. Hut and wall-side domestic objects; campfire, pyeongsang, hanging lanterns and noncombat innkeeper belong to MR-1/ART integration. Actual path and camera sockets are in natural-rest.receipt.json.'});
const restPlan={...plan,grid:map.grid};
const assessed=assessMapDraft(map,restPlan,catalog);
if(!assessed.receipt.ok||!assessed.packet||assessed.packet.hydrology?.diagnostics?.length)throw Error('strict original Plan or hydrology failed '+JSON.stringify(assessed.receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass')));
assessed.receipt.packetRevision=await mapDraftPacketRevision(assessed.packet);
const safeSocket=(label,pts)=>{for(const p of pts){const g=point(p[0],p[1]);if(dry(g)&&ed.movement.canStand(g,.22)&&!nearRoute(p,.6)&&p[0]<pb[0]-.3)return {label,xy:p.slice(0,2),support:xyz(g)};}return {label,pending:'actual asset footprint/support to be verified'};};
const sockets={
 innkeeper:safeSocket('village_woman candidate',[local(1.5,.9),local(1.9,.8),local(2,-.6)]),
 campfire:safeSocket('automatic campfire',[[cx-1,cy+.6],[cx-.8,cy-.3],[cx+1,cy+.65]]),
 platform:safeSocket('new wooden pyeongsang',[local(1.4,-1.4),local(1.3,1.5),local(1.7,-.85)]),
 lanterns:[{xy:local(1.4,-.8).slice(0,2),attachment:'actual hut eaves to be measured'},{xy:local(1.4,.8).slice(0,2),attachment:'actual hut eaves to be measured'}]
};
const cam={target:[(cx+house.x)*.5,(goal.z+house.z)*.5+.7,(cy+house.y)*.5],yaw:h+.20,pitch:.42,span:10.5};
const receipt={ok:true,stage:1,status:'review candidate, not integrated runtime',locationId:locId,center:xyz(point(cx,cy)),house,selected,departure,heading:[round((start[0]-cx)/Math.hypot(start[0]-cx,start[1]-cy)),round((start[1]-cy)/Math.hypot(start[0]-cx,start[1]-cy))],camera:cam,sockets,placed:chosen,failedPlacementProbes:failed,terrainChanges:0,materialChanges:0,existingEntityChanges:0,waterChanges:0,playBoundsUnchanged:true,packetRevision:assessed.receipt.packetRevision,source:'A-context; original natural terrain and actual editor placement',missingAssets:['actual pyeongsang','two warm paper/wood eave lanterns','MR-1 campfire and noncombat innkeeper pose'],runtimeNotVerified:true};
await save(out+'/final.hmap.json',map);await save(out+'/final.receipt.json',assessed.receipt);await save(out+'/rest-assessment.mapplan.json',restPlan);await save(out+'/natural-rest.receipt.json',receipt);
// Preview only: the original battle actors are not rendered as a second party in the camp.
const preview=setMapBounds(structuredClone(map),{playBounds:cteBounds(map).terrainBounds});preview.entities=preview.entities.filter(e=>e.kind!=='unit');
const p=buildCtePacket(preview,catalog,{draft:true}),ix=indexMapRows(preview),ep=createEditorPlacements(p,catalog,ix);
for(const [id,asset,team,xy] of [['preview-seolo','seolo','player',selected.departure],['preview-innkeeper','village_woman','neutral',sockets.innkeeper.xy??[cx-1,cy-1]]]){
 const row={id,asset,kind:'unit',team,x:xy[0],y:xy[1],radius:.18,surfaceId:sid};
 if(!ep.preview(row).issue){writeMapRow(preview,ix,'entities',id,row);ep.update(new Set([id]),ix);}
}
if(!ep.issues().length)await save(out+'/preview.hmap.json',preview);
console.log(JSON.stringify({stage:1,house:[house.x,house.y,house.z],departure,placed:chosen.map(x=>x.asset),terrainChanges:0,materialChanges:0,packetRevision:assessed.receipt.packetRevision}));
