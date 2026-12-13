// 바람 없는 마당 / 놓지 못한 밤. One landscape and one set of fixed props.
// Replay with 6e4ad20e6 inputs only. Never overwrite hand-edited HMAPs.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {composeTerrain} from '../../../editor/landform-compose.mjs';
import {fbm} from '../../../editor/landform-presets.mjs';
import {addTerrainKits} from '../../../editor/terrain-kit.mjs';
import {vegetationVariation,vegetationRandom} from '../../../src/cte/vegetation.mjs';
import {paintTerrainCell} from '../../../src/cte/environment-catalog.mjs';
import {buildCtePacket,serializeCteMap} from '../../../src/cte/map.mjs';

const [nine,ten,output]=process.argv.slice(2);
async function base(path,hash){
  const data=await readFile(path);
  if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('6e4ad20e6 원본을 사용하세요.');
  return JSON.parse(data);
}
const approach=await base(nine,'4045e8ffe44c5a529f1757c4feb5b8d1be7b4ffe1b67e39f3c092d94d5592b9b');
const finale=await base(ten,'7893796189ba1e675b645f1be5f77db441c3e26eb05ea6516c852428e06dec2e');
const catalog=JSON.parse(await readFile(new URL('../../terrain/doodads.json',import.meta.url)));
const seed=9241,source=structuredClone(approach);
const {convoy}=JSON.parse(await readFile(new URL('campaign.json',import.meta.url)));
const ridge=(id,points,width,footZ)=>({use:'spur',id,points,width,footZ,shape:.91,rough:4.8,rockiness:.78});
const bank=(id,x,y,radius,height)=>({use:'tor',id,center:[x,y],radius,height,lobes:4,layer:1.4});
const modules=[
  ridge('folded-hills',[[-19,23,29],[1,8,33],[19,2,28],[36,-9,39],[48,-15,32],[64,-12,30],[91,3,35],[121,-10,28]],18,12),
  ridge('west-grove',[[-8,13,26],[1,19,23],[6,32,21],[-5,47,17],[-12,57,15]],10,9),
  ridge('back-of-the-hall',[[80,6,26],[97,2,30],[116,9,24],[131,26,20]],10,13),
  ridge('enclosure',[[127,32,17],[121,48,16],[125,68,13],[129,87,9]],9,5),
  ridge('old-orchard',[[57,49,12],[59,54,12],[62,67,8],[56,79,7]],7,2),
  bank('eaves',30,18,8,4.6),bank('split-ridge',13,39,7,4.1),
  bank('high-pines',62,18,6,3.6),bank('blind-wall',79,40,8,4.3),
  bank('lower-hill',17,65,6,3.8),bank('gate-hill',100,81,6,3.2)
];
const keep=[
  {shape:{rect:[-16,67,38,73]},feather:1.26,exact:true},
  {shape:{rect:[-16,62,8,99]},feather:7,exact:true},
  {shape:{rect:[20,70,47,86]},feather:5,exact:true},
  ...[[44,12],[46,15],[70,14],[93,36],[103,20],[114,25],[114,81],[79,25],[29,32],[66,37]].map(center=>
    ({shape:{circle:{center,radius:3.6}},feather:4,exact:true}))
];
const t=source.terrain,{width:w,origin:[ox,oy]}=source.grid;
const relief=composeTerrain({...source,base:t.heights,composition:{seed,worldcraft:true,modules,keep,
  warp:{amp:1.45,scale:8},unify:{drainage:false,thermal:0}}});
