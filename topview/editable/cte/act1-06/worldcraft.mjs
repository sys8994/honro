// 06 · 칼바람 재. Rehearse on the pre-WORLDCRAFT stage. The saved HMAP
// stays authoritative. This script runs only on an explicit request.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {composeTerrain} from '../../../editor/landform-compose.mjs';
import {shapeSigned,fbm} from '../../../editor/landform-presets.mjs';
import {addTerrainKits} from '../../../editor/terrain-kit.mjs';
import {buildCtePacket,serializeCteMap} from '../../../src/cte/map.mjs';

const seed=612091;
const rim=(id,points,rise,face,reach,side='left')=>({use:'cliff-rim',id,points,rise,face,reach,side,taper:12});
const ridge=(id,points,width,footZ=10)=>({use:'spur',id,points,width,footZ,shape:.75,rough:6,rockiness:1.2});
const tor=(id,x,y,radius,height)=>({use:'tor',id,center:[x,y],radius,height,lobes:5,layer:1.7});
const modules=[
  // From the approach the ridgeline splits. Its western buttress turns
  // towards the player and shelters a hollow below the summit.
  ridge('dawn',[[-20,7,32],[5,11,41],[23,5,27],[33,2,36],[42,-10,23]],19),
  ridge('near',[[-9,32,18],[7,35,21],[15,32,18],[19,26,13]],11),
  ridge('rake',[[17,12,17],[34,8,26],[45,4,22],[52,-6,16]],10),
  ridge('far',[[78,-18,30],[92,3,24],[105,6,36],[125,14,26],[147,30,32]],20),
  ridge('screen',[[118,9,24],[116,26,18],[123,35,28],[137,40,23]],13),
  ridge('fist',[[76,31,12],[81,35,18],[76,44,11]],8,8),
  tor('lookout',19,50.2,3.35,3.3),tor('west-flank',13,40,6.6,6.5),tor('red-clay',22,48,3.9,4.4),
  tor('lower-fang',47,44,6.4,7.1),tor('mist',85,17,4.5,6.2),
  tor('nest',100,38,6,9),tor('west-bank',51,52,4,4.3),
  tor('east-bank',81,52,4,4.7),tor('last',116,71,6.7,8),
  // The stream exits through its original bed. Two broken lips descend to
  // open sky on either side, with lower needles visible beyond the edge.
  rim('precipice',[[-32,73],[-6,75],[12,77],[21,74],[35,69],[47,75],[56,74],[60,89]],-35,4,26),
  rim('fall',[[73,90],[79,77],[89,72],[102,76],[116,78],[138,64],[150,65]],-38,4,30),
  rim('east',[[129,-34],[123,0],[126,15],[124,34],[129,49],[126,65],[131,77],[146,99]],-39,3.5,24,'right')
];
const keep=[
  ...[[11,71,4.3],[115,69,3.7],[103,13,4.3],[104,32,3],[78,21,4],[117,51,4],[52,22,4]].map(([x,y,radius])=>({shape:{circle:{center:[x,y],radius}},feather:3,exact:true})),
  {shape:{rect:[-17,49,8,67]},feather:4,exact:true},
  {shape:{rect:[56,-16,73,85]},feather:4,exact:true},
  {shape:{rect:[42,59,89,68]},feather:3,exact:true},
  {shape:{rect:[90,54,120,68]},feather:3,exact:true}
];
const voids=[
  [[-20,82],[0,81],[9,81],[21,81],[30,76],[40,79],[50,82],[52,87],[-20,87]],
  [[76,86],[89,79],[105,82],[114,84],[125,76],[136,76],[136,88]]
];
const stone=(id,use,at,width,depth,height,yawDeg,step,lean=0,mode='embed')=>
  ({id,use,mode,at,width,depth,height,yawDeg,step,lean,variation:.96});
