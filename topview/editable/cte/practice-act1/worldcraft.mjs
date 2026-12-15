// 허공터 · 1막 — 구름 바다 위에 떠 있는 산마루 수련터.
// 저작 원천: 이 스크립트가 final.hmap.json 을 처음부터 다시 만든다.
//   node topview/editable/cte/practice-act1/worldcraft.mjs
// 북쪽은 높은 암벽과 걸린 못의 폭포, 서쪽은 두 단 바위 단구와 솔숲,
// 가운데는 폭포에서 남쪽 낭떠러지로 흘러 떨어지는 개울,
// 동쪽은 자연 암교를 지나 오르는 서낭터와 장승 언덕, 남·동쪽 가장자리는 허공이다.
// 몬스터는 수련 지점(practiceStation)마다 그 자리에 있을 법한 무리로 둔다.
import {writeFile} from 'node:fs/promises';
import {fbm,ridged,smooth,clamp,mix,smin,smax,pointInPolygon} from '../../../editor/landform-presets.mjs';
import {addTerrainKits} from '../../../editor/terrain-kit.mjs';
import {readFile} from 'node:fs/promises';
import {buildCtePacket,cteTerrainTopology,loadCteMap,serializeCteMap} from '../../../src/cte/map.mjs';
import {CTE_ACTORS} from '../../../src/cte/editor-actors.mjs';

const seed=140917,W=104,H=88,OX=0,OY=0;
const out=new URL('./final.hmap.json',import.meta.url);
const round=z=>Math.round(z*1e4)/1e4;