const smooth=x=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a);};
const rim=(x,y)=>Math.hypot((x-49)*.84,y-21);
const noise=(x,y)=>fbm(seed,x,y,4);
t.surfaceSeed=seed;
t.heights=relief.heights.map((z,i)=>{
  const x=ox+i%(w+1),y=oy+Math.floor(i/(w+1)),r=rim(x,y);
  // A broad shoulder with two battered lips on the downhill side.
  // The plinth continues through the roots, with the eastern edge sinking first.
  const rise=15.49-.101*(y-18.7)+noise(x,y)*.14-.43*smooth((r-8.45)/1.33)-.74*smooth((r-13)/2.43);
  const mix=smooth((18.8-r)/4.7)*smooth((y-7)/4);
  return Math.round((z+(rise-z)*mix)*1e4)/1e4;
});
for(let i=0;i<t.materials.length;i++){
  const x=i%w+ox+.5,y=Math.floor(i/w)+oy+.5,k=i+Math.floor(i/w);
  const r=rim(x,y),n=noise(x,y),s=r+n*1.36;
  const pitch=Math.max(Math.abs(t.heights[k+1]-t.heights[k]),Math.abs(t.heights[k+w+1]-t.heights[k]));
  let mat;
  if(s<7.4)mat=n>.16?'rock':'dirt';
  else if(s<13&&y>18)mat=s<10.9&&n>-.29||r>11.45&&r<12.6?'slate-weathered':'dirt';
  else if(pitch>1.12||relief.rock[k]>.5)mat='rock';
  else if([[29,32],[66,37],[93,36],[36,72]].some(([a,b])=>Math.hypot(x-a,y-b)+n<3.59))
    mat=n<-.21?'dirt':'slate-weathered';
  else if(y>31&&y<72&&Math.abs(x-48+12*smooth((y-32)/36)+Math.sin(y*.29)*1.54+n)<1.65)
    mat=n>.32?'grass':y<41&&n>-.24?'slate-weathered':'path';
  if(mat)paintTerrainCell(t,i,mat);
}
const stone=(id,use,at,width,depth,height,yawDeg,step,profile='granite-fractured')=>
  ({id,use,mode:'embed',at,width,depth,height,yawDeg,step,profile,weathering:.53,variation:.9});
const kits=[
  stone('fold-west','wall',[16,15,11],25,11,14,38,1.65),
  stone('fold-east','wall',[82,11,12],18,8,13,-36,1.55),
  stone('behind-the-shrine','wall',[51,4,12],19,8,12,-4,1.21,'layered-weathered'),
  stone('roots-west','wall',[39,18.6,13.14],6.4,5,5.3,28,.65),
  stone('roots-east','shelf',[59.2,18.35,13],7.2,6.5,5.8,-17,.67,'layered-weathered'),
  stone('west-court','shelf',[19.2,30.9,12],9,7.2,6.3,64,.89,'layered-weathered'),
  stone('east-court','wall',[78.8,39,9.8],13,7.4,9.25,59,1.09),
  stone('east-court-lip','shelf',[75.9,41.2,11],8.4,6.8,5,36,.75,'layered-weathered'),
  stone('west-lintel','wall',[17.4,62.7,3],8.8,5.7,7.41,11,.96),
  stone('orchard','wall',[58.3,55,4.8],14,7,8.8,65,1.12),
  stone('wayside','shelf',[51.2,76.8,.24],6.5,6,5.14,-19,.76,'layered-weathered'),
  stone('last-pines','wall',[98,80,-.42],12,7,8.2,-33,1.21),
  stone('east-hall','wall',[109,10,12],14,8,10,14,1.31)
];
// Exposed granite continues into the earth at each rock seat.
for(const {at:[px,py],width,depth,yawDeg} of kits){
  const c=Math.cos(yawDeg*Math.PI/180),s=Math.sin(yawDeg*Math.PI/180);
  for(let i=0;i<t.materials.length;i++){
    const x=i%w+ox+.5-px,y=Math.floor(i/w)+oy+.5-py;
    if(Math.hypot((x*c+y*s)/(width*.61+1.54),(y*c-x*s)/(depth*.61+1.54))<1+.11*noise(x,y))
      paintTerrainCell(t,i,'rock');
  }
}
const {map}=addTerrainKits(source,{kits,seed,allowThrough:true});
map.authoring.compose.modules.push(...modules.map(m=>m.id));
const prop=(id,asset,x,y,rotation=0,scale=1,surfaceId='ground')=>({id:'grove-'+id,asset,kind:'doodad',
  x,y,rotation,scale,surfaceId,...(asset.startsWith('pine_')?{slopeAdapt:true}:{})});