const far=(id,at,w,d,h,yaw,step,lean)=>stone(id,'spire',at,w,d,h,yaw,step,lean,'scenic');
const kits=[
  // The wind window follows the grain of two tilted, split shoulders.
  stone('wind-window','stone-arch',[64,11.5,3.26],34.2,9.5,10.1,6.5,.83),
  stone('west-spring','spire',[53,11,.2],7,8,11.5,22,1.3,.28),
  stone('east-spring','spire',[74.5,11,.4],6.8,8.2,11.1,-7,1.35,-.28),
  stone('hare-ear','spire',[46,8,6],10.4,8.5,37,24,1.55,.31),
  stone('hare-tooth','spire',[49,5,4],7.6,6.1,26,7,1.5,.13),
  stone('blue-crown','spire',[90.6,8.5,6],15.8,12,50,-27,1.83,-.29),
  stone('blue-blade','wall',[93,1,7],26,9,33,-36,2.35,.17),
  stone('blue-lip','shelf',[80.2,10.6,16],19.2,9,6,172,1.4),
  // Mouth faces the lower basin, one tightly bounded Boolean for the
  // branch, flue, daylight slot and their common seam.
  {id:'breathing-stone',use:'skylight',at:[28,26],width:11,height:9.4,yawDeg:-9,variation:.72,profile:'limestone-karst',weathering:.48,material:'limestone-dry',sculpt:[
    {tool:'pull',from:[-4,1,-.4],to:[-3.8,2.2,6.7],radius:1.76},
    {tool:'pull',from:[3.3,1,-.6],to:[3.8,2,4.1],radius:1.54},
    {tool:'push',from:[-1.95,3.9,2.65],to:[-1.48,.35,3.42],radius:1.07},
    {tool:'push',from:[-.4,4.2,2.7],to:[-.82,1.1,2.48],radius:1.45}
  ]},
  stone('shrine-back','spire',[24,18,7],11,10,36,8,1.55,.31),
  stone('shrine-twin','spire',[19,19,6],8.6,7.7,27,16,1.7,.2),
  stone('knife','spire',[10,35,7],9,11,23,56,1.7,.15),
  stone('eaves','shelf',[13.6,37,16.5],15,8,5.7,33,1.3),
  stone('arrow','spire',[78,36,4],8,7,23,18,1.5,-.17),
  stone('pine-ledge','shelf',[76.4,36.7,13.8],13,7,4.6,170,1.1),
  stone('east-wall','wall',[117,18,7],24,12,31,69,2.3,.19),
  stone('near-tooth','spire',[32,76,-33],8,10,46,-32,1.95,.22),
  stone('southern-beak','shelf',[30.5,77,-1],12.3,7,5.8,139,1.35),
  stone('split-south','spire',[91,77,-34],12,8,45,28,2,-.16),
  far('sea-ward',[22,95,-53],15,11,49,17,2.8,.34),
  far('sea-arm',[39,100,-55],19,10,43,32,2.8,-.17),
  far('sea-cluster',[16,99,-54],9,9,48,11,2.4,.12),
  far('sea-crag',[58,113,-56],15,12,51,-28,3.25,.28),
  far('sea-a',[10,105,-64],20,21,55,18,4,.25),
  stone('sea-b','wall',[33,117,-72],44,20,53,36,4,.05,'scenic'),
  far('sea-c',[2,111,-66],14,14,48,-33,3.3,.1),
  far('sea-d',[80,102,-66],15,17,49,41,3.8,-.23),
  far('sea-e',[110,114,-79],24,27,59,-14,4,.22),
  far('sea-f',[152,47,-78],19,23,61,-25,4,.13),
  far('summit-a',[37,-35,3],20,22,62,25,4,.28),
  far('summit-b',[56,-42,3],23,21,44,-24,4,-.15),
  far('summit-c',[96,-37,1],21,17,59,37,4,-.15)
];
for(const kit of kits){
  if(kit.id==='wind-window'){kit.profile='granite-fractured';kit.weathering=.12;}
  if(kit.id==='shrine-back')kit.profile='granite-fractured';
  if(kit.id==='sea-arm'||kit.id==='blue-blade')kit.profile='layered-weathered';
  if(['west-spring','east-spring'].includes(kit.id))kit.material='rock-wet';
  if(['blue-crown','blue-lip','knife','shrine-twin','hare-tooth','southern-beak'].includes(kit.id))kit.material='limestone-dry';
}
const props=[
  ['jangseung-worn',17.6,55.8,.43,1.18],['jangseung-watch',18.2,60.5,-.57,1.02],
  ['jangseung-quiet',31,35,.3,1.18],['pine_b',38,34,-.47,1.22],
  ['pine_a',40.6,68,-.9,1.28],['pine_b',25,68,1.7,.93],
  ['pine_b',8,49,-1.85,1.4],['pine_a',96,54,1.22,1.21],
  ['pine_b',52,19,2.18,1.2],['pine_a',81,25,-1.78,1.1]
].map(([asset,x,y,rotation,scale],i)=>({id:'pass-'+i,kind:'doodad',asset,x,y,rotation,scale,...(asset.startsWith('pine')?{slopeAdapt:true}:{}),surfaceId:'ground'}));