// ---- shapes -----------------------------------------------------------------
const polygon=points=>(x,y)=>{
  let d=Infinity;
  for(let i=0;i<points.length;i++){
    const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length],dx=bx-ax,dy=by-ay;
    const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
    d=Math.min(d,Math.hypot(x-ax-dx*t,y-ay-dy*t));
  }
  return pointInPolygon(points,x,y)?-d:d;
};
function polyline(points){
  const station=[0];
  for(let i=1;i<points.length;i++)station.push(station[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
  return (x,y)=>{
    let best={d:Infinity,s:0};
    for(let i=1;i<points.length;i++){
      const [ax,ay]=points[i-1],[bx,by]=points[i],dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
      const t=clamp(((x-ax)*dx+(y-ay)*dy)/l2,0,1),d=Math.hypot(x-ax-dx*t,y-ay-dy*t);
      if(d<best.d)best={d,s:station[i-1]+t*Math.sqrt(l2),t:(station[i-1]+t*Math.sqrt(l2))/station.at(-1)};
    }
    return best;
  };
}

// The rim of the floating ridge. Outside it the ground breaks off into the void.
const rim=polygon([[-4,-4],[108,-4],[108,22],[99,27],[97,40],[94,52],[89,62],[80,69],[68,73],[56,77],[45,80],[32,78],[20,76],[9,73],[-4,70]]);
// Stream: from the plunge pool under the hanging tarn, south-west to the rim.
const stream=polyline([[58,24],[57,31],[53,38],[50,46],[51,53],[48,60],[44,67],[45,74],[45,82]]);
const POOL=[58,22.6],TARN=[58,10.5],BRIDGE=[[44,58],[54,58]];
// The fall leaves a narrow spout at y=17.5 with forward speed and lands about
// THROW metres out, inside the plunge pool rather than at its back edge.
const SPOUT=2.2,LIP=17.5,THROW=2.3;
// Plunge pool: an irregular bowl under the fall (normalised radius, 1 = shore).
function poolN(x,y){
  const dx=(x-POOL[0])/6.6,dy=(y-POOL[1])/(y<POOL[1]?5.6:6.3),a=Math.atan2(dy,dx);
  return Math.hypot(dx,dy)/(1+.13*Math.sin(3*a+1.3)+.08*Math.sin(5*a+.4)+fbm(seed+22,x,y,3)*.22);
}
const poolR=(x,y)=>poolN(x,y)*6.2;
// Bluff benches on the west.
const bench=polygon([[11,21],[31,19.5],[36,27],[34.5,35],[27,40],[15,41],[10,32]]);
const crown=polygon([[13.5,21.5],[24.5,21],[26,28.5],[21,31.5],[14.5,30]]);
// Hanging valley above the falls.
// Only the spout keeps an explicit lip; the rest of the valley ends behind a continuous wall.
const notch=(x,y)=>Math.min(Math.max(Math.abs(x-58)-6.5,y-15.6),Math.max(Math.abs(x-58)-SPOUT,y-LIP));
// Ramps: meadow → middle bench, middle bench → crown.
const rampLow=polyline([[43,49],[38,42],[33.5,36.5],[31,34]]);
const rampHigh=polyline([[29.5,37.5],[33,32],[31.6,26.2],[27.6,24.6],[25,24.4]]);
// Trails (paint only).
const trail=polyline([[15,64],[24,61],[34,59],[44,59],[50,58],[58,55],[64,51],[70,46],[75,41]]);
const spur=polyline([[44,59],[43,49]]);
const knollPath=polyline([[75,41],[80,35],[84,29],[87,25]]);

// ---- height fields ---------------------------------------------------------------
function mass(x,y){
  // Back wall: a broken granite shoulder rising north, carved by the notch valley.
  const rise=Math.max(0,24-y),west=Math.max(0,9-x);
  const crag=(ridged(seed,x,y,13,4)-.45)*clamp(rise/6,0,1)*7;
  let z=1.4+rise*rise*.055+rise*1.05+crag+west*1.2+Math.max(0,west-4)*.9;
  const valley=12.8+Math.abs(x-58)*1.7+Math.max(0,17-y)*.08;
  if(y<20)z=smin(z,valley+Math.max(0,y-17.5)*4,2.2);
  return z;
}
function ground(x,y){
  let z=1.25+fbm(seed+1,x,y,17)*.65+fbm(seed+2,x,y,5)*.12;
  // Shrine terrace and the warden's knoll to the east.
  z=smax(z,4.6+fbm(seed+3,x,y,9)*.2-Math.max(0,Math.hypot((x-77)/1.15,y-40)-10)*.34,2);
  z=smax(z,7.4-Math.max(0,Math.hypot(x-87.5,y-25)-4.5)*.42,1.5);
  // Gentle fall toward the south rim, a pine slope on the west.
  z-=smooth((y-60)/16)*.45;
  z=smax(z,mass(x,y),2.4);
  // Bluff: two benches with steep weathered faces (a continuous surface, no cell-stepped walls).
  {
    const b=bench(x,y),c=crown(x,y);
    if(b<4)z=smax(z,benchHeight(x,y)-Math.max(0,b)*3.1+fbm(seed+6,x,y,3)*.35*clamp(b,0,1),.6);
    if(c<5)z=smax(z,crownHeight(x,y)-Math.max(0,c)*3.4+fbm(seed+8,x,y,3)*.4*clamp(c,0,1),.5);
  }
  // Amphitheatre under the falls.
  const a=Math.hypot((x-POOL[0])/1.25,y-POOL[1]+1.5);
  z=smin(z,.9+Math.max(0,a-7.5)*1.9,1.6);
  // Ramp to the middle bench.
  {
    const {d,t}=rampLow(x,y),top=mix(z,6.6,smooth(t*1.15));
    const w=1-smooth((d-2.2)/2.6);
    if(w>0)z=mix(z,Math.max(z,top),w);
  }
  // Stream channel and plunge pool.
  {
    const {d}=stream(x,y),n=poolN(x,y);
    const bed=-.85+smooth((d-.6)/1.8)*.5;
    z=mix(Math.min(z,bed),z,smooth((d-1.6)/3.2));
    if(n<1)z=Math.min(z,.05-1.7*(1-n**3));
  }
  // Horseshoe wall around the back half of the pool. Its foot follows the pool's own
  // irregular shore: a shelving bank first (the water reaches in under the wall line),
  // then a steep, bumpy face. Only the spout keeps an explicit lip.
  {
    const dx=Math.abs(x-58),s=(poolN(x,y)-1)*6.2;
    const w=(1-smooth((y-POOL[1]-1.5)/4))*smooth((dx-SPOUT)/.8)*(1-smooth((dx-11)/3));
    if(w>0&&s>-.6){
      const top=12.8+dx*1.7+fbm(seed+23,x,y,3)*.9;
      const foot=1.6+fbm(seed+21,x,y*.6,2.6)*.9+ridged(seed+24,x,y,1.8,3)*.5;
      const wall=Math.min(top,Math.max(s*.5,(s-foot)*5.5));
      z=mix(z,smax(z,wall,.5),w);
    }
  }
  // Level footings for the ford bridge (grid-aligned so the bank breaks at the deck end).
  {
    const [[ax,ay],[bx]]=BRIDGE,wy=1-smooth((Math.abs(y-ay)-3)/2);
    if(wy>0){
      if(x<=ax)z=mix(z,1.35,wy*(1-smooth((ax-x-3)/2)));
      else if(x>=bx)z=mix(z,1.35,wy*(1-smooth((x-bx-3)/2)));
      else z=mix(z,Math.min(z,.85-Math.min(x-ax,bx-x)*.3),wy);
    }
  }
  // Beyond the rim the ridge breaks off into the void.
  const e=rim(x,y);
  if(e>0)z-=e**1.35*6.5+fbm(seed+9,x,y,4)*1.4*clamp(e,0,1);
  return z;
}
function benchHeight(x,y){
  let z=6.6+fbm(seed+4,x,y,7)*.25;
  const {d,t}=rampHigh(x,y),w=1-smooth((d-1.5)/1.6);
  if(w>0)z=mix(z,mix(6.6,12.2,clamp(t*1.08,0,1)),w);
  return z;
}
const crownHeight=(x,y)=>12.2+fbm(seed+5,x,y,6)*.3;
function tarnHeight(x,y){
  let z=mass(x,y)+.15;
  const r=Math.hypot((x-TARN[0])/1.25,y-TARN[1]);
  if(r<4.6)z=Math.min(z,12.55-1.5*(1-(r/4.6)**3));
  if(Math.abs(x-58)<1.6&&y>TARN[1])z=Math.min(z,12.25-(y-TARN[1])*.02);
  return z;
}
const DROP=46;

// ---- labels, cliffs and fans ----------------------------------------------------------
// 0 ground · 1 middle bench · 2 crown · 3 hanging valley · 4 rim face (dropped)
const label=new Int8Array(W*H),voidMask=Array(W*H).fill(false);
for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){
  const x=OX+cx+.5,y=OY+cy+.5,i=cy*W+cx,e=rim(x,y);
  if(e>5.5){voidMask[i]=true;label[i]=-1;continue;}
  // The stream mouth keeps a short explicit lip so the outflow pours off the edge.
  label[i]=notch(x,y)<0?3:e>-1.3&&stream(x,y).d<5.5?4:0;
}
for(let pass=0;pass<4;pass++)for(let cy=0;cy<H-1;cy++)for(let cx=0;cx<W-1;cx++){
  const a=cy*W+cx,b=a+1,c=a+W,d=c+1;
  if(label[a]===label[d]&&label[b]===label[c]&&label[a]!==label[b]){
    const low=Math.min(label[a],label[b]);
    if(low>=0)label[a]=label[b]=label[c]=label[d]=low;
  }
}
function fanHeight(vx,vy,k){
  const x=OX+vx,y=OY+vy;
  if(k===4)return ground(x,y)-9-Math.max(0,rim(x,y))*2;
  if(k===3)return tarnHeight(x,y);
  if(k===2)return crownHeight(x,y);
  if(k===1)return benchHeight(x,y);
  return ground(x,y);
}
const cell=(cx,cy)=>cx>=0&&cy>=0&&cx<W&&cy<H&&!voidMask[cy*W+cx]?cy*W+cx:-1;
const differs=(vx,vy,a,b)=>Math.abs(fanHeight(vx,vy,label[a])-fanHeight(vx,vy,label[b]))>.3;
const cliffEdges=[];
for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){
  const here=cell(cx,cy);if(here<0)continue;
  const up=cell(cx,cy-1),left=cell(cx-1,cy);
  if(up>=0&&label[up]!==label[here]&&(differs(cx,cy,up,here)||differs(cx+1,cy,up,here)))cliffEdges.push({axis:'x',x:cx,y:cy});
  if(left>=0&&label[left]!==label[here]&&(differs(cx,cy,left,here)||differs(cx,cy+1,left,here)))cliffEdges.push({axis:'y',x:cx,y:cy});
}
const terrain={surfaceId:'ground',surfaceSeed:seed,heights:Array((W+1)*(H+1)).fill(0),
  materials:Array(W*H).fill('grass'),voidMask,cliffEdges,splitVertices:[]};
