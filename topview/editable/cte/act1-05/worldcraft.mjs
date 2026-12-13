// 05 · 폭포 틈의 한 발. Rehearse on the pre-WORLDCRAFT stage. The saved HMAP
// stays authoritative. This script runs only on an explicit request.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fbm,ridged,smooth,clamp,mix,smin,smax,pointInPolygon} from '../../../editor/landform-presets.mjs';
import {addTerrainKits} from '../../../editor/terrain-kit.mjs';
import {buildCtePacket,cteTerrainTopology,serializeCteMap} from '../../../src/cte/map.mjs';

const seed=529071,BASELINE='3951d11f7a376a3025ecdef054908c61972151da3bc3e116122afc9efad71560';
// The old 100×99 field keeps its world coordinates. The grid grows north for
// the upper cataracts, and east and south for the outer precipice.
const OX=-26,OY=-60,W=152,H=159;

// ---- water stair -----------------------------------------------------------
// The stream axis from the summit tarn to the outer drop. Each lip starts a tier.
const axis=[[61,-60],[60,-46],[59,-29],[56,-9],[52.5,9.5],[53.5,22],[59.5,34.5],[70,48],[80,60],[96,67],[110,72.5],[126,77]];
const station=[0];
for(let i=1;i<axis.length;i++)station.push(station[i-1]+Math.hypot(axis[i][0]-axis[i-1][0],axis[i][1]-axis[i-1][1]));
function along(x,y){
  let best={d:Infinity};
  for(let i=1;i<axis.length;i++){
    const [ax,ay]=axis[i-1],[bx,by]=axis[i],dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
    const t=clamp(((x-ax)*dx+(y-ay)*dy)/l2,0,1),px=ax+dx*t,py=ay+dy*t,d=Math.hypot(x-px,y-py);
    if(d<best.d)best={d,s:station[i-1]+t*Math.sqrt(l2),side:Math.sign(dx*(y-py)-dy*(x-px))||1};
  }
  return best;
}
const lip=i=>station[i];
// level: pool surface. half: flat valley floor. wall: metres of rise per metre.
const tiers=[
  {id:'tarn',  to:lip(2), level:88, half:5,  wall:2.6},
  {id:'pot',   to:lip(3), level:54, half:6.5,wall:3.4},
  {id:'hang',  to:lip(4), level:26, half:10, wall:3.1},
  {id:'upper', to:lip(6), level:15, half:11, wall:2.4},
  {id:'basin', to:Infinity,level:0, half:13, wall:1.5}
];
const tierAt=s=>tiers.findIndex(t=>s<t.to);
// Each cataract lands in its own pot. The pot's sill feeds a falling channel.
const onAxis=(i,run)=>{
  const [ax,ay]=axis[i],[bx,by]=axis[i+1],l=Math.hypot(bx-ax,by-ay);
  return [ax+(bx-ax)*run/l,ay+(by-ay)*run/l];
};
const pools=[
  {id:'sky-tarn',at:onAxis(1,1.5),radius:4.6,level:88,depth:1.5},
  {id:'pot-pool',at:onAxis(2,4.3),radius:4.5,level:54,depth:1.8},
  {id:'hanging-pool',at:onAxis(3,6.3),radius:6.7,level:26,depth:2.2},
  {id:'veil-foot',at:[52.6,12.9],radius:4.2,level:15,depth:1.5}
];
for(const p of pools)p.s=along(...p.at).s;

