// Writes the chapter's map, campaign file and runtime data from plan.mjs.
//   node tools/rebirth/map-m1/build.mjs [--story: write campaign.json anew as well]
import {gimmickEntities,withGimmicks} from '../../../topview/tools/gimmick-list.mjs';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {GRID,PLAY,YARD,CLIMB,WALK,POOLS,LAMPS,LOGS,TREE,SHRINE,CAIRN,CART,CAMP,PASS_SET} from './plan.mjs';
import {sculpt,fbm,noise,hash,smooth,nearest,clamp} from './sculpt.mjs';
import {ROCKS} from './rocks.mjs';
import {plant} from './plant.mjs';
import {campaign,locations} from './story.mjs';
import * as offroad from './offroad.mjs';
import {buildCtePacket,resolveCteHydrology} from '../../../topview/src/cte/map.mjs';
import {heroEntities} from '../../../topview/src/rebirth/m1/hero-layout.mjs';
import {meshTerrainBody} from '../../../topview/src/cte/terrain-sculpt.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const inn=JSON.parse(fs.readFileSync(new URL('./inn.json',import.meta.url)));
const doodads=JSON.parse(fs.readFileSync(root+'topview/editable/terrain/doodads.json'));
const {cell,width:w,height:h,origin:[ox,oy]}=GRID;
const round=(v,n=3)=>+v.toFixed(n);

// The inn's yard keeps the ground its house was modelled on.
const old=(x,y)=>{const g=inn.ground,u=(x-g.origin[0])/g.cell,v=(y-g.origin[1])/g.cell,i=Math.max(0,Math.min(g.nx-2,Math.floor(u))),j=Math.max(0,Math.min(g.ny-2,Math.floor(v))),f=clamp(u-i),e=clamp(v-j),k=j*g.nx+i;
  return (g.z[k]*(1-f)+g.z[k+1]*f)*(1-e)+(g.z[k+g.nx]*(1-f)+g.z[k+g.nx+1]*f)*e;};
const land=sculpt(old),{nx}=land;
inn.material=(x,y)=>{const g=inn.ground,i=Math.floor((x-g.origin[0])/g.cell),j=Math.floor((y-g.origin[1])/g.cell);return i<0||j<0||i>=g.nx||j>=g.ny?'grass':['grass','path','dirt','rock'][+g.materials[j*g.nx+i]];};
inn.entities=inn.entities.filter(e=>/^rest-01/.test(e.id)||e.x<-12.8&&nearest([[-20.5,60.8],[-18.4,60.9],[-13.6,61.6],[-7.8,62.9]],e.x,e.y).d>1.7);
// Four things of the old road go along with the new one.
const beside={'rest-v3-boundary-0':[-11.2,64.6],'rest-v3-edge-knot-0':[-11.2,64.6],'rest-v3-edge-knot-other':[-11.2,64.6],'v4-boundary-post':[-4.6,60.5],'v4-boundary-lantern':[-4.6,60.5],'v4-presence-fern':[15.2,55.4],'v4-silhouette-fern':[20.6,50.0]};
const stand=([x,y])=>{let best=null;for(let b=-3;b<=3;b+=.4)for(let a=-3;a<=3;a+=.4){const p=[x+a,y+b],d=Math.hypot(a,b),off=nearest(land.walk,...p).d;
  if(off<1.5||nearest([[-18.4,60.9],[-13.6,61.6],[-7.8,62.9]],...p).d<1.5||[[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]].some(q=>land.slopeAt(p[0]+q[0],p[1]+q[1])>.42))continue;if(!best||d<best.d)best={d,p};}return (best?.p??[x,y]).map(v=>round(v));};
for(const id of ['rest-v3-boundary-0','v4-boundary-post','v4-presence-fern','v4-silhouette-fern'])beside[id]=stand(beside[id]);
beside['rest-v3-edge-knot-0']=beside['rest-v3-edge-knot-other']=beside['rest-v3-boundary-0'];beside['v4-boundary-lantern']=beside['v4-boundary-post'];
inn.entities.push(...inn.moved.map(e=>({...e,x:beside[e.id][0],y:beside[e.id][1]})));

