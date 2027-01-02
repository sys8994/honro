// Writes one chapter's map and campaign file from its plan, then its packet.
//   node tools/rebirth/map-c/build.mjs 2 [--map] [--anyway: write it even where someone would stand on a slope]
import {gimmickEntities,withGimmicks} from '../../../topview/tools/gimmick-list.mjs';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {fbm,nearest} from './land.mjs';
import {crag} from './crag.mjs';
import {plant,reach,transplant} from './wood.mjs';
import {openMouths,settleStones} from './rest.mjs';
import {buildCtePacket,resolveCteHydrology} from '../../../topview/src/cte/map.mjs';
import {meshTerrainBody} from '../../../topview/src/cte/terrain-sculpt.mjs';

const stage=+process.argv[2],id=String(stage).padStart(2,'0'),root=fileURLToPath(new URL('../../../',import.meta.url)),folder=root+`topview/editable/cte/act1-${id}/`;
const read=file=>JSON.parse(fs.readFileSync(file));
const doodads=read(root+'topview/editable/terrain/doodads.json'),before={map:read(folder+'final.hmap.json'),campaign:read(folder+'campaign.json')};
const plan=(await import(`./plans/${id}.mjs`)).default(before);
// `tag`: whose stones and trees these are, where two chapters stand on one land.
// `base`: a map this one is laid over (base.mjs). Its cliffs, voids and wet rock stay where the plan gives its ground back.
const {land,play,story,base}=plan,{grid,cell,w,h,nx}=land,[ox,oy]=grid.origin,round=(v,n=3)=>+v.toFixed(n),tag=plan.tag??'c'+id,t0=performance.now();
const cellOf=(x,y)=>[Math.floor((x-ox)/cell),Math.floor((y-oy)/cell)];

const materials=[],voids=new Array(w*h).fill(false);
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=ox+(i+.5)*cell,y=oy+(j+.5)*cell,slope=land.degrees(x,y),wet=land.waterAt(x,y),q=land.wayAt(x,y),n=fbm(x*.2,y*.2,3,77)-.5;
  let m='grass';
  if(slope+n*10>42||wet<1.1)m='rock';
  if(q.d<.62&&wet>.5)m='path';
  else if(m!=='rock'&&(q.d<(q.row?.[3]??0)*.62||land.flats.some(f=>Math.hypot(x-f[0],y-f[1])+(fbm(x*.4,y*.4,2,3)-.5)*3<f[3]*.62)))m='dirt';
  materials.push(base&&land.held(x,y)>.6?base.terrain.materials[j*w+i]:plan.paint?.(x,y,m,{slope,wet,way:q.d,n})??m);
  if(base?base.terrain.voidMask[j*w+i]:plan.empty?.(x,y,land.at(x,y)))voids[j*w+i]=true;
}
const structures=[...land.bridges.map(b=>({id:b.id,kind:'bridge',style:b.style,...(b.strength!==undefined&&{strength:b.strength}),start:b.start.map(v=>round(v)),end:b.end.map(v=>round(v)),width:b.width,deckLift:b.deckLift})),...plan.structures??[]];
const {campaign:told,spots}=story(land,before);
// A plan says who stands where the first time a chapter is written. From then on campaign.json does: others work on it.
const campaign=before.campaign?{...told,...before.campaign,anchors:{...told.anchors,...before.campaign.anchors}}:told;
const wetRock=base&&Object.fromEntries(Object.entries(base.terrain.visualMaterials??{}).filter(([k])=>land.held(ox+(k%w+.5)*cell,oy+(((k/w)|0)+.5)*cell)>.6));
const source={...before.map,...base&&{campaign:base.campaign},
  grid,playBounds:play,environment:{...before.map.environment,...plan.environment},
  terrain:{surfaceId:'ground',surfaceSeed:plan.seed??20261225,cliffEdges:[],splitVertices:[],...base&&{...base.terrain,visualMaterials:wetRock},heights:Array.from(land.z,v=>round(v,base?4:3)),materials,voidMask:voids},
  terrainBodies:[...plan.crags(land).map(row=>({...crag(land,tag,row),...(row.fixed&&{fixed:true})})),...plan.bodies?.(land)??[]],
  water:[...plan.water??[],...Object.values(land.pools)],structures,entities:[],
  locations:[...spots.map(s=>({id:s.id,name:s.name,note:(s.note?s.note+'\n':'')+`XY ${s.at[0].toFixed(2)}, ${s.at[1].toFixed(2)} · Z ${land.at(...s.at).toFixed(2)} m · ground`,rect:{x:round(s.at[0]-s.r),y:round(s.at[1]-s.r),width:round(s.r*2),height:round(s.r*2)}})),
    ...before.map.locations.filter(l=>/^rest-/.test(l.id)).map(l=>plan.restSpot?.(l)??l)]};