const map={schemaVersion:1,mapId:'practice-act1',grid:{width:W,height:H,cellMeters:1,origin:[OX,OY]},terrain,
  water:[],structures:[],entities:[],locations:[]};
const topology=cteTerrainTopology(map,{ignoreOverrides:true});
for(let vy=0;vy<=H;vy++)for(let vx=0;vx<=W;vx++){
  const v=vy*(W+1)+vx,fans=topology.fans(vx,vy).filter(f=>f.length);
  if(!fans.length)continue;
  const zs=fans.map(fan=>round(fanHeight(vx,vy,label[fan[0]])));
  terrain.heights[v]=zs[0];
  for(let j=1;j<fans.length;j++)if(Math.abs(zs[j]-zs[0])>1e-6){
    const c=Math.min(...fans[j]);
    terrain.splitVertices.push({x:vx,y:vy,cellX:c%W,cellY:Math.floor(c/W),z:zs[j]});
  }
}

// ---- paint ----------------------------------------------------------------------------
const visual={},Z=terrain.heights;
const steepAt=(cx,cy)=>{const v=cy*(W+1)+cx;return Math.max(Math.abs(Z[v+1]-Z[v]),Math.abs(Z[v+W+1]-Z[v]),Math.abs(Z[v+W+2]-Z[v]));};
for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){
  const i=cy*W+cx,k=label[i];if(k<0)continue;
  const x=OX+cx+.5,y=OY+cy+.5,v=cy*(W+1)+cx,steep=steepAt(cx,cy);
  let m='grass';
  if(k===4||steep>.78||Z[v]>15)m='rock';
  else if(k>=1&&k<=2)m=steep>.45||fbm(seed+12,x,y,4)>.25?'rock':'dirt';
  else if(k===3)m='rock';
  else if(trail(x,y).d<1.1||spur(x,y).d<.9||knollPath(x,y).d<.9||rampLow(x,y).d<1.3&&rampLow(x,y).t>.05||rampHigh(x,y).d<1)m='path';
  else if(stream(x,y).d<2.6||poolR(x,y)<7.4)m=steep>.4?'rock':'dirt';
  else if(fbm(seed+11,x,y,8)>.32&&steep<.4)m='dirt';
  else if(steep>.55)m='rock';
  terrain.materials[i]=m;
  if(m==='rock'&&(Math.hypot((x-POOL[0])/1.2,y-POOL[1]+2)<10||k===3&&Math.abs(x-58)<4))visual[i]='rock-wet';
}
terrain.visualMaterials=visual;