const materials=[],route=[...land.climb,land.walk];
const worn=(x,y)=>nearest(land.look,x,y).d<.55+.5*noise(x*1.1,y*1.1,7)&&y>9||Math.hypot(x-land.look.at(-1)[0],y-land.look.at(-1)[1])<1.3+.6*noise(x,y,9);
for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=ox+(i+.5)*cell,y=oy+(j+.5)*cell,k=j*nx+i;
  const slope=Math.atan(land.slopeAt(x,y))*57.3,home=Math.hypot(x-YARD.x,y-YARD.y);
  const q=route.reduce((b,l)=>{const n=nearest(l,x,y);return n.d<b.d?n:b;},{d:Infinity});
  const stream=land.water[k],chute=land.chute[k],bank=land.stream&&nearest(land.stream,x,y),clearing=CLIMB.some(c=>c.flat&&Math.hypot(x-c.at[0],y-c.at[1])+(noise(x*.4,y*.4,3)-.5)*3<c.flat*.62);
  let m='grass';
  if(home<10.5)m=inn.material(x,y);
  const n=(fbm(x*.2,y*.2,3,77)-.5);
  if(m==='grass'&&(slope+n*10>42||bank.d<bank.row[3]+1.1||land.at(x,y)>30+n*12&&slope>24))m='rock';
  if(q.d<.62&&bank.d>bank.row[3]+.5&&home>8)m='path';
  else if(m!=='rock'&&(q.d<q.row[3]*.62||clearing||chute<1.25+n))m='dirt';
  else if(chute<1.0&&slope<43)m='dirt';
  if(worn(x,y))m='dirt';
  materials.push(m);
}
const cellOf=(x,y)=>[Math.floor((x-ox)/cell),Math.floor((y-oy)/cell)];
const water=POOLS.map(p=>({id:p.id,level:p.level,flow:p.flow,cells:land.pools[p.id],seed:{x:p.at[0],y:p.at[1]}}));
const structures=land.decks.map(b=>({id:b.id,kind:'bridge',style:b.style,strength:b.strength,start:b.start.map(v=>round(v)),end:b.end.map(v=>round(v)),width:b.width,deckLift:.025}));
const spots=locations(land),here=new URL('../../../topview/editable/cte/act1-01/',import.meta.url),before=JSON.parse(fs.readFileSync(new URL('final.hmap.json',here)));
// Who stands where is kept from the map as it is: others work on it, here and in campaign.json.
const units=before.entities.filter(e=>e.kind==='unit');
const source={
  schemaVersion:1,mapId:'act1-01-cte2',campaign:{stage:1},
  grid:{cellMeters:cell,width:w,height:h,origin:[ox,oy]},playBounds:PLAY,
  environment:{title:'연목 고갯길',climate:'pass',tileset:'yeonmok',cameraBounds:[PLAY[0]-22,PLAY[1]-22,PLAY[2]+22,YARD.y+14]},
  waterPolicy:'depth',hydrology:{mode:'auto',autoBasins:false,flowVersion:2,limitFlowHead:true},
  terrain:{surfaceId:'ground',surfaceSeed:20261223,heights:Array.from(land.z,v=>round(v)),materials,
    voidMask:Array(w*h).fill(false),cliffEdges:[],splitVertices:[]},
  terrainBodies:ROCKS(land),water,structures,entities:[],locations:spots,
};
// Props are set one group at a time; what cannot stand is reported, never forced.
const t0=performance.now();
// Rock may not cover water or trodden ground: ease each mass back until it fits.
const eased=new Map(),held=new Uint8Array(w*h),mark=(i,j)=>{if(i>=0&&j>=0&&i<w&&j<h)held[j*w+i]=1;};
materials.forEach((m,k)=>{if(m==='path')held[k]=1;});
for(const {rect:q} of spots)if(q.width<8)for(let j=Math.floor((q.y-oy)/cell);j<=(q.y+q.height-oy)/cell;j++)for(let i=Math.floor((q.x-ox)/cell);i<=(q.x+q.width-ox)/cell;i++)mark(i,j);
const flowing=resolveCteHydrology(source);
for(const row of flowing.water)if((row.halves?.length??0)>land.pools[row.id].length*2.6)console.log('! water runs over its rim',row.id,row.halves.length,land.pools[row.id].length);
for(const d of flowing.diagnostics??[])console.log('! water',d.id,d.code);
console.log('water',flowing.outlets.map(o=>o.from+'>'+(o.to??'out')).join(' '));
for(const row of flowing.water)for(const [i,j] of row.halves??row.cells)mark(i,j);
for(const {index} of flowing.patches??[])held[index>>1]=1;
for(const b of structures)for(const [x,y] of [b.start,b.end])for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const [a,c]=cellOf(x,y);mark(a+i,c+j);}
// The pass's own things: lamps to light, piles to let go, the made places.
const made=[
  ...LAMPS.map(({id,xy:[x,y]},i)=>({kind:'doodad',asset:'pass-lamp',id,x,y,rotation:round(i*1.3-.4)})),
  ...LOGS.map(({id,xy:[x,y],dir})=>({kind:'doodad',asset:'log-pile',id,x,y,rotation:round(Math.atan2(dir[0],dir[1]))})),
  ...heroEntities(PASS_SET),
].map(e=>({...e,surfaceId:'ground'}));
for(const e of made){const p=doodads[e.asset],r=(e.asset==='dangsan'?1.95:p.rx/40)+.35;for(let y=e.y-r;y<=e.y+r;y+=cell/2)for(let x=e.x-r;x<=e.x+r;x+=cell/2)if(Math.hypot(x-e.x,y-e.y)<=r+cell*.4)mark(...cellOf(x,y));}
const roofAt=(i,j)=>Math.min(land.z[j*nx+i],land.z[j*nx+i+1],land.z[j*nx+nx+i],land.z[j*nx+nx+i+1]);
source.terrainBodies=source.terrainBodies.filter(body=>{
  for(let tries=0;;tries++){
    const floor=new Map(),roof=new Map();
    for(const f of meshTerrainBody(body)){
      const xs=f.map(p=>p[0]),ys=f.map(p=>p[1]),lo=Math.min(...f.map(p=>p[2])),hi=Math.max(...f.map(p=>p[2]));
      for(let j=Math.floor((Math.min(...ys)-oy)/cell);j<=(Math.max(...ys)-oy)/cell;j++)for(let i=Math.floor((Math.min(...xs)-ox)/cell);i<=(Math.max(...xs)-ox)/cell;i++){
        const k=j*w+i;floor.set(k,Math.min(floor.get(k)??1e9,lo));roof.set(k,Math.max(roof.get(k)??-1e9,hi));}
    }
    let px=0,py=0,hit=0;const c=body.base.center;
    for(const [k,top] of roof){const i=k%w,j=(k/w)|0;if(!held[k]||top<roofAt(i,j)-.05)continue;
      const dx=c[0]-ox-(i+.5)*cell,dy=c[1]-oy-(j+.5)*cell,l=Math.hypot(dx,dy)||1;px+=dx/l;py+=dy/l;hit++;}
    if(!hit){if(tries)eased.set(body.id,tries);return true;}
    if(tries>22){console.log('rock left out',body.id,hit);return false;}
    const l=Math.hypot(px,py)||1,move=[px/l*.42,py/l*.42,0];
    body.base.center=c.map((v,i)=>round(v+move[i]));
    body.base.half=body.base.half.map((v,i)=>round(v*(i<2&&tries>3?.975:1)));
    body.domain=body.domain.map(p=>p.map((v,i)=>round(v+move[i])));
  }
});
const stone=new Uint8Array(w*h);
for(const body of source.terrainBodies)for(const f of meshTerrainBody(body)){
  const xs=f.map(p=>p[0]),ys=f.map(p=>p[1]),hi=Math.max(...f.map(p=>p[2]));
  for(let j=Math.floor((Math.min(...ys)-oy)/cell);j<=(Math.max(...ys)-oy)/cell;j++)for(let i=Math.floor((Math.min(...xs)-ox)/cell);i<=(Math.max(...xs)-ox)/cell;i++)
    if(i>=0&&j>=0&&i<w&&j<h&&hi>roofAt(i,j)-.1)stone[j*w+i]=1;}
