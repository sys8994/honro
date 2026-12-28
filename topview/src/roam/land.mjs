// All distances in metres. Each quad is cut SW–NE, both on foot and on screen.
import {settle} from './hamlets.mjs';
import {sites} from './atlas.mjs';

import {trails,paths,inLane,uplands} from './districts.mjs';
export const waterLevel=0, radius=392,limit=364;
// Clear floor in front of each wayside rite, measured from the road.
export const rites=[
  {x:-152,z:22,name:'솔숲의 당집'},
  {x:-24,z:11,name:'여울의 돌무덤'},
  {x:61,z:-17,name:'잊힌 종각'},
];
const size=radius*2+1, n=size*size;
const ground=new Float32Array(n),side=new Float32Array(n),tracks=new Float32Array(n).fill(50);
const clip=t=>Math.max(0,Math.min(1,t));
export const smooth=(a,b,t)=>{const k=clip((t-a)/(b-a));return k*k*(3-2*k);};
const mix=(a,b,t)=>a+(b-a)*t;
const index=(x,z)=>(z+radius)*size+x+radius;
export function inside(x,z){
  return Math.max(Math.abs(x),Math.abs(z))<limit+1;
}
function read(field,x,z){
  x=Math.max(-radius,Math.min(radius-.0001,x));z=Math.max(-radius,Math.min(radius-.0001,z));
  const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b,i=index(a,b);
  if(u+v<=1)return field[i]*(1-u-v)+field[i+1]*u+field[i+size]*v;
  return field[i+size+1]*(u+v-1)+field[i+1]*(1-v)+field[i+size]*(1-u);
}
export const height=(x,z)=>read(ground,x,z);
export const road=(x,z)=>read(tracks,x,z);
export const roadside=(x,z)=>read(side,x,z);