// ---- water ------------------------------------------------------------------------------
const below=(cx,cy,level)=>{const v=cy*(W+1)+cx;return Math.min(Z[v],Z[v+1],Z[v+W+1],Z[v+W+2])<level-.02;};
// Flood from the seed cell so a stray wet hollow never becomes a split body.
const cellsWhere=(test,[sx,sy])=>{
  const ok=new Set();for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++)if(test(cx,cy,OX+cx+.5,OY+cy+.5))ok.add(cy*W+cx);
  const start=Math.floor(sy-OY)*W+Math.floor(sx-OX),seen=new Set(ok.has(start)?[start]:[]),queue=[...seen];
  while(queue.length){const i=queue.pop();for(const j of [i-1,i+1,i-W,i+W])if(ok.has(j)&&!seen.has(j)&&Math.abs(j%W-i%W)<=1){seen.add(j);queue.push(j);}}
  return [...seen].sort((a,b)=>a-b).map(i=>[i%W,Math.floor(i/W)]);
};
map.water=[
  {id:'hanging-tarn',level:12.55,flow:[0,0],fallThrow:THROW,seed:{x:TARN[0],y:TARN[1]},
    cells:cellsWhere((cx,cy)=>label[cy*W+cx]===3&&below(cx,cy,12.55),TARN)},
  {id:'ridge-stream',level:0,flow:[0,0],seed:{x:POOL[0],y:POOL[1]},
    cells:cellsWhere((cx,cy,x,y)=>label[cy*W+cx]===0&&below(cx,cy,0)&&(stream(x,y).d<4||poolN(x,y)<1.8),POOL)}
];
map.hydrology={autoBasins:false,flowVersion:2,limitFlowHead:true,mode:'auto'};
map.waterPolicy='depth';