if(plan.hydrology)source.hydrology={mode:'auto',autoBasins:false,flowVersion:2,limitFlowHead:true,...plan.hydrology};
if(plan.fences)source.fences=plan.fences;

// Rock may not cover water or trodden ground: ease each mass back until it fits.
const held=new Uint8Array(w*h),mark=(i,j)=>{if(i>=0&&j>=0&&i<w&&j<h)held[j*w+i]=1;};
materials.forEach((m,k)=>{if(m==='path')held[k]=1;});
for(const {rect:q} of source.locations)if(q.width<9)for(let j=Math.floor((q.y-oy)/cell);j<=(q.y+q.height-oy)/cell;j++)for(let i=Math.floor((q.x-ox)/cell);i<=(q.x+q.width-ox)/cell;i++)mark(i,j);
// Whoever stands somewhere needs a metre of level ground, clear of stone. `stands`: others who will, in a chapter that shares this land.
const pointOf=v=>{while(typeof v==='string')v=campaign.anchors[v];return v?.xy??v;};
const stands=[...Object.values(campaign.anchors),...Object.values(campaign.actorSites),...Object.values(campaign.spawnSites??{}),...plan.stands??[]].map(v=>pointOf(v?.site??v)).filter(Array.isArray);
for(const [x,y] of stands)for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(Math.hypot(i,j)<2.3)mark(...cellOf(x+i*.5,y+j*.5));
for(const [name,v] of [...Object.entries(campaign.anchors),...Object.entries(campaign.actorSites),...Object.entries(campaign.spawnSites??{})]){
  const p=pointOf(v?.site??v);if(!Array.isArray(p)||typeof v==='string'||plan.aimed?.includes(name))continue;
  const tilt=Math.max(...[[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]].map(([a,b])=>land.degrees(p[0]+a,p[1]+b)));if(tilt>31){console.log('! steep',name,p.join(','),Math.round(tilt)+'°');process.exitCode=2;}
}
if(process.exitCode&&!process.argv.includes('--anyway'))process.exit();
if(source.water.length){
  const flowing=resolveCteHydrology(source);
  for(const d of flowing.diagnostics??[])console.log('! water',d.id,d.code);
  console.log('water',(flowing.outlets??[]).map(o=>o.from+'>'+(o.to??'out')).join(' '),flowing.water.map(r=>r.id+':'+(r.halves?.length??r.cells.length)).join(' '));
  for(const row of flowing.water)if((row.halves?.length??0)>land.pools[row.id]?.cells.length*2.6)console.log('! water runs over its rim',row.id);
  for(const row of flowing.water)for(const [i,j] of row.halves??row.cells)mark(i,j);
  for(const {index} of flowing.patches??[])held[index>>1]=1;
}
for(const b of structures)if(b.start)for(const [x,y] of [b.start,b.end])for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const [a,c]=cellOf(x,y);mark(a+i,c+j);}
const made=[...plan.props(land,before)].map(e=>({kind:'doodad',surfaceId:'ground',rotation:0,scale:1,...e}));
// What grew on the old mountain goes on growing there.
if(base)made.push(...base.entities.filter(e=>e.kind==='doodad'&&land.held(e.x,e.y)>.96&&(plan.oldThings?.(e)??true)).map(e=>({...e,loose:true})));
for(const e of made){const r=(reach[e.asset]??1)*(e.scale??1)*.8+.2;if(e.surfaceId!=='ground')continue;for(let y=e.y-r;y<=e.y+r;y+=cell/2)for(let x=e.x-r;x<=e.x+r;x+=cell/2)if(Math.hypot(x-e.x,y-e.y)<=r+cell*.4)mark(...cellOf(x,y));}
const roofAt=(i,j)=>Math.min(land.z[j*nx+i],land.z[j*nx+i+1],land.z[j*nx+nx+i],land.z[j*nx+nx+i+1]);
const over=(f,visit)=>{const xs=f.map(p=>p[0]),ys=f.map(p=>p[1]);
  for(let j=Math.max(0,Math.floor((Math.min(...ys)-oy)/cell));j<=Math.min(h-1,(Math.max(...ys)-oy)/cell);j++)for(let i=Math.max(0,Math.floor((Math.min(...xs)-ox)/cell));i<=Math.min(w-1,(Math.max(...xs)-ox)/cell);i++)visit(j*w+i,i,j);};