const auto=e=>e.id.startsWith('draft-veg');
const fixed=map.entities.filter(e=>!auto(e)&&e.kind==='doodad');
const move=(n,patch)=>Object.assign(fixed.find(e=>e.id==='stage-10-prop-'+n),patch);
move(5,{asset:'sacred-zelkova',x:50,y:18.7,scale:1});
move(8,{x:51.55,y:27.52,rotation:-.23,scale:1.43});
const offerings=[
  ['stone-offering-altar',46.6,25.77,.16,1.46],['seonang-cairn',45.3,26.85,.42,1.18],
  ['stone_lantern',54,30.1,-.53,1.26],['seonang-cairn',55.7,29.81,-.9,1.39],
  ['stone-offering-altar',52,25.91,-.34,1.16],['bell_rack',41,27.6,.61,1.29],
  ['jangseung-worn',38.95,27.55,.69,1.5],['jangseung-quiet',60,28,-.78,1.29],
  ['ritual_rope',32.1,32.1,-.22,1.34],['seonang-cairn',28.9,30,.37,1.34],
  ['seonang-cairn',65.12,34.64,-.21,1.52],['ritual_rope',68,34.9,-.66,1.43],
  ['stone-offering-altar',93.7,33.82,.16,1.55],['ritual_rope',95.6,35,-.71,1.3],
  ['seonang-cairn',91.2,34.1,1.7,1.27],['stone_lantern',89.6,36.21,.96,1.19],
  ['jangseung-worn',17.9,83.5,.54,1.34],['seonang-cairn',19.3,83,.16,1.13],
  ['ritual_rope',21.8,82.8,-.23,1.31],['stone_lantern',23.3,80.6,.5,1.27],
  ['bell_rack',39.42,73.5,.18,1.12],['jangseung-quiet',39.7,69,-.16,1.22],
  ['ritual_rope',41.6,69.9,-.42,1.18],['seonang-cairn',39.85,71,-.16,.99],
  ['seonang-cairn',34.3,60,2,1.2],['stone_lantern',42.58,53.1,-.96,1.24],
  ['ritual_rope',36.84,46.1,.46,1.28],['jangseung-watch',35.17,47,.8,1.18],
  ['seonang-cairn',50.5,42.27,-.57,1.07],['stone_lantern',51.92,41.2,-.49,1.34],
  ['cave-candle',46.15,27.17,.42,1.3],['cave-oil-lamp',47.21,26.48,.1,1.2],
  ['cave-candle',46.27,26.66,2,.91],['cave-oil-lamp',51.17,26.49,1,1.17],
  ['cave-candle',43.39,29.78,.2,1.28],['cave-candle',54.68,30.79,.44,1.46],
  ['cave-candle',26.41,33.3,.41,1.32],['cave-candle',69.22,36.33,.12,1.25],
  ['cave-oil-lamp',93.04,35.15,-.71,1.22],['cave-candle',92.51,34.49,-.11,.84],
  ['cave-oil-lamp',18.81,83.8,.4,1.22],['cave-candle',40,71.77,2,1.28],
  ['ritual_rope',11.4,85.56,-.42,1.2],['seonang-cairn',9.7,85.44,.71,1.5],
  ['stone_lantern',17.9,88.7,-.71,1.3]
];
const props=offerings.map((a,i)=>prop('vow-'+i,...a));
// Discontinuous courses. Gaps between fallen blocks expose the older terrace.
for(const [i,a] of [-1.21,-.86,-.54,-.21,.32,.67,1.04].entries()){
  const x=49+14.8*Math.sin(a),y=21+12.51*Math.cos(a);
  props.push(prop('course-'+i,'terrace_wall',+x.toFixed(3),+y.toFixed(3),a+.62,1.28+.14*Math.sin(5*i)));
}
for(const [i,a] of [
  [34,22,.61,1.58],[35.7,12,2.5,1.18],[65.4,25,-1,1.58],[69,23,1,1.41],
  [36.4,35,1.27,1.52],[61,34,-1.27,1.45],[86,38,-.6,1.46],[97,32,-1.68,1.52],
  [12,82,.6,1.2],[11,79.7,.2,1.22],[29,68,.36,1.52],[27,67.3,-1,1.56],
  [44.8,66.7,1.73,1.52],[32.1,45,-.8,1.32],[54.6,42,2.06,1.53],[24,64,.8,1.5]
].entries())props.push(prop('pine-'+i,i%3?'pine_b':'pine_a',...a));
const ground=map.entities.filter(e=>auto(e)&&rim(e.x,e.y)>16.7&&
  !props.some(p=>Math.hypot(p.x-e.x,p.y-e.y)<2.31)&&
  !kits.some(({at:[x,y],width})=>Math.hypot(x-e.x,y-e.y)<Math.max(width*.67+1.7,8))&&
  !(e.y>35&&e.y<72&&Math.abs(e.x-48+12*smooth((e.y-32)/36))<4.63));