// ---- granite --------------------------------------------------------------------------------
const stone=(id,use,at,width,depth,height,yawDeg,step,lean=0,mode='embed')=>({id,use,mode,at,width,depth,height,yawDeg,step,lean,variation:.9});
const far=(id,at,w,d,h,yaw,step,lean)=>stone(id,'spire',at,w,d,h,yaw,step,lean,'scenic');
const kits=[
  // Jambs of the falls; the east one leans over the plunge pool.
  stone('falls-west','spire',[44,11.5],8.5,8,30,14,1.6,.12),
  stone('falls-east','spire',[73,12],8.5,8,34,-20,1.7,-.16),
  // The bluff's back wall and a broken tooth on its shoulder.
  stone('bluff-wall','wall',[19,14],24,9,24,-6,1.9,.08),
  stone('bluff-tooth','spire',[35,22],6.5,6,15,30,1.3,-.12),
  // The natural arch the trail passes under on the way to the shrine terrace.
  stone('shrine-arch','stone-arch',[66.5,48.5,.9],20,6.5,12,50,.95),
  // Stacks standing out of the void below the rim.
  far('rim-stack-west',[25,100,-34],10,9,46,10,2,.1),
  far('rim-stack-east',[118,60,-36],11,10,50,-24,2.2,-.14),
  far('void-a',[128,44,-70],18,16,62,20,3.6,.18),
  far('void-b',[118,96,-80],22,19,70,-30,4,-.1),
  far('void-c',[72,112,-84],17,15,58,12,3.4,.24),
  far('void-d',[22,108,-78],24,20,66,-14,4,.12),
  far('far-peak-a',[-34,20,8],28,24,74,-12,4,.14),
  far('far-peak-b',[30,-40,24],30,26,80,24,4,-.12),
  far('far-peak-c',[96,-36,18],26,22,70,-36,4,.2)
];
for(const kit of kits){
  if(['falls-west','falls-east'].includes(kit.id))kit.material='rock-wet';
  if(kit.id==='bluff-wall')kit.profile='layered-weathered';
}
const built=addTerrainKits(map,{kits,seed,allowThrough:true});
const nearKit=(x,y,pad)=>built.bodies.some(({mode,bounds:[l,t,r,b]})=>mode==='embed'&&x>l-pad&&x<r+pad&&y>t-pad&&y<b+pad);
const result=built.map;

// ---- props --------------------------------------------------------------------------------
let propN=0;
const prop=(asset,x,y,rotation=0,scale=1,extra={})=>({id:'hg-'+asset+'-'+propN++,kind:'doodad',asset,x,y,rotation:round(rotation),scale,surfaceId:'ground',...extra});
const props=[
  // Entrance: a seonang cairn and a pair of guardian posts where the trail begins.
  prop('seonang-cairn',11.5,59.5,.4),prop('jangseung-watch',21.5,58.8,1.4),prop('jangseung-quiet',22.2,63.6,1.6),
  prop('ritual_rope',21.8,61.2,1.5),
  // Scavengers' clearing: a fallen pine.
  prop('deadfall',35.5,55.2,.35,1.1),prop('stump',38.2,53.4,1.1),
  // Lookout on the crown and its stockade lip.
  prop('lookout',18.6,24.6,.2),prop('palisade',23,26.6,1.75),prop('firewood-stack',16.4,27.2,.5),
  prop('cut-log',33.4,29.4,.4),
  // Shrine terrace.
  prop('shrine',80.5,36.2,3.6),prop('stone_lantern',75.6,37.5),prop('stone_lantern',82.6,41.2),
  prop('terrace_wall',72.1,43.6,.75),prop('terrace_wall',74.9,46,.75),prop('altar',78.4,39.4,3.6),
  // Funeral road below the arch: flags left on the bier route.
  prop('funeral_flags',75,63.6,.9),prop('funeral_flags',82,60.2,.9),prop('soul-knot-rust',78.6,62.4,.4),
  // Warden's knoll.
  prop('stone-offering-altar',88.6,23.4,2.6),prop('jangseung-worn',85.4,21.6,2.4),prop('jangseung-watch',91.4,26.2,2.9),
  prop('ritual_rope',88.3,21.2,2.6),
  // Grave grove between the bluff and the stream.
  prop('seonang-cairn',39.4,33.2,.2,.9),prop('seonang-cairn',43.6,36.4,1.2,.8),prop('soul-knot-violet',41.4,34.6,.6),
  // Old guardian pine the crows nest in.
  prop('guardtree',31.6,46.8,.6,1.1),
  // Stepping stones at the ford, ferns at the pool.
  prop('washstones',50.6,49.6,.2),prop('washstones',47.4,62.6,1.1),
];
// Bridge where the trail crosses the stream.
result.structures=[{id:'ford-bridge',kind:'bridge',start:BRIDGE[0],end:BRIDGE[1],width:2.4}];