// Roads are earthworks, never constraints on movement. The second and third
// paths are the old logging trail and a spur that follows the river upstream.
const grades=[13,1.2,1.35,6,1.65,20,13,17,27,35];
const hub=i=>[sites[i].x,sites[i].z,grades[i]];
const roads=[
  ...paths,
  [hub(0),[-128,109,10],[-115,78,4],hub(1),[-59,63,.3],[-43,72,1.1],[-17,90,2.2],hub(2),
   [56,86,1.5],[90,65,4],hub(3),[133,19,3.8],[129,-24,1.8],hub(4),[110,-78,6],[83,-98,13],
   hub(5),[10,-109,15],[-18,-103,12],hub(6),[-91,-68,13],hub(7),[-136,-81,20],[-124,-118,24],hub(8),hub(9)],
  [hub(0),[-161,100,12],[-156,51,8],[-142,17,13],[-151,-20,17],hub(7)],
  [hub(1),[-61,27,2],[-29,8,1.1],[15,-3,3.9],[61,-12,4],[95,-34,2],hub(4)],
  [hub(6),[-37,-68,10],[-22,-37,6],[-29,8,1.1],[-9,50,2],[20,81,1.3],hub(2)],
  [hub(5),[47,-148,21.4],[22,-168,26],[-11,-164,30],hub(9)],
];
const bed=new Float32Array(n),weight=new Float32Array(n);
for(const line of roads)for(let k=1;k<line.length;k++){
  const [x0,z0,h0]=line[k-1],[x1,z1,h1]=line[k],dx=x1-x0,dz=z1-z0,len=dx*dx+dz*dz;
  for(let z=Math.min(z0,z1)-44;z<=Math.max(z0,z1)+44;z++)for(let x=Math.min(x0,x1)-44;x<=Math.max(x0,x1)+44;x++){
    if(Math.abs(x)>radius||Math.abs(z)>radius)continue;
    const u=clip(((x-x0)*dx+(z-z0)*dz)/len),d=Math.sqrt((x-x0-u*dx)**2+(z-z0-u*dz)**2),i=index(x,z);
    if(d<tracks[i]){tracks[i]=d;side[i]=d*Math.sign((x-x0)*dz-(z-z0)*dx);}
    const f=1/(1+d*d)**2;
    bed[i]+=mix(h0,h1,u)*f;weight[i]+=f;
  }
}
export function random(x,z,seed){
  let v=(Math.imul(x,73856093)^Math.imul(z,19349663)^Math.imul(seed,83492791));
  v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);
  return ((v^(v>>>16))>>>0)/4294967296;
}
export function noise(x,z,seed=30){
  const a=Math.floor(x),b=Math.floor(z),u=smooth(0,1,x-a),v=smooth(0,1,z-b);
  return mix(mix(random(a,b,seed),random(a+1,b,seed),u),mix(random(a,b+1,seed),random(a+1,b+1,seed),u),v);
}
const hills=[
  [-164,122,46,41,14],[-103,-154,94,70,27],[9,-145,115,70,17],[-146,-43,57,56,17],
  [108,57,40,32,6],[136,69,22,21,14],[-91,-27,31,38,34],[24,-64,28,27,26],
  [76,23,20,29,29],[-28,110,27,21,14],[-118,28,22,22,22],[99,-136,40,23,31],
  [-69,-106,27,40,10],[-33,-200,74,39,29],[142,-104,39,26,29],[170,-57,19,35,31],
];
function sculpt(x,z){
  const i=index(x,z),d=tracks[i],meadow=noise(x*.043,z*.043),fracture=noise(x*.122,z*.122),
    grain=noise(x*.38,z*.38),warp=meadow*3.2+fracture*1.6-2.4;
  const xx=x+warp,zz=z+noise(x*.041,z*.041,1)*5-2.5;
  let y=2.3+5*noise(x*.029,z*.029,2);
  for(const [a,b,w,r,h] of hills){
    const f=((xx-a)/w)**2+((zz-b)/r)**2;
    if(f<3)y+=Math.max(0,Math.exp(-1.5*f)-.0111)*h;
  }
  y+=warp*(1+Math.min(2,y*.06))+grain*.6;
  y=uplands(x,z,y,noise,warp,smooth,mix);
  y=mix(bed[i]/(weight[i]||1)+.25*warp,y,smooth(3.2,32,d));
  for(let k=0;k<sites.length;k++){
    const dx=x-sites[k].x,dz=z-sites[k].z,dist2=dx*dx+dz*dz;
    if(dist2<900)y=mix(y,grades[k]+.09*warp+.035*dx,smooth(30,10,Math.sqrt(dist2)));
  }
  // Water follows the valley floor to the ferry and the salt flats.
  const channel=Math.abs(x+50-27*Math.sin(.033*z)-.6*warp);
  y=mix(y,-1.2+grain*.5,smooth(17,4,channel)*smooth(-60,56,z)*smooth(215,175,z));
  const lake=Math.hypot((xx-24)/81,(zz-149)/40);
  y=mix(y,-2.2+grain*.3,smooth(1.24,.76,lake));
  const river=Math.abs(x-128-14*Math.sin(z*.025)-.45*warp);
  y=mix(y,-.8,smooth(11,3,river)*smooth(-53,-30,z)*smooth(29,5,z));
  // The two fords have shallow, visible gravel bottoms.
  y=mix(y,Math.max(-.18,y),smooth(6,1,d));
  // Split the old bridge north of the terrace. The switchbacks beside it
  // descend into a gorge that comes back out under the western pier.
  const cleft=Math.abs(z+137+.17*(x-47)+.35*warp);
  y=mix(y,1+warp*.33,smooth(9,4,cleft)*smooth(39,18,Math.abs(x-47)));
  if(Math.abs(x-138)<31){
    const wall=smooth(31,7,Math.abs(x-138));
    const lip=smooth(-78,-83,z+warp*.2);
    y=mix(y,-.31+lip*(29.2+warp*.4),wall*smooth(-67,-75,z)*smooth(-117,-93,z));
  }
  // Tidal creeks leave the raised causeways intact. The mouths spread
  // into two basins under the fishing piers, with shallow wading margins.
  if(z>183&&Math.abs(x)<237){
    const creek=Math.abs(z-282-19*Math.sin(xx*.035)-warp);
    const inlet=Math.abs(x+34+38*Math.sin(zz*.043));
    const marsh=Math.max(smooth(26,9,creek),smooth(35,9,inlet)*smooth(238,301,z),
      smooth(214,191,z)*smooth(82,39,Math.abs(xx-18)),smooth(320,347,zz));
    const bank=smooth(237,155,Math.abs(x))*smooth(183,202,z)*smooth(4,13,d);
    y=mix(y,-1.5+.2*warp+.72*fracture,marsh*bank);
  }
  const rim=Math.max(Math.abs(x),Math.abs(z))-335;
  if(rim>0){
    // Breaks in the outer ranges leave a low skyline across the water
    // and let the road descend beyond the eastern pass.
    const cut=Math.max(smooth(104,20,Math.abs(x-21))*smooth(153,174,z),
      smooth(72,19,Math.abs(x+49))*smooth(-181,-204,z));
    const fold=noise(x*.012,z*.02,99);
    y+=smooth(0,54,rim)*(11+62*fold+warp*1.6)*(1-.88*cut);
  }
  return y+grain*.09;
}
for(let z=-radius;z<=radius;z++)for(let x=-radius;x<=radius;x++)ground[index(x,z)]=sculpt(x,z);