// ---- mountain mass ---------------------------------------------------------
const ridges=[
  {slope:1.25,points:[[-26,-30,72],[10,-42,97],[40,-53,109],[49,-51,106]]},
  {slope:1.3,points:[[73,-53,117],[98,-35,99],[112,-8,71],[110,22,53],[105,44,33]]},
  {slope:1.45,points:[[21,-38,99],[25,-13,76],[29,3,55],[31,12,35]]},
  {slope:1.5,points:[[90,-31,97],[85,-9,74],[81,6,52],[78,17,33]]},
  {slope:.8,points:[[-26,-4,52],[-18,22,34],[-21,56,25],[-24,94,21]]},
  {slope:1.7,points:[[40,-34,84],[45,-22,72],[44,-12,58]]},
  {slope:1.7,points:[[72,-36,90],[70,-24,78],[69,-12,61]]}
];
function ridgeHeight(x,y){
  let top=-Infinity;
  for(const {slope,points} of ridges)for(let i=1;i<points.length;i++){
    const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i],dx=bx-ax,dy=by-ay;
    const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1),d=Math.hypot(x-ax-dx*t,y-ay-dy*t);
    const z=az+(bz-az)*t-slope*d;
    top=top===-Infinity?z:smax(top,z,5);
  }
  return top;
}
function mass(x,y){
  const shelf=mix(2.6,15.2,smooth((37.5-y)/7));
  const crag=(ridged(seed,x,y,19,4)-.5);
  const m=smax(shelf+fbm(seed+3,x,y,24)*1.2,ridgeHeight(x,y),6);
  const rough=m+crag*clamp((m-18)/22,0,1)*13+fbm(seed+9,x,y,5)*clamp((m-10)/30,.1,1)*1.3;
  // Granite benches: broad treads with abrupt risers on the high rock only.
  const tread=11+fbm(seed+21,x,y,40)*3,f=rough/tread,i=Math.floor(f),t=f-i;
  const bench=(i+smooth((t-.08)/.84))*tread;
  return mix(rough,bench,clamp((rough-24)/14,0,.5));
}
function tierSurface(x,y,k,{d,s}=along(x,y)){
  const t=tiers[k],u=d-t.half;
  // The gorge below the basin: a low sill, then a quick run to the outer drop.
  if(k===4&&s>station[8]){
    const run=s-station[8],narrow=mix(13,3.2,smooth(run/9));
    const bed=-.22-smooth((run-2)/3)*.75-Math.max(0,run-2)*.11;
    const floor=bed+smooth((d-1.3)/1.9)*1.3;
    return smin(mass(x,y),floor+Math.max(0,d-narrow)*1.9+fbm(seed+5,x,y,7)*.5,2.2);
  }
  // The basin's last reach: a trough through the old bank to the sill.
  if(k===4&&s>station[8]-10){
    const bed=-.5+smooth((d-1.2)/1.6)*1.2;
    return Math.min(smin(mass(x,y),t.level+.75+Math.max(0,u)*t.wall,2.6),bed+Math.max(0,d-2.8)*.6);
  }
  // Banks drain to the channel. Only the pot and its channel lie below the pool level.
  let floor=t.level+1.3+Math.max(0,d-2.6)*.11;
  if(k===0)floor+=smooth((station[1]-6.5-s)/4)*26;
  const pool=pools.find(p=>p.level===t.level);
  if(pool&&k<3){
    const out=pool.s+pool.radius-.6;
    if(s>out-1.2){
      const bed=t.level-.3-smooth((s-out)/2.5)*.55-Math.max(0,s-out)*.07;
      floor=mix(bed,floor,smooth((d-1.25)/1.7));
    }
  }
  for(const p of pools)if(p.level===t.level){
    const r=Math.hypot(x-p.at[0],y-p.at[1])/p.radius;
    if(r<1)floor=Math.min(floor,p.level+.05-(p.depth+.05)*(1-r*r*r));
  }
  if(k===3){
    // The third fall's plunge runs into the old pool without a dry bar.
    const r=Math.hypot((x-52.9)/3.4,(y-15.2)/4.6);
    if(r<1)floor=Math.min(floor,15.05-1.5*(1-r*r*r));
  }
  const rough=fbm(seed+5,x,y,7)*.35*smooth(u/3+1);
  // A hanging tier keeps its own rock rim where the outer mountain is lower.
  const outer=k<4?smax(mass(x,y),t.level+(k<3?3.6:2.2)-Math.max(0,u-5)*2.6,2):mass(x,y);
  return smin(outer,floor+Math.max(0,u)*t.wall+rough,2.6);
}

// ---- preserved battlefield and the outer drop --------------------------------
const circle=(cx,cy,r)=>(x,y)=>Math.hypot(x-cx,y-cy)-r;
const rect=(x0,y0,x1,y1)=>(x,y)=>Math.max(x0-x,x-x1,y0-y,y-y1);
const polygon=points=>(x,y)=>{
  let d=Infinity;
  for(let i=0;i<points.length;i++){
    const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length],dx=bx-ax,dy=by-ay;
    const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
    d=Math.min(d,Math.hypot(x-ax-dx*t,y-ay-dy*t));
  }
  return pointInPolygon(points,x,y)?-d:d;
};
const abyss=polygon([[38,99],[40.5,91],[47,88.2],[58,90],[70,87.2],[84,89],[96,85.5],[106,82.5],[112.5,77.5],[116,71],[115,60],[119,48],[117,36],[121,23],[126,19],[126,99]]);
const DROP=44;
export const keepShapes=[
  {sd:polygon([[6,41],[20,38.5],[44,42],[51,41],[51,28],[66,26],[70,36],[92,39],[92,80],[6,80]]),feather:5},
  {sd:circle(18,26.5,6.5),feather:6},{sd:circle(10.5,17,5.5),feather:6},
  {sd:rect(8,82,26,97),feather:4}
];