// ---- actors ---------------------------------------------------------------------------------
const actor=(id,asset,x,y,extra={})=>({id,kind:'unit',asset,team:CTE_ACTORS[asset].team,x,y,surfaceId:'ground',
  radius:round(CTE_ACTORS[asset].radius),rotation:0,...extra});
const group=(station,rows)=>rows.map(([asset,x,y,z],slot)=>actor(station+'-'+(slot+1),asset,x,y,
  {practiceStation:station,slot,...(z!==undefined?{airborne:true,z}:{})}));
const zAt=(x,y)=>{const cx=Math.floor(x-OX),cy=Math.floor(y-OY),v=cy*(W+1)+cx;return Math.max(Z[v],Z[v+1],Z[v+W+1],Z[v+W+2]);};
export const PRACTICE_GROUPS={
  // 산개 무리 넷이 쓰러진 소나무 곁을 뒤진다 · 탁 트인 풀밭의 첫 표적.
  precision:[['hound',33.6,57.8],['hound',35.6,58.4],['hound',37.4,57.2],['hound',35.2,60.2]],
  // 단구 망꾼: 망루 마루에 모인 사람 셋, 오르막 발치를 파헤치는 멧돼지 한 쌍.
  elevation:[['human',20.8,26.2],['human',21.6,24.6],['human',23.9,25.4],['boar',41.4,47.2],['boar',43.1,45.8]],
  // 서낭터 담장 뒤에 모인 사람 둘과 수의귀 둘.
  shelter:[['human',72.8,41.6],['human',74.5,40.3],['shade',77.2,38.4],['shade',75.8,36.9]],
  // 개울가: 물 마시는 사슴 한 쌍, 산개 둘, 못가에 선 혼.
  water:[['stag',55.8,42.6],['stag',57.6,44.2],['hound',46.4,51.6],['hound',48.1,50.2],['ghost',53.4,29.4]],
  // 암교 아래 장례 행렬: 상두꾼 넷, 수의귀 둘, 앞서 떠가는 혼등 둘.
  mixed:[['mourner',76.6,61.2],['mourner',78.3,60.4],['mourner',80,59.6],['mourner',77.8,62.8],
    ['shade',82.4,57.8],['shade',81.4,60.9],['lantern',73.4,60.4,null],['lantern',75.2,63.4,null]],
  // 수호 소나무의 까마귀 떼, 폭포 바위틈의 산박쥐 한 쌍.
  air:[['crow',30.4,45.4,null],['crow',32,46.9,null],['crow',33.4,48.2,null],['bat',64.6,21.6,null],['bat',66.5,22.7,null]],
  // 장승 언덕의 주인.
  elite:[['warden',88.4,25.4]],
  // 무덤 숲에 모인 혼 둘과 수의귀 둘.
  spirit:[['ghost',40.6,35.2],['ghost',42.3,36.5],['shade',44.2,38.2],['shade',42.5,38.9]]
};
const lift={lantern:2.6,crow:6.4,bat:3.4};
// Keep each ground actor on its authored spot when it is level enough, otherwise
// on the nearest dry, gentle cell of the same terrace within 3 m.
const wetCells=new Set(map.water.flatMap(w=>w.cells.map(c=>c.join())));
const settled=[];
function settle(x,y){
  const free=(px,py)=>settled.every(([qx,qy])=>Math.hypot(px-qx,py-qy)>=1.3);
  const keep=p=>(settled.push(p),p);
  const ok=(cx,cy)=>cx>0&&cy>0&&cx<W-1&&cy<H-1&&label[cy*W+cx]===label[Math.floor(y)*W+Math.floor(x)]&&
    steepAt(cx,cy)<.42&&[[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dy])=>!wetCells.has([cx+dx,cy+dy].join())&&steepAt(cx+dx,cy+dy)<.5);
  if(ok(Math.floor(x),Math.floor(y))&&free(x,y))return keep([x,y]);
  let best=null;
  for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
    const cx=Math.floor(x)+dx,cy=Math.floor(y)+dy,d=Math.hypot(dx,dy);
    if(ok(cx,cy)&&free(cx+.5,cy+.5)&&(!best||d<best[2]))best=[cx+.5,cy+.5,d];
  }
  if(!best)throw Error('no level ground near '+x+','+y);
  return keep(best.slice(0,2));
}
const units=[actor('p-archer','seolo',...settle(21,63.5)),
  ...Object.entries(PRACTICE_GROUPS).flatMap(([station,rows])=>group(station,rows.map(([asset,x,y,z])=>
    z===null?[asset,x,y,round(zAt(x,y)+lift[asset])]:[asset,...settle(x,y)])))];