// Below the broken span, the old hauling trail rounds both abutments.
// Keep the bed separate from the upper road where they cross in plan.
export const gorgePaths=[
  [[55,-138,1],[72,-141,3.6],[84,-143,6.7],[98,-148,10],[99,-155,12],[83,-158,16],[62,-155,19],[47,-148,21.4]],
  [[39,-136,1],[25,-134,2.3],[9,-130,6],[0,-122,9.5],[10,-109,15]]
];
for(const path of gorgePaths){
  const cut=new Map();
  for(let i=1;i<path.length;i++){
    const [x,z,h]=path[i-1],[a,b,k]=path[i],dx=a-x,dz=b-z;
    for(let j=Math.min(x,a)-11;j<=Math.max(x,a)+11;j++)for(let l=Math.min(z,b)-11;l<=Math.max(z,b)+11;l++){
      const t=clip(((j-x)*dx+(l-z)*dz)/(dx*dx+dz*dz)),d=Math.hypot(j-x-t*dx,l-z-t*dz);
      const id=index(j,l);
      if(d>11||cut.get(id)?.d<=d)continue;
      cut.set(id,{d,h:mix(h,k,t),sign:Math.sign((j-x)*dz-(l-z)*dx)});
    }
  }
  for(const [id,{d,h,sign}] of cut){
    ground[id]=mix(ground[id],h,smooth(11,2.25,d));
    if(d<tracks[id]){tracks[id]=d;side[id]=sign*d;}
  }
}

// Sink the foundations into level terraces. Feather only the surrounding
// shoulder. A roof never changes the walkable height by itself.
function terrace(x,z,r,target=height(x,z)){
  const span=Math.ceil(r*1.8);
  for(let a=x-span;a<=x+span;a++)for(let b=z-span;b<=z+span;b++){
    const i=index(a,b);
    ground[i]=mix(ground[i],target,smooth(r*1.8,r,Math.hypot(a-x,b-z)));
  }
}
// The archery lane doubles as a useful repeatable ballistics reference.
for(const t of trails){
  terrace(t.x,t.z,9,t.grade);
  if(t.end)terrace(...t.end,6);
}
for(let x=-61;x<51;x++)for(let z=245;z<=275;z++){
  const i=index(x,z);
  ground[i]=mix(ground[i],2.5,smooth(15,7,Math.abs(z-260))*smooth(53,45,Math.abs(x+6)));
}
terrace(19,106,1.6,.72);
terrace(-161,130,9,13);
terrace(129,30,6);
terrace(-125,-171,4);
terrace(138,-77,.77,.15);
terrace(-154,22,3.5);
terrace(-22,13,3.35);
terrace(61,-19,3.65);
const piers=[{x:-54,z:339,y:1.04,l:14,w:2.4,thickness:.28},
  {x:119,z:240,y:1.42,l:15,w:2.16,thickness:.28}];