const [input,output]=process.argv.slice(2);
const raw=await readFile(input);
if(BASELINE.length===64&&createHash('sha256').update(raw).digest('hex')!==BASELINE)
  throw Error('기준판의 05장 HMAP만 사용하세요. 수동 조형은 현행 HMAP에서 계속하세요.');
const source=JSON.parse(raw),old=source.terrain,ow=source.grid.width,oh=source.grid.height;
if(source.grid.origin.some(Boolean)||ow!==100||oh!==99)throw Error('기준 격자가 다릅니다.');
const poolCells=new Set(source.water[0].cells.map(([x,y])=>y*ow+x));
const poolDistance=(x,y)=>{
  let d=Infinity;
  for(const i of poolCells)d=Math.min(d,Math.hypot(x-i%ow-.5,y-Math.floor(i/ow)-.5));
  return d-2.4;
};
keepShapes.push({sd:poolDistance,feather:5});
const oldAt=(x,y)=>x>=0&&y>=0&&x<=ow&&y<=oh?old.heights[y*(ow+1)+x]:undefined;
function keepWeight(x,y,k){
  if(oldAt(x,y)===undefined||k<3)return 0;
  const {d,s}=along(x,y);
  // New work inside the old frame: the third fall's plunge and the basin outlet.
  if(Math.hypot(x-52.6,y-11.6)<5.2||s>station[8]-2&&d<8||s>station[8]-10&&d<2.4)return 0;
  let w=0;
  for(const {sd,feather} of keepShapes)w=Math.max(w,1-smooth(sd(x,y)/feather));
  const fade=Math.min(smooth((Math.hypot(x-52.6,y-11.6)-5.2)/4),s>station[8]-2?smooth((d-8)/5):s>station[8]-10?smooth((d-2.4)/3):1);
  return w*fade;
}

// ---- cells, cliffs and fans --------------------------------------------------
const label=new Int8Array(W*H),voidMask=Array(W*H).fill(false);
for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){
  const x=OX+cx+.5,y=OY+cy+.5,i=cy*W+cx,edge=abyss(x,y);
  if(edge<-3.6){voidMask[i]=true;label[i]=-1;continue;}
  label[i]=edge<0?5:tierAt(along(x,y).s);
}
// No checkerboard corners: at most two wall faces may share a vertical segment.
for(let pass=0;pass<4;pass++)for(let cy=0;cy<H-1;cy++)for(let cx=0;cx<W-1;cx++){
  const a=cy*W+cx,b=a+1,c=a+W,d=c+1;
  if(label[a]===label[d]&&label[b]===label[c]&&label[a]!==label[b]){
    const low=Math.max(label[a],label[b]);
    if(low>=0&&!voidMask[a]&&!voidMask[b]&&!voidMask[c]&&!voidMask[d])label[a]=label[b]=label[c]=label[d]=low;
  }
}
function fanHeight(vx,vy,k){
  const x=OX+vx,y=OY+vy;
  if(k===5){
    const land=Math.min(tierSurface(x,y,4),mass(x,y));
    return land-DROP-Math.max(0,-abyss(x,y))*2.2+fbm(seed+7,x,y,6)*1.5;
  }
  const z=tierSurface(x,y,k),w=keepWeight(x,y,k);
  return w>0?mix(z,oldAt(x,y),w):z;
}
const oldCliffs=old.cliffEdges.map(({axis,x,y})=>({axis,x:x-OX,y:y-OY}));
const oldCliffKey=new Set(oldCliffs.map(e=>e.axis+e.x+','+e.y));
const oldSplitVertices=new Set(old.splitVertices.map(s=>(s.y-OY)*(W+1)+s.x-OX));
const cell=(cx,cy)=>cx>=0&&cy>=0&&cx<W&&cy<H&&!voidMask[cy*W+cx]?cy*W+cx:-1;
const edges=[];
const differs=(vx,vy,a,b)=>Math.abs(fanHeight(vx,vy,label[a])-fanHeight(vx,vy,label[b]))>.3;
for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){
  const here=cell(cx,cy);if(here<0)continue;
  const up=cell(cx,cy-1),left=cell(cx-1,cy);
  if(up>=0&&label[up]!==label[here]&&(differs(cx,cy,up,here)||differs(cx+1,cy,up,here)))edges.push({axis:'x',x:cx,y:cy});
  if(left>=0&&label[left]!==label[here]&&(differs(cx,cy,left,here)||differs(cx,cy+1,left,here)))edges.push({axis:'y',x:cx,y:cy});
}
const terrain={...old,cliffEdges:[...edges.filter(e=>!oldCliffKey.has(e.axis+e.x+','+e.y)),...oldCliffs],splitVertices:[],
  voidMask,materials:Array(W*H).fill('rock'),heights:Array((W+1)*(H+1)).fill(0)};