const onRock=(x,y,r)=>{const [i0,j0]=cellOf(x-r,y-r),[i1,j1]=cellOf(x+r,y+r);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(stone[j*w+i])return true;return false;};
source.entities=[...units,...made,...inn.entities,...plant(land,{inn:[...inn.entities,...made,...gimmickEntities('act1-01').map(e=>({...e,hold:Math.max(1.75,(doodads[e.asset].rx??40)/40*(e.scale??1))})),...units.filter(e=>Number.isFinite(e.x)).map(e=>({...e,hold:1.15}))],spots,doodads,materials,onRock})];
// The places off the road come last: nothing planted before them may move.
const touched=offroad.shape(land);offroad.paint(materials,land);
source.terrain.heights=Array.from(land.z,v=>round(v));
source.entities.push(...offroad.things);
source.terrainBodies.push(...offroad.bodies());
console.log('off the road',touched.length,'heights');
const fixed=new Set([...units,...made,...inn.entities].map(e=>e.id)),dropped=[];
// Where the foot of something that grew reaches under the skirt of a rock, it gives way.
const settle=()=>{for(let tries=0;;tries++)try{return buildCtePacket(source,doodads,{draft:true});}catch(error){
  const hit=/embedded body .*\(cell (\d+),(\d+)/.exec(error.message);if(!hit||tries>40)throw error;
  const x=ox+(+hit[1]+.5)*cell,y=oy+(+hit[2]+.5)*cell,near=source.entities.filter(e=>!fixed.has(e.id)&&Math.hypot(e.x-x,e.y-y)<cell*1.5+.6*(e.scale??1));
  if(!near.length)throw error;
  source.entities=source.entities.filter(e=>!near.includes(e));dropped.push(...near.map(e=>e.id));
}};
let packet=settle();
console.log('rocks',source.terrainBodies.length,'settled in',Math.round(performance.now()-t0),'ms');
for(let pass=0;pass<4;pass++){
  const wrong=new Set((packet.diagnostics??[]).map(d=>d.id));
  for(const d of packet.diagnostics??[])if(/^off-/.test(d.id))console.log('! off the road',d.id,d.message);
  const next=source.entities.filter(e=>!(wrong.has(e.id)&&!fixed.has(e.id)&&!e.keep));
  if(next.length===source.entities.length)break;
  dropped.push(...source.entities.filter(e=>!next.includes(e)).map(e=>e.id));
  source.entities=next;
  packet=settle();
}
if(eased.size)console.log('rock eased',[...eased].map(e=>e.join(' x')).join(', '));
for(const e of source.entities)delete e.keep;
// Nothing grows on a thing that is not there.
{const there=new Set(source.entities.map(e=>e.id));source.entities=source.entities.filter(e=>!e.part||there.has(e.part));}
const left=packet.diagnostics??[];
console.log(`compile ${Math.round(performance.now()-t0)} ms, entities ${source.entities.length}, dropped ${dropped.length}`);
if(dropped.length)console.log('dropped',dropped.slice(0,60).join(' '));
for(const d of left)console.log('!',d.id,d.kind??'',d.message);
source.entities=withGimmicks(source.entities,'act1-01',e=>!fixed.has(e.id));
fs.writeFileSync(root+'topview/editable/cte/act1-01/final.hmap.json',JSON.stringify(source)+'\n');
if(process.argv.includes('--story'))fs.writeFileSync(root+'topview/editable/cte/act1-01/campaign.json',JSON.stringify(campaign(land),null,2)+'\n');
const xy=a=>a.map(v=>round(v,2));
const thin=line=>line.filter((_,i)=>i%3===0||i===line.length-1).map(p=>xy(p.slice(0,2)));
fs.writeFileSync(root+'topview/src/rebirth/m1/pass.mjs',`// Written by tools/rebirth/map-m1. World metres: x east, y south.
export const PASS=${JSON.stringify({
  route:land.climb.flatMap(thin),walk:thin(land.walk),
  lamps:LAMPS.map(({id,xy:p})=>({id,xy:p})),
  logs:LOGS,tree:TREE,shrine:SHRINE,cairn:CAIRN,cart:CART,camp:CAMP,
  yard:YARD,stream:land.stream.filter((_,i)=>i%3===0).map(p=>p.map(v=>round(v,2))),
  falls:{lip:[5.4,-13.9,16.3],foot:[6.6,-10.9,3.05],width:3.2},
  climb:CLIMB.map(({at,name})=>({at,...(name&&{name})})),
},null,1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g,(_,s)=>'['+s.replace(/\s+/g,'')+']')};
`);