const eased=[],left=[];
source.terrainBodies=source.terrainBodies.filter(body=>{
  if(body.fixed){delete body.fixed;return true;}
  for(let tries=0;;tries++){
    const roof=new Map();
    for(const f of meshTerrainBody(body)){const hi=Math.max(...f.map(p=>p[2]));over(f,k=>roof.set(k,Math.max(roof.get(k)??-1e9,hi)));}
    let px=0,py=0,hit=0;const c=body.base.center;
    for(const [k,top] of roof){const i=k%w,j=(k/w)|0;if(!held[k]||top<roofAt(i,j)-.05)continue;
      const dx=c[0]-ox-(i+.5)*cell,dy=c[1]-oy-(j+.5)*cell,l=Math.hypot(dx,dy)||1;px+=dx/l;py+=dy/l;hit++;}
    if(!hit){if(tries)eased.push(body.id+' x'+tries);return true;}
    if(tries>22){left.push(body.id+':'+hit);return false;}
    const l=Math.hypot(px,py)||1,move=[px/l*.42,py/l*.42,0];
    body.base.center=c.map((v,i)=>round(v+move[i]));
    body.base.half=body.base.half.map((v,i)=>round(v*(i<2&&tries>3?.975:1)));
    body.domain=body.domain.map(p=>p.map((v,i)=>round(v+move[i])));
  }
});
const stone=new Uint8Array(w*h);
for(const body of source.terrainBodies)for(const f of meshTerrainBody(body)){const hi=Math.max(...f.map(p=>p[2]));over(f,(k,i,j)=>{if(hi>roofAt(i,j)-.1)stone[k]=1;});}
const onRock=(x,y,r)=>{const [i0,j0]=cellOf(x-r,y-r),[i1,j1]=cellOf(x+r,y+r);for(let j=Math.max(0,j0);j<=Math.min(h-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(w-1,i1);i++)if(stone[j*w+i])return true;return false;};
const units=before.map.entities.filter(e=>e.kind==='unit'&&e.team==='player').map(e=>{const [x,y]=pointOf(campaign.placements[e.id]??'start');return {...e,x,y};});
// How far a thing reaches on the ground: what wood.mjs was told, else its own shape, as rounds [x, y, r].
const spread=asset=>{const d=doodads[asset];return d?Math.max(d.rx/40,d.ry/27.5,.2):1.2;};
const outline=e=>{
  const size=e.scale??1,hulls=reach[e.asset]?[]:(doodads[e.asset]?.collisionRings??[]).map(h=>h.flat(Infinity).reduce((l,v,i)=>(i%3?l.at(-1).push(v):l.push([v]),l),[])).filter(h=>Math.min(...h.map(p=>p[2]))*size<2.2);
  if(!hulls.length||hulls.some(h=>h.some(p=>p.length!==3)))return [[e.x,e.y,(reach[e.asset]??spread(e.asset))*size]];
  const c=Math.cos(e.rotation),v=Math.sin(e.rotation),at=(x,y)=>[e.x+(x*c+y*v)*size,e.y+(y*c-x*v)*size,.3];
  return hulls.flatMap(h=>{const mid=[0,1].map(i=>h.reduce((t,p)=>t+p[i],0)/h.length);return [at(...mid),...h.flatMap(([x,y])=>[at(x,y),at((x+mid[0])/2,(y+mid[1])/2)])];});
};
const loosed=gimmickEntities('act1-'+id).map(e=>[e.x,e.y,Math.max(1.75,spread(e.asset)*(e.scale??1))]);
const wild=plan.wood?plant(land,{chapter:tag,made:made.flatMap(outline),// A named place keeps the metre somebody stands on, and no more: what else is open there is open because of the ground.
  spots:[...spots.map(s=>s.at),...stands].map(p=>[...p,1.15]).concat(loosed,plan.trodden??[]),onRock,rule:plan.wood}):[];
source.entities=[...units,...made,...wild];
const fixed=new Set([...units,...made].filter(e=>!e.loose).map(e=>e.id)),dropped=[];
for(const e of source.entities)delete e.loose;
// Of a field of stones only the one that lies on the wrong cell gives way, with what it leans on: a step aside, then five, then it goes.
const nudged=new Map(),yieldStone=(id,x,y)=>{
  const body=source.terrainBodies.find(b=>b.id===id),parts=body?.base.parts;if(!(parts?.length>1))return false;
  const box=p=>{const X=p.points.filter((_,i)=>i%3===0),Y=p.points.filter((_,i)=>i%3===1);return [Math.min(...X)/100,Math.min(...Y)/100,Math.max(...X)/100,Math.max(...Y)/100];},boxes=parts.map(box),meet=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
  const m=cell*.5+.05,group=new Set(boxes.flatMap((b,i)=>meet(b,[x-m,y-m,x+m,y+m])?[i]:[]));if(!group.size)return false;
  for(let n=-1;n!==group.size;){n=group.size;for(const i of [...group])boxes.forEach((b,j)=>meet(b,boxes[i])&&group.add(j));}
  const key=id+Math.min(...group),tries=nudged.get(key)??0;nudged.set(key,tries+1);
  if(tries>5){console.log('! stone taken out',id,x.toFixed(1),y.toFixed(1));body.base.parts=parts.filter((_,i)=>!group.has(i));return body.base.parts.length>0;}
  const at=[0,1].map(q=>[...group].reduce((v,i)=>v+(boxes[i][q]+boxes[i][q+2])/2,0)/group.size),l=Math.hypot(at[0]-x,at[1]-y)||1,step=[(at[0]-x)/l*22,(at[1]-y)/l*22];
  for(const i of group)parts[i]={...parts[i],points:parts[i].points.map((v,q)=>q%3===2?v:Math.round(v+step[q%3]))};
  return true;
};
// A tree that came down where it cannot stand moves over, with its roots: a step, then further round, to the nearest ground
// that would have had it. What is part of a thing never stays behind without it. Small things give way at once.
const stem=/^(pine_|naru-pine|act1-(oak|fir|birch|hornbeam|zelkova|alder))/,moved=new Map(),bed=new Map();
const rounds=made.filter(e=>!reach[e.asset]&&(doodads[e.asset]?.collisionRings?.length??0)>3).flatMap(outline);
const placed=new Set(made.map(e=>e.id)),aside=e=>{
  const tree=stem.test(e.asset);if(!tree&&!placed.has(e.id))return false; // what somebody set down by hand is not lost either
  const home=bed.get(e.id)??[e.x,e.y];bed.set(e.id,home);
  for(let n=moved.get(e.id)??0;n<36;n++){
    moved.set(e.id,n+1);const r=(tree?.55:.35)+.42*(n/6|0),a=n*1.0472+(n/6|0)*.5+e.rotation,x=home[0]+Math.cos(a)*r,y=home[1]+Math.sin(a)*r,q=land.wayAt(x,y);
    if(x<ox+1.4||y<oy+1.4||x>ox+w*cell-1.4||y>oy+h*cell-1.4||tree&&land.waterAt(x,y)<.9||land.degrees(x,y)>54||q.d<(q.row?.[3]??1)+.34+.30*e.scale||onRock(x,y,.5*e.scale+.3))continue;
    if(tree&&rounds.some(([a,b,r])=>Math.hypot(a-x,b-y)<r+.35*e.scale)||loosed.some(([a,b,r])=>Math.hypot(a-x,b-y)<r+.5)||source.entities.some(o=>o!==e&&o.part!==e.id&&Math.hypot(o.x-x,o.y-y)<(stem.test(o.asset)?1.0:(reach[o.asset]??(o.kind==='unit'?1.15:Math.min(1.2,spread(o.asset))))*(o.scale??1)*(tree?.62:.9)+.3)+(tree?0:(reach[e.asset]??1)*e.scale*.8)))continue;
    transplant(land,source.entities,e,x,y);return true;
  }
  return false;
};
const yields=list=>{const gone=new Set();for(const e of list){const whole=e.part?source.entities.find(o=>o.id===e.part)??e:e;if(whole!==e&&stem.test(whole.asset)){gone.add(e.id);continue;}if(!gone.has(e.id)&&!aside(e))gone.add(e.id);}
  if(!gone.size)return;for(const e of source.entities)if(e.part&&gone.has(e.part))gone.add(e.id);source.entities=source.entities.filter(e=>!gone.has(e.id));dropped.push(...gone);};
// A plant whose footing reaches under a rock's skirt gives way; with none there, the rock does.
const settle=()=>{
  for(let tries=0;;tries++)try{return buildCtePacket(source,doodads,{draft:true});}catch(error){
    const hit=/^(\S+): embedded body .*\(cell (\d+),(\d+)/.exec(error.message);if(!hit||tries>160)throw error;
    const x=ox+(+hit[2]+.5)*cell,y=oy+(+hit[3]+.5)*cell,near=source.entities.filter(e=>!fixed.has(e.id)&&Math.hypot(e.x-x,e.y-y)<(reach[e.asset]??1)*(e.scale??1)+cell*1.5);
    if(near.length)yields(near);
    else if(!yieldStone(hit[1],x,y)){console.log('! rock taken out',hit[1],x.toFixed(1),y.toFixed(1),error.message.slice(-60));source.terrainBodies=source.terrainBodies.filter(b=>b.id!==hit[1]);}
  }
};
let packet=settle();const why={};
for(let pass=0;pass<40;pass++){
  const wrong=new Map((packet.diagnostics??[]).map(d=>[d.id,d.message])),list=source.entities.filter(e=>wrong.has(e.id)&&!fixed.has(e.id));
  if(!list.length)break;
  for(const e of list){const m=wrong.get(e.id).replace(e.id,'').replace(/[\d.,()-]+/g,'#').slice(0,70);why[m]=(why[m]??0)+1;}
  yields(list);packet=settle();
  if(pass===39)console.log('! still wrong',(packet.diagnostics??[]).filter(d=>!fixed.has(d.id)).map(d=>d.message).join(' | '));
}
openMouths(source,land.streams.map(l=>l.map(q=>[q[0],q[1],q[3]])));const sunk=settleStones(source);if(sunk.length){console.log('stones let down',sunk.map(r=>r.id+':'+r.index).join(' '));packet=settle();}
const ids=source.entities.map(e=>e.id),twice=ids.filter((v,i)=>ids.indexOf(v)!==i);if(twice.length)console.log('! same id',twice.join(' '));
if(eased.length)console.log('rock eased',eased.join(', '));if(left.length)console.log('! rock left out',left.join(', '));
const trunks=dropped.filter(id=>/^(pine|sapling)-/.test(id));
if(moved.size)console.log('trees moved over',moved.size,'· given up',trunks.length,trunks.join(' '),'·',JSON.stringify(why));
console.log(`rocks ${source.terrainBodies.length} · entities ${source.entities.length} · dropped ${dropped.length} ${dropped.slice(0,30).join(' ')} · ${Math.round(performance.now()-t0)} ms`);
for(const d of packet.diagnostics??[])console.log('!',d.id,d.kind??'',d.message);
source.entities=withGimmicks(source.entities,'act1-'+id,e=>!fixed.has(e.id));
// Nothing grows on, or lies at, a thing that is not there.
{const there=new Set(source.entities.map(e=>e.id)),lost=new Set();for(const e of source.entities)if(/^roots-/.test(e.id)&&!there.has(e.part))lost.add(e.id);source.entities=source.entities.filter(e=>!lost.has(e.id));if(lost.size)console.log('roots gone with their trees',[...lost].join(' '));}
fs.writeFileSync(folder+'final.hmap.json',JSON.stringify(source)+'\n');
fs.writeFileSync(folder+'campaign.json',JSON.stringify(campaign,null,2)+'\n');
// What the renderer draws wear, wheel ruts and wet edges from.
const thin=line=>line.filter((_,i)=>i%3===0||i===line.length-1),place=p=>p.slice(0,2).map(v=>round(v,2));
const walked=land.trails.filter(l=>l.flat&&!l.quiet),pools=Object.values(land.pools);
// The same water passes everywhere: quick where the bed is narrow or shallow.
const pace=([x,y,bed,half])=>{
  let level=bed+.2,near=1.6;for(const p of pools)for(const [i,j] of p.cells){const d=Math.hypot(ox+(i+.5)*cell-x,oy+(j+.5)*cell-y);if(d<near){near=d;level=p.level;}}
  return round(Math.min(1.1,Math.max(.14,(plan.discharge??4.4)/(2*half*Math.max(.16,level-bed)))),2);
};
const scene={ways:walked.map(l=>thin(l).map(place)),carts:walked.flatMap((l,i)=>l.cart?[i]:[]),rivers:land.streams.map(l=>thin(l).map(p=>[...place(p),round(p[3],2),pace(p)])),...plan.scene?.(land)};
fs.mkdirSync(root+'topview/src/rebirth/act1/lands',{recursive:true});
fs.writeFileSync(root+`topview/src/rebirth/act1/lands/${id}.mjs`,`// Written by tools/rebirth/map-c. World metres: x east, y south.
export default ${JSON.stringify(scene,null,1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g,(_,s)=>'['+s.replace(/\s+/g,'')+']')};
`);
if(!process.argv.includes('--map')){const {buildCteCampaign}=await import('../../../topview/tools/build-cte-campaign.mjs');const made=await buildCteCampaign(stage);console.log(made.elevationRevision,made.bindingRevision);
  const {afoot}=await import('./afoot.mjs');if(!await afoot(stage))console.log('every way can be walked');}