delete terrain.visualMaterials;
const map={...source,grid:{...source.grid,origin:[OX,OY],width:W,height:H},terrain};
const topology=cteTerrainTopology(map,{ignoreOverrides:true});
const round=z=>Math.round(z*1e4)/1e4;
for(let vy=0;vy<=H;vy++)for(let vx=0;vx<=W;vx++){
  const v=vy*(W+1)+vx,fans=topology.fans(vx,vy).filter(f=>f.length);
  if(!fans.length)continue;
  if(oldSplitVertices.has(v)){terrain.heights[v]=oldAt(OX+vx,OY+vy);continue;}
  const zs=fans.map(fan=>round(fanHeight(vx,vy,label[fan[0]])));
  terrain.heights[v]=zs[0];
  for(let j=1;j<fans.length;j++)if(Math.abs(zs[j]-zs[0])>1e-6){
    const c=Math.min(...fans[j]);
    terrain.splitVertices.push({x:vx,y:vy,cellX:c%W,cellY:Math.floor(c/W),z:zs[j]});
  }
}
terrain.splitVertices.push(...old.splitVertices.map(s=>({...s,x:s.x-OX,y:s.y-OY,cellX:s.cellX-OX,cellY:s.cellY-OY})));

// ---- paint ---------------------------------------------------------------------
const visual={};
for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){
  const i=cy*W+cx,x=OX+cx+.5,y=OY+cy+.5,v=cy*(W+1)+cx,z=terrain.heights;
  const inside=cx+OX>=0&&cy+OY>=0&&cx+OX<ow&&cy+OY<oh,oi=(cy+OY)*ow+cx+OX;
  const steep=Math.max(Math.abs(z[v+1]-z[v]),Math.abs(z[v+W+1]-z[v]),Math.abs(z[v+W+2]-z[v]));
  const {d,s}=along(x,y),k=label[i];
  if(inside&&keepWeight(x,y,k<0?4:Math.min(k,4))>.5){
    terrain.materials[i]=old.materials[oi];
    if(old.visualMaterials?.[oi]==='rock-wet')visual[i]='rock-wet';
    continue;
  }
  const high=z[v]>19||k===5||steep>.75;
  terrain.materials[i]=high?'rock':k===4&&s>station[8]&&d<4?'rock':fbm(seed+11,x,y,9)>.18&&z[v]<8?'dirt':z[v]<19&&steep<.42?'grass':'rock';
  if(terrain.materials[i]==='rock'&&k>=0&&k<5&&d<tiers[k].half+2&&(k<3||s>station[8]||Math.hypot(x-52.6,y-11.6)<7))visual[i]='rock-wet';
}
terrain.visualMaterials=visual;