// ---- vegetation -------------------------------------------------------------------------------
const reserved=[[units[0].x,units[0].y,6.5],[88.4,25.4,5.5],...units.map(u=>[u.x,u.y,u.airborne?1.2:2.6]),...props.map(p=>[p.x,p.y,2.2])];
const veg=[];
{
  let state=seed>>>0;
  const random=()=>((state=Math.imul(state^state>>>15,2246822519)+0x9e3779b9>>>0)/4294967296);
  const taken=[];
  for(let cy=1;cy<H-1;cy++)for(let cx=1;cx<W-1;cx++){
    const i=cy*W+cx,k=label[i];
    if(k<0||k===4||k===3)continue;
    const x=OX+cx+random(),y=OY+cy+random(),steep=steepAt(cx,cy),m=result.terrain.materials[i];
    if(m==='path'||nearKit(x,y,1.5)||rim(x,y)>-2.5||stream(x,y).d<2.2||poolR(x,y)<7.5)continue;
    if(trail(x,y).d<2.6||rampLow(x,y).d<2.6||rampHigh(x,y).d<1.8||reserved.some(([px,py,r])=>Math.hypot(px-x,py-y)<r))continue;
    const r=random();
    // Forest on the west slope and the grave grove; open meadow elsewhere.
    const forest=x<12||y<22&&Z[cy*(W+1)+cx]<16||Math.hypot(x-42,y-35)<6.5||x>93&&y<30;
    const meadow=!forest&&k===0;
    let asset=null;
    if([[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>steepAt(cx+dx,cy+dy)>.6||label[(cy+dy)*W+cx+dx]!==k))continue;
    if(forest)asset=r<.16?'pine_a':r<.3?'pine_b':r<.36?'fern':r<.4?'shrub':null;
    else if(meadow)asset=r<.008?'pine_b':r<.012?'pine_a':r<.03?'mountain-grass':r<.04?'fern':r<.046?'rock_small':r<.05?'shrub':null;
    else asset=r<.025?'pine_b':r<.04?'schist':r<.06?'mountain-grass':null;
    if(!asset)continue;
    const tree=asset.startsWith('pine'),gap=tree?2.8:1.2;
    if(taken.some(([px,py,pg])=>Math.hypot(px-x,py-y)<Math.max(gap,pg)))continue;
    taken.push([x,y,gap]);
    veg.push({id:'hg-veg-'+veg.length,kind:'doodad',asset,x:round(x),y:round(y),rotation:round(random()*6.283),
      scale:round(tree?.85+random()*.55:.8+random()*.5),...(tree?{slopeAdapt:true}:{}),surfaceId:'ground'});
  }
}
result.entities=[...units,...props,...veg];
// Locations protect their ground from kits, so the map keeps none.
result.locations=[];
result.playBounds=[6,4,98,78];
result.environment={title:'허공터',climate:'pass',look:'afternoon',tileset:'yeonmok',
  cameraBounds:[2,0,102,84],valleyDepth:90,airReach:2.2};
result.campaign={stage:1,mode:'practice'};
result.authoring={worldcraft:{practice:'act1',seed,script:'worldcraft.mjs'}};
// Generated vegetation that the strict compiler rejects (root contact on a
// crease, a steep facet) is dropped; every authored actor and prop must pass.
const catalog=JSON.parse(await readFile(new URL('../../terrain/doodads.json',import.meta.url),'utf8'));
for(let pass=0;;pass++){
  try{buildCtePacket(loadCteMap(serializeCteMap(result)),catalog);break;}
  catch(error){
    const id=/(hg-veg-\d+)/.exec(error.message)?.[1];
    if(!id||pass>60)throw error;
    result.entities=result.entities.filter(row=>row.id!==id);
  }
}
await writeFile(out,serializeCteMap(result));
console.log('cells',W*H,'cliffs',cliffEdges.length,'splits',terrain.splitVertices.length,'bodies',built.bodies.length,
  'entities',result.entities.length,'veg',veg.length,'water',map.water.map(w=>w.id+':'+w.cells.length).join(' '));