for(const {x,z,y,l} of piers){
  const foot=z-l/2;
  for(let i=-17;i<=17;i++)for(let j=-6;j<=l+9;j++){
    const k=index(x+i,Math.floor(foot)+j);
    const edge=smooth(17,7,Math.abs(i))*smooth(-6,-2,j)*smooth(l+9,l,j);
    ground[k]=mix(ground[k],mix(y-.08,-2.1,smooth(1,8,j)),edge);
  }
}
export const obstacles=[];
export const objects=[];
// Map the visible family to the GENESIS placement vocabulary. The same
// placement ID is stored on the render instance, collision and save receipt.
function sceneryAsset(kind){
  if(/^(pine_v|maple_v)/.test(kind))return 'pine_a';
  if(kind.startsWith('boulder'))return 'rock_small';
  if(kind.startsWith('persimmon'))return 'persimmon_tree';
  if(/^(shed|hut|scarecrow)/.test(kind))return kind.split('_')[0];
  if(kind.startsWith('stook'))return 'rice_stook';
  if(kind.startsWith('wood_rick'))return 'firewood-stack';
  if(kind.startsWith('pass_cairn')||kind==='spirit_cairn')return 'seonang-cairn';
  return ({cut_log:'cut-log',rick:'rice_rick',jar_stand:'cave-jar'})[kind]??kind;
}
function put(kind,x,z,size=1,yaw=0,r=0,h=1,dy=0){
  if(/^(shed|hut|lookout|shrine|ruin_gate)/.test(kind))terrace(x,z,r*size+.4);
  const y=height(x,z)+dy;
  const id='valley-'+kind+'-'+x.toFixed(3)+'-'+z.toFixed(3);
  objects.push({kind,x,y,z,size,yaw,id});
  if(r)obstacles.push({x,z,r:r*size,h:h*size+dy,id,size,yaw,asset:sceneryAsset(kind)});
}
for(const row of [
  ['tavern',-161,130,1,1.2,3,4],['shed_v1',-155,149,1.2,2.5,2.6,3],
  ['shrine',-98,45,1.25,.6,1.3,2],['hut_v4',13,87,1.3,.89,2.8,4],
  ['lookout',41,93,1.2,-.65,1.9,5],['refuge_gate',129,30,1.45,0,0,6],
  ['lookout',111,31,1.5,.11,1.6,5],['lookout',141,31,1.5,-.1,1.6,5],
  ['hut_v2',-68,-98,1.3,.45,2.8,4],['hut_v3',-51,-109,1.35,-.14,2.8,4],
  ['hut_v1',-37,-91,1.25,-1.6,2.8,4],['hut_v4',-60,-74,1.18,2.8,2.8,4],
  ['shed_v2',-151,-59,1.7,.99,2.4,3],['shed_v1',-146,-70,1.62,.36,2.4,3],
  ['ginkgo',-125,-171,1,0,2.6,21],['shrine',-140,-160,1.7,1.23,1.3,2],
  ['ruin_gate',-45,-188,1.5,-1.5,0,5],
])put(...row);
// Posts leave the centre of each gate open.
for(const side of [-1,1]){
  obstacles.push({x:129+side*3.6,z:30,r:.45,h:4.1},{x:-45+side*.2,z:-188+side*2.8,r:.36,h:3.3});
  for(let i=0;i<3;i++){
    const x=129+side*(6+i*3.65),z=30;
    if(Math.abs(x-141)<2)continue;
    put('palisade_v'+(1+i%2),x,z,1.12,0,0,2);
    for(let k=-1;k<=1;k++)obstacles.push({x:x+k*1.2,z,r:.62,h:2});
  }
}
for(const row of [
  ['jangseung_v1',-133,111,1.44,.38,.25,2],['jangseung_v3',-128,113,1.5,.22,.24,2],
  ['stone_lantern',-112,80,1.2,0,.22,1.3],['stone_lantern',-55,69,1,0,.22,1.3],
  ['pass_cairn_v1',-102,49,1.4,.2,.51,1],['manjang_v2',-87,38,1.2,.5,.1,4.7],
  ['manjang_v1',-89,37,1,1.3,.1,4.7],['manjang_v3',-91,36,1.1,1.9,.1,4.7],
  ['shrine',-28,-22,1.2,.8,1.15,3],['dangjip',22,-20,1.1,1.1,1.28,2.4],
  ['seonang_dol',91,-57,1.4,.81,1.4,2.6],['spirit_cairn',86,-51,1.6,.33,.32,.7],
  ['well',-69,-91,1,.3,.72,1],['jar_stand',-64,-100,1,.4,.9,1],
  ['persimmon_v1',-34,-85,1.5,.8,.19,3],['persimmon_v2',-73,-94,1.4,.1,.19,3],
  ['rick',-45,-75,1,.4,1.22,2],['scarecrow_v2',-42,-71,1.21,.24,.12,1.64],
  ['stook_v2',-46,-72,.87,.09,.5,.92],['stook_v1',-46,-71,.92,.19,.5,.9],
  ['grain_cart',-123,-42,1.2,2.1,.91,1],['manjang_v3',-125,-62,1,1.8,.12,5],
  ['jangseung_v3',-118,-71,1.5,-2.6,.18,2],['jangseung_v4',-119,-72,1.6,2.1,.18,2],
  ['pass_cairn_v1',-132,-144,1.4,1.3,.62,1],['pass_cairn_v2',-107,-152,2,.1,.57,.8],
  ['stone_lantern',-116,-173,1.2,.24,.26,1.4],['stone_lantern',-137,-158,1.2,-.38,.26,1.4],
  ['jar_stand',16,83,1,.32,.78,1],['boat_v2',6,97,1.2,1.51,.84,.8],
  ['wood_rick_v2',111,43,1.54,1.31,.68,.75],['hut_v2',107,48,1.25,.84,2.6,3.41],
  ['shed_v2',149,42,1.37,-1.25,2.38,3],['hut_v1',151,48,1.42,-1.41,2.55,3.4],
  ['persimmon_v2',-53,-103,1.3,.8,.21,3.8],['wash_line',-44,-104,1,-.32,0,2],
  ['meal_deck',-46,-106,1.2,.38,.87,.69],['shed_v3',-57,-111,1.3,.64,2.46,3],
  ['jige_load',-69,-102,1.23,.2,.4,1.3],['jar_stand',-40,-86,1.3,1.2,.74,1.0],
  ['rick',-34,-79,1.18,.26,1.22,2.6],['scarecrow_v1',-39,-71,1.11,-.51,.14,1.7],
  ['cart_wreck',100,48,1.25,.46,1.3,1.5],['fire_ring',-76,-181,1,.14],
  ['jangseung_v1',-158.4,-46.3,1,2.76,.21,2],['spirit_cairn',-46.3,-174.3,1.45,1.3,.5,1.2],
])put(...row);
// Offerings face the logging road, the four-way crossing and the headwaters.
// Each has a clear approach from the trail and a different silhouette at dusk.
for(const row of [
  ['dangjip',-155.6,22,1.32,1.57,1.3,2.5],
  ['offering_altar',-153.33,22,1.13,1.57,.51,.45],
  ['stone_lantern',-152.66,23.79,1.09,1.41,.29,1.44],
  ['stone_lantern',-152.8,20.35,.9,1.7,.29,1.44],
  ['jangseung_v4',-150.8,19.42,1.3,1.73,.21,2],
  ['maple_v1',-157.6,19.9,1.37,.8,.23,5,-.13],
  ['pine_v4',-155.5,25.38,1.46,.69,.23,5,-.13],

  ['spirit_cairn',-22.56,12.4,2.59,-2.22,.41,.81],
  ['seonang_cairn',-21.17,10.82,1.5,-2.05,.42,.81],
  ['pass_cairn_v1',-24.23,13.56,1.19,-2.42,.62,1.07],
  ['pass_cairn_v2',-25.21,14.29,.78,-2.11,.66,.91],
  ['candle',-23.27,11.35,1.12,-2.32],['candle',-23.61,11.64,.67,-2.42],
  ['manjang_v1',-22.19,14.6,1.15,-2.26,.08,4.1],
  ['manjang_v3',-20.47,12.39,.88,-2.64,.08,4.1],
  ['pine_v5',-19.11,15.62,1.72,-2.67,.23,5,-.13],

  ['ruin_gate',61,-20,1.68,0],['bell_rack',61,-19,2.15,0,0],
  ['deadfall',57.1,-16.5,1.2,.4,.42,.76],
  ['cut_log',57.9,-16.77,.85,.56,.24,.44],['cut_log',58.4,-16.9,.75,.52,.21,.44],
  ['stone_lantern',63.28,-17.42,1.18,-.31,.29,1.44],
  ['pine_v3',58.75,-21.36,1.8,.36,.23,5,-.13],
  ['pine_v1',65.7,-19.83,1.64,-.31,.23,5,-.13],
])put(...row);
for(const k of [-1,1])obstacles.push(
  {x:61+k*3.1,z:-20,r:.36,h:3.95},
  {x:61+k*1.24,z:-19,r:.17,h:2.19},
);
obstacles.push({x:61,z:-19,r:.77,h:2.13});