// ---- water ---------------------------------------------------------------------
const below=(cx,cy,level)=>{const v=cy*(W+1)+cx,z=terrain.heights;return Math.min(z[v],z[v+1],z[v+W+1],z[v+W+2])<level-.02;};
const shift=({halves,...row})=>({...row,cells:row.cells.map(([x,y])=>[x-OX,y-OY]).filter(([x,y])=>below(x,y,row.level))});
const basinCells=p=>{
  const cells=[];
  for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++){
    const v=cy*(W+1)+cx,z=terrain.heights;
    if(Math.hypot(OX+cx+.5-p.at[0],OY+cy+.5-p.at[1])<p.radius+.8&&label[cy*W+cx]===tiers.findIndex(t=>t.level===p.level)&&
      Math.min(z[v],z[v+1],z[v+W+1],z[v+W+2])<p.level-.02)cells.push([cx,cy]);
  }
  return cells;
};
const plunge=[];
for(let cy=0;cy<H;cy++)for(let cx=0;cx<W;cx++)
  if(Math.hypot((OX+cx+.5-52.9)/3.9,(OY+cy+.5-14.6)/5.4)<1&&label[cy*W+cx]===3&&below(cx,cy,15))plunge.push([cx,cy]);
map.water=[...pools.slice(0,3).map(p=>({id:p.id,level:p.level,flow:[0,0],seed:{x:p.at[0],y:p.at[1]},cells:basinCells(p)})),
  ...source.water.map(shift)];
const upper=map.water.find(row=>row.id==='upper-pool'),seen=new Set(upper.cells.map(c=>c.join()));
upper.cells.push(...plunge.filter(c=>!seen.has(c.join())));
map.playBounds=[5,-52,112,82];
map.environment={...source.environment,cameraBounds:[2,-56,116,86],valleyDepth:70,airReach:1.7};
map.entities=source.entities.map(e=>e.attachment?.edge?{...e,attachment:{...e.attachment,edge:{...e.attachment.edge,x:e.attachment.edge.x-OX,y:e.attachment.edge.y-OY}}}:e).filter(e=>{
  if(e.kind==='unit'||!e.id.startsWith('draft-veg'))return true;
  const k=tierAt(along(e.x,e.y).s);
  return keepWeight(Math.round(e.x),Math.round(e.y),k)>.98&&abyss(e.x,e.y)>3;
});
delete map.authoring;
// Bare rock bed for the through-cave beside the falls.
for(let y=32;y<47;y++)for(let x=76;x<94;x++){const i=(y-OY)*W+x-OX;if(terrain.materials[i]!=='path'){terrain.materials[i]='rock';delete visual[i];if(terrain.visualMaterials)delete terrain.visualMaterials[i];}else console.log('path',x,y);}
map.authoring={worldcraft:{stage:5,seed,script:'worldcraft.mjs'}};

// ---- granite: jambs of the cataracts, the far sea of peaks -----------------------
const stone=(id,use,at,width,depth,height,yawDeg,step,lean=0,mode='embed')=>
  ({id,use,mode,at,width,depth,height,yawDeg,step,lean,variation:.94});