const [input,output]=process.argv.slice(2);
const raw=await readFile(input);
if(createHash('sha256').update(raw).digest('hex')!=='ce525c539cca69035d771f20516793a3182c96ec4f6c6187ee9f84a7f384720c')
  throw Error('기준판 f53af4197의 06장 HMAP만 사용하세요. 수동 조형은 현행 HMAP에서 계속하세요.');
const source=JSON.parse(raw),t=source.terrain,{width:w,origin:[ox,oy]}=source.grid;
source.environment.valleyDepth=53;
t.surfaceSeed=seed;
source.structures.find(s=>s.id==='lower-stone-bridge').style='cave-stone';
const relief=composeTerrain({...source,base:t.heights,composition:{seed,worldcraft:true,modules,keep,
  warp:{amp:1.22,scale:8},unify:{drainage:false,thermal:0}}});
// The east haunch dies into an inclined bed of the same rock. Feather the
// strike back into the existing bank before it meets the stream.
t.heights=relief.heights.map((z,i)=>{
  const x=ox+i%(w+1),y=oy+Math.floor(i/(w+1));
  const r=Math.hypot((x-75.7)/3.48,(y-12.6+.14*(x-75))/3.84);
  if(r>=1||x<73||z<7)return z;
  const u=Math.min(1,2.2*(1-r));
  const bed=10.86+.27*(x-75)-.087*(y-12)+.08*fbm(seed,x,y,3);
  return Math.round((z+(bed-z)*u*u*(3-2*u))*1e4)/1e4;
});
for(let i=0;i<t.materials.length;i++){
  const x=i%w+ox+.5,y=Math.floor(i/w)+oy+.5,k=i+Math.floor(i/w);
  if(voids.some(polygon=>shapeSigned({polygon},x,y)<=0))t.voidMask[i]=true;
  if(t.materials[i]==='path')continue;
  const steep=Math.max(Math.abs(t.heights[k+1]-t.heights[k]),Math.abs(t.heights[k+w+1]-t.heights[k]));
  if(steep>1.3||relief.rock[k]>.46||Math.hypot(x-28,y-26)<11+fbm(seed,x,y,5)*3)t.materials[i]='rock';
}
const {map,regions}=addTerrainKits(source,{kits,seed,allowThrough:true});
for(const [surfaceId,x,y,scale,rotation] of [['blue-lip',74,11,1.16,1.17],['pine-ledge',73,36,.88,-.5],
  ['southern-beak',27,79,.87,-.44],['eaves',17,39,.95,2.1],['wind-window',59,10,.79,-.9]])
  props.push({id:'pine-'+surfaceId,kind:'doodad',asset:'pine_b',x,y,rotation,scale,surfaceId});
const auto=e=>e.generatedBy==='map-draft-v2'&&e.id.startsWith('draft-veg');
map.entities=[...map.entities.filter(e=>!auto(e)),...props,...map.entities.filter(e=>auto(e)&&
  !kits.some(({at:[x,y],width,depth=width,yawDeg,mode,use})=>{
    if(mode==='scenic')return false;
    const a=yawDeg*Math.PI/180,dx=e.x-x,dy=e.y-y,c=Math.cos(a),s=Math.sin(a);
    return Math.abs(dx*c+dy*s)<width*.67+3&&Math.abs(dy*c-dx*s)<depth*.72+(use==='skylight'?6:3);
  })&&!props.some(p=>Math.hypot(e.x-p.x,e.y-p.y)<2)&&e.y<70)];
const catalog=JSON.parse(await readFile(new URL('../../terrain/doodads.json',import.meta.url)));
console.log(regions);
const draft=buildCtePacket(map,catalog,{draft:true});
const invalid=new Set(draft.diagnostics.map(d=>d.id));
console.log(draft.diagnostics.filter(d=>!d.id?.startsWith('draft-veg')).map(d=>d.message).join('\n'));
map.entities=map.entities.filter(e=>!auto(e)||!invalid.has(e.id));
const packet=buildCtePacket(map,catalog);
console.log(map.entities.length,packet.surfaces.bodyRock.length/9);
await writeFile(output,serializeCteMap(map),{flag:'wx'});