// Break the bare ridge with knots of pine, then let the compiler discard
// saplings whose real root contact would float or overlap older growth.
for(const [g,[cx,cy,rx,ry,count]] of [
  [35,4,6,7,25],[67,2,8,9,29],[26,21,5,6,16],[94,18,6,8,14],[81,28,6,5,11],
  [9,46,7,9,18],[5,64,5,7,12],[55,70,6,13,12],[31,40,5,9,14],[62,46,6,8,11],
  [69,61,4,5,13],[19,74,5,4,9],[110,73,4,6,13],[43,4,18,5,25]
].entries()){
  for(let i=0;i<count;i++){
    const key=seed+g*100+i,r=k=>vegetationRandom(key,k);
    const x=+(cx+(2*r('x')-1)*rx).toFixed(3),y=+(cy+(2*r('y')-1)*ry).toFixed(3);
    if(source.locations.some(({rect:r})=>r&&x>r.x-1&&x<r.x+r.width+1&&y>r.y-1&&y<r.y+r.height+1))continue;
    if(convoy.some(({xy:[a,b]})=>Math.hypot(x-a,y-b)<1.8))continue;
    if(y>63&&y<73&&x<38)continue; // Keep both rest departures in their original clearing.
    if(kits.some(({at:[px,py],width,depth,yawDeg})=>{
      const c=Math.cos(yawDeg*Math.PI/180),s=Math.sin(yawDeg*Math.PI/180);
      return Math.hypot(((x-px)*c+(y-py)*s)/(width*.67+3),((y-py)*c-(x-px)*s)/(depth*.67+3))<1;
    })||[...props,...fixed,...ground].some(e=>Math.hypot(e.x-x,e.y-y)<2.04))continue;
    const row=prop(key,r('pine')<.5?'pine_a':'pine_b',x,y,r('yaw')*6.28,1.07+.52*r('size'));
    ground.push({...row,id:'draft-veg-grove-'+key,trunkExtension:.5+3.5*r('tall'),
      variation:vegetationVariation(row.asset,key,.59)});
  }
}
const scenes=[approach,finale].map(({mapId,environment,playBounds,campaign,entities,locations,authoring})=>({
  ...map,mapId,environment,playBounds,campaign,locations,authoring:{...authoring,compose:map.authoring.compose},
  entities:[...fixed,...props,...entities.filter(e=>e.kind!=='doodad'),...ground]
}));
const invalid=new Set();
for(const scene of scenes){
  const draft=buildCtePacket(scene,catalog,{draft:true});
  for(const d of draft.diagnostics){
    if(!d.id?.startsWith('draft-veg'))console.log(d.id,d.message);
    else invalid.add(d.id);
  }
}
for(const scene of scenes){
  scene.entities=scene.entities.filter(e=>!invalid.has(e.id));
  const packet=buildCtePacket(scene,catalog);
  console.log(scene.mapId,scene.entities.length,packet.surfaces.bodyRock.length/9);
  await writeFile(output+'/'+scene.mapId+'.json',serializeCteMap(scene),{flag:'wx'});
}