// Only a few saplings root in the rock faces above the pass.
settle(put,obstacles);
const fixed=objects.slice();
for(let i=56-radius/4;i<56+radius/4;i++)for(let j=56-radius/4;j<56+radius/4;j++){
  const p=k=>random(i,j,k),x=(i+p(91)-56)*4,z=(j+p(92)-56)*4,y=height(x,z);
  if(Math.abs(x)>radius-2||Math.abs(z)>radius-2||inLane(x,z)||road(x,z)<3.35||y<.2)continue;
  if((x+125)**2+(z+171)**2<13**2||(z>104&&z<122&&Math.abs(x-19)<4)||(Math.abs(x-138)<8&&z<-73&&z>-87))continue;
  if(sites.some(s=>(x-s.x)**2+(z-s.z)**2<13**2))continue;
  if(trails.some(t=>(t.x-x)**2+(t.z-z)**2<10**2))continue;
  if(fixed.some(o=>(x-o.x)**2+(z-o.z)**2<(o.kind==='tavern'?10:4)**2))continue;
  const rough=Math.hypot(height(x+1,z)-y,height(x,z+1)-y),size=.72+p(63)*.66;
  if(rough<.68&&p(64)<(x< -204?.54:z>189?.35:1)*smooth(.23,.78,noise(x*.039,z*.039,5))*.62){
    const kind=p(60)<.12?'maple_v'+(1+Math.floor(p(48)*2)):'pine_v'+(1+Math.floor(p(79)*5));
    put(kind,x,z,size*1.38,p(44)*6.28,.23,5,-.13);
  }else if(rough<1.04&&p(78)<.036+.073*smooth(.15,1.3,rough)){
    put('boulder_v'+(1+Math.floor(p(46)*7)),x,z,size*(rough>.6?1.9:1.25),p(50)*6.28,.85,1.3,-.21);
  }
}
// The traveller can come around the annex at the inn, but cannot cross
// the walls. The open yard in front of the paper lamps stays clear.
for(const [dx,dz,r,h] of [[4.3,2,1.75,2.7],[4.9,2.7,1.35,2.6],[-2.5,0,1,3.3],[-.4,5.9,.7,.76]]){
  const a=1.2;
  obstacles.push({x:-161+Math.cos(a)*dx+Math.sin(a)*dz,z:130-Math.sin(a)*dx+Math.cos(a)*dz,r,h});
}
for(const k of [-2.52,2.52]){
  obstacles.push({x:-44+k*Math.cos(-.32),z:-104-k*Math.sin(-.32),r:.09,h:1.87});
}
export async function landscape(scene){return (await import('./land-art.mjs')).landscape(scene);}
export async function loadVillage(){return (await import('./land-art.mjs')).loadVillage();}

// Sagging timber leaves a gap a running traveller can jump. The gorge floor
// stays accessible, with its own clearance for arrows and travellers below.
export const decks=[
  {x:47,z:-130.8,w:2.52,l:7.6,y:20.09,thickness:.52},
  {x:47,z:-142.8,w:2.52,l:9.6,y:21.16,thickness:.52},
  {x:19,z:110.28,w:1.85,l:7.36,y:.65,thickness:.21},
  ...piers,
];
export function deck(x,z){
  if(z>-126&&z<106)return null;
  for(const d of decks)if(Math.abs(d.x-x)<=d.w*.5&&Math.abs(d.z-z)<=d.l*.5)return d;
  return null;
}
export function support(x,z,ceiling=Infinity){
  const ground=height(x,z),d=deck(x,z);
  return d&&d.y<=ceiling?Math.max(ground,d.y):ground;
}