const far=(id,at,w,d,h,yaw,step,lean)=>stone(id,'spire',at,w,d,h,yaw,step,lean,'scenic');
const kits=[
  // The great fall drops between two unequal jambs. The east one leans in.
  stone('west-jamb','wall',[39.5,-14,24],21,10,47,74,1.9,.12),
  stone('east-jamb','spire',[70,-12.5,24],12.5,11,58,-12,1.75,-.2),
  stone('east-tooth','spire',[76,-2,26],8,7,31,20,1.45,-.1),
  stone('west-knee','shelf',[40.5,-3,33],15,8,6.5,62,1.3),
  // The ribbon fall leaves a notch between the crown stones.
  stone('crown-west','spire',[46,-33,52],11,9.5,52,18,1.75,.17),
  stone('crown-east','spire',[72.5,-32,52],12,10.5,63,-24,1.9,-.14),
  stone('tarn-horn','spire',[72,-48,84],10,9,38,31,1.6,.2),
  stone('tarn-wall','wall',[41,-47,84],20,9,30,-22,1.9,-.08),
  // Shoulders of the lower amphitheatre, west of the veil and east of the basin.
  stone('veil-shoulder','spire',[40,8,22],10,8.5,36,-33,1.6,.24),
  stone('veil-brow','shelf',[68.5,3,31],14,8,6,-160,1.3),
  stone('roost-back','wall',[21,4,17],25,10,39,-14,2.1,.1),
  stone('roost-fang','spire',[33,19,13],8,7,27,42,1.45,-.22),
  stone('east-screen','wall',[86.5,24.5,10],27,11,40,66,2.2,-.12),
  stone('east-needle','spire',[97,36,6],8.5,8,34,-18,1.5,.18),
  stone('gorge-gate','spire',[105.5,56.5,0],8,7.5,29,12,1.45,-.25),
  stone('gorge-lintel','shelf',[104.5,77.5,4],13,7.5,6,118,1.3),
  {id:'veil-passage',use:'passage',at:[85.5,38.5],width:8.6,height:6.4,yawDeg:24,variation:.7,mode:'volume'},
  far('abyss-a',[143,58,-78],17,15,61,22,3.4,.2),
  far('abyss-b',[148,84,-84],22,19,66,-31,4,-.12),
  far('abyss-c',[137,110,-80],15,14,52,12,3.2,.3),
  far('abyss-d',[104,119,-86],21,18,60,40,4,.1),
  far('abyss-e',[74,115,-82],14,13,54,-20,3.2,-.22),
  far('abyss-f',[52,117,-88],24,20,63,8,4,.16),
  far('summit-a',[22,-83,60],26,22,74,25,4,.22),
  far('summit-b',[66,-84,70],30,24,82,-18,4,-.1),
  far('summit-c',[108,-81,52],24,21,70,37,4,-.2),
  far('west-far',[-46,-20,30],22,20,64,-12,4,.15)
];
for(const kit of kits){
  if(['west-jamb','east-jamb','crown-west','crown-east','veil-shoulder'].includes(kit.id))kit.material='rock-wet';
  if(['west-knee','veil-brow','gorge-lintel'].includes(kit.id))kit.profile='layered-weathered';
}
const built=addTerrainKits(map,{kits,seed,allowThrough:true});
const nearKit=(x,y,pad)=>built.bodies.some(({mode,bounds:[l,t,r,b]})=>mode==='embed'&&x>l-pad&&x<r+pad&&y>t-pad&&y<b+pad);
built.map.entities=map.entities=map.entities.filter(e=>e.kind==='unit'||!e.id.startsWith('draft-veg')||!nearKit(e.x,e.y,2));

// ---- pines on the benches, ferns by the water -------------------------------------
{
  let n=0,state=seed>>>0;
  const random=()=>((state=Math.imul(state^state>>>15,2246822519)+0x9e3779b9>>>0)/4294967296);
  const taken=[];
  for(let cy=1;cy<H-1;cy++)for(let cx=1;cx<W-1;cx++){
    const i=cy*W+cx,k=label[i];
    if(k<0||k===5)continue;
    const x=OX+cx+random(),y=OY+cy+random(),v=cy*(W+1)+cx,z=terrain.heights;
    if(keepWeight(Math.round(x),Math.round(y),Math.min(k,4))>.02||nearKit(x,y,2)||abyss(x,y)<4)continue;
    const steep=Math.max(Math.abs(z[v+1]-z[v]),Math.abs(z[v+W+1]-z[v]),Math.abs(z[v+W+2]-z[v]));
    const {d}=along(x,y),wet=d<tiers[Math.min(k,4)].half+1.5,r=random(),grass=terrain.materials[i]!=='rock';
    let asset;
    if(wet){if(d>3.4&&steep<.5)asset=r<.05?'fern':r<.075?'washstones':r<.088?'pine_b':null;}
    else if(steep<.62)asset=grass?(r<.05?'pine_a':r<.1?'pine_b':r<.16?'fern':r<.24?'mountain-grass':r<.275?'shrub':r<.29?'rock_small':null)
      :(r<.05?'pine_b':r<.075?'pine_a':r<.09?'rock_small':r<.1?'schist':r<.13?'mountain-grass':null);
    else if(steep<1.7&&r<.03)asset=r<.02?'pine_b':'pine_a';
    if(!asset)continue;
    const tree=asset.startsWith('pine'),gap=tree?2.6:1.1;
    if(taken.some(([px,py,pg])=>Math.hypot(px-x,py-y)<Math.max(gap,pg)))continue;
    taken.push([x,y,gap]);
    map.entities.push({id:'wc-veg-'+n++,kind:'doodad',asset,x:round(x),y:round(y),rotation:round(random()*6.283),
      scale:round(tree?.85+random()*.6:.8+random()*.5),...(tree?{slopeAdapt:true}:{}),surfaceId:'ground'});
  }
}
await writeFile(output,serializeCteMap(built.map));
console.log('bodies',built.bodies.length);
console.log('cells',W*H,'cliffs',terrain.cliffEdges.length,'splits',terrain.splitVertices.length,'entities',map.entities.length);
