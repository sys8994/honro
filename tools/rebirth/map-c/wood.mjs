// Woods, brush and loose stone: what grows and lies where, by the ground alone. Woods of one chapter: plans/NN.mjs;
// what the chapters have in common: ecology.mjs.
import {hash,fbm} from './land.mjs';

const r3=v=>+v.toFixed(3);
export const reach={pine_a:.55,pine_b:.55,'naru-pine':.6,rock_large:1.5,rock_small:.8,schist:1.0,bedrock:1.6,'bedrock-slab':1.5,erratic:1.5,washstones:.9,shrub:.6,fern:.5,'mountain-grass':.4,deadfall:1.6,stump:.5,
  hut:3.2,shed:3.6,'grain_cart':1.9,terrace_wall:1.7,palisade:1.9,'jangseung-worn':.6,'jangseung-quiet':.6,'jangseung-watch':.6,'seonang-cairn':1.1,stone_lantern:.7,'pass-lamp':.9,'firewood-stack':1.2,'cut-log':.8,
  pier:1.6,broken_pier:1.8,well:1.4,funeral_flags:.8,'ancient-guardtree':5,'sacred-zelkova':14,dangsan:3.2,ginkgo:4.2,shrine:3.4,ruin_gate:3,lookout:2.4,altar:1.5,'stone-offering-altar':1.1,bell_rack:1.8,
  pass_cairn_v1:.9,pass_cairn_v2:.8,seonang_dol:2.3,dangjip:2.2,lean_to:2.2,cart_wreck:2.4,wood_rick_v1:1.5,wood_rick_v2:1.2,jige:.7,chop_block:.7,'pine-torch':.5,cargo:1.3,cargo_crate:.8,cargo_basket:.6,cargo_sack:.5};
export const pineKind=(seed,strong=.49)=>({trunkExtension:r3(2.1+hash(seed,3)*.9),variation:{version:1,seed,strength:strong,profile:'red-pine',parameters:{bend:r3(hash(seed,11)*2-1),crown:r3(hash(seed,12)*2-1),spread:r3(hash(seed,13)*2-1),tint:r3(hash(seed,14)*2-1)}}});

// Trees of the sculpted sets stand straight on the lowest ground their foot touches.
const foot=(land,x,y,r)=>r3(Math.min(land.at(x,y),...[0,1,2,3,4,5].map(k=>land.at(x+Math.cos(k*1.047)*r,y+Math.sin(k*1.047)*r)))-.04);
/** Moves something that grew, and whatever is part of it, and seats each on the ground where it comes to stand. */
export function transplant(land,entities,tree,x,y){
  const dx=x-tree.x,dy=y-tree.y;
  for(const e of entities)if(e===tree||e.part===tree.id){e.x=r3(e.x+dx);e.y=r3(e.y+dy);if(e.airborne)e.z=foot(land,e.x,e.y,.34*e.scale);}
}
// A mountain wood, planted by what grows where and by nothing else: no crown is left out because it
// stands between a walker and an eye, and neither side of a path is kept thinner than the other.
//   forest.trees(x,y,here) → how close the stand is, 0..1. here: {slope,level,way,wet,stand,damp,brow}
//   forest.kind(x,y,here,u) → asset · forest.size(asset,here,u) → scale · forest.foot → what lies at a trunk
//   forest.again(x,y) → seeds that fell in a cell · forest.under(x,y,here,u) → asset or null · forest.stones(x,y,here) → 0..1
//   forest.old(x,y) → ground kept from an older map that carries a wood as well
// Old trees take their ground first, then the grown, then what came up under them. Each keeps off the
// others by its own girth, so a stand closes and opens by itself.
// How small and how large a thing may be (cte/map.mjs).
const least=.56,most=1.58;
const ages=[{name:'old',step:5.0,share:.60,size:[1.24,1.56],apart:3.0},{name:'grown',step:2.5,share:.84,size:[.94,1.24],apart:1.7},{name:'young',step:2.0,share:.46,size:[.58,.84],apart:1.05}];
export function plant(land,{chapter,made,spots,onRock,rule}){
  const {seed=0}=rule,forest=rule,out=[],stems=[],lying=[...made]; // what people set down and what lay there before, as rounds [x, y, r]
  for(const [x,y,r] of spots)lying.push([x,y,r]);
  const {cell,w,h}=land,[ox,oy]=land.grid.origin,W=w*cell,H=h*cell,edge=1.4;
  const free=(x,y,r)=>!onRock(x,y,r*1.35+.3)&&lying.every(([a,b,c])=>Math.hypot(x-a,y-b)>c+r);
  const put=(asset,id,x,y,scale,extra={})=>{out.push({asset,id:id+'-'+chapter+'-'+out.length,kind:'doodad',x:r3(x),y:r3(y),rotation:r3(hash(x*97|0,y*89|0,5)*6.283),scale:r3(scale),surfaceId:'ground',slopeAdapt:true,...extra});return out.at(-1);};
  const standing=(x,y,r)=>({slopeAdapt:undefined,airborne:true,floor:true,z:foot(land,x,y,r)});
  const fall=(x,y)=>{const e=.8,a=land.at(x-e,y)-land.at(x+e,y),b=land.at(x,y-e)-land.at(x,y+e),l=Math.hypot(a,b)||1;return [a/l,b/l,l/(2*e)];};
  const around=(x,y)=>{
    const q=land.wayAt(x,y),level=land.at(x,y),ring=[[3.2,0],[-3.2,0],[0,3.2],[0,-3.2]].map(([a,b])=>land.at(x+a,y+b));
    return {slope:land.degrees(x,y),level,way:q.d,half:q.row?.[3]??1,wet:land.waterAt(x,y),stand:fbm(x*.085+4,y*.085-2,3,91+seed),damp:fbm(x*.05-7,y*.05+3,2,97+seed),
      // + on a brow or a back, − in a gully
      brow:level-ring.reduce((a,b)=>a+b,0)/4};
  };
  const edgeOf=(x,y)=>x<ox+edge||y<oy+edge||x>ox+W-edge||y>oy+H-edge||land.held(x,y)>.2&&!forest.old?.(x,y);
  // Ground that was made level is trodden bare in its middle (build.mjs, `dirt`); round that it grows over like any other.
  const flat=(x,y)=>Math.min(99,...land.flats.map(f=>Math.hypot(x-f[0],y-f[1])-f[3]*.62));
  const count={};
  // A seed that came down on a path or a cliff is not the only one: `again` says how many fell in a cell.
  for(const [n,age] of ages.entries())for(let j=0;j<H/age.step;j++)for(let i=0;i<W/age.step;i++)for(let k=0,seeds=forest.again?.(ox+(i+.5)*age.step,oy+(j+.5)*age.step)??1;k<seeds;k++){
    const s=200+n*20+seed+k*400,x=ox+(i+.5+(hash(i,j,s)-.5)*.98)*age.step,y=oy+(j+.5+(hash(i,j,s+1)-.5)*.98)*age.step;
    if(edgeOf(x,y))continue;
    const here=around(x,y),scale0=age.size[0]+(age.size[1]-age.size[0])*hash(i,j,s+2);
    if(here.slope>(n===2?56:52)||here.wet<1.1)continue;
    // A trunk stands beside a path, not in it; that is all a path asks of a wood.
    if(here.way<here.half+.34+.30*scale0||flat(x,y)<.1)continue;
    const close=forest.trees(x,y,here);if(hash(i,j,s+3)>close*age.share*1.25)continue;
    const asset=forest.kind(x,y,here,hash(i,j,s+4),age.name);if(!asset)continue;
    const scale=Math.min(most,Math.max(least,scale0*(forest.size?.(asset,here)??1))),girth=.55*scale,gap=age.apart*(1.32-.42*Math.min(1,close));
    if(!free(x,y,girth)||stems.some(t=>Math.hypot(t[0]-x,t[1]-y)<Math.max(gap,t[2]*(n?.62:1))))continue;
    lying.push([x,y,girth*.8]);count[asset]=(count[asset]??0)+1;
    const {id}=put(asset,age.name==='young'?'sapling':'pine',x,y,scale,/^(pine_|naru)/.test(asset)?pineKind(1000+i*97+j*13+n*7+seed,.55):standing(x,y,.34*scale));
    stems.push([x,y,age.apart,scale,asset,id]);break;
  }
  // What a slope has laid bare at the foot of an old tree, and what it has caught behind it.
  const feet=forest.foot?.(stems.map(([x,y,,scale,asset,id])=>({id,x,y,scale,asset,fall:fall(x,y),...around(x,y)})))??[];
  for(const f of feet)if(f.solid===undefined||free(f.x,f.y,f.solid)){if(f.solid)lying.push([f.x,f.y,f.solid]);put(f.asset,f.id,f.x,f.y,f.scale,{rotation:r3(f.rotation??0),...(f.extra??{})});}
  // Stone that the hill lets go: in company, sunk, lying down the slope.
  for(let j=0;j<H/2.1;j++)for(let i=0;i<W/2.1;i++){
    const x=ox+(i+hash(i,j,261))*2.1,y=oy+(j+hash(i,j,262))*2.1;if(edgeOf(x,y))continue;
    const here=around(x,y),pick=hash(i,j,263),u=hash(i,j,264);if(here.way<here.half+.75||flat(x,y)<.2)continue;
    const wet=here.wet<2.6&&here.wet>.2,want=wet?.34:forest.stones(x,y,here);if(pick>want||here.slope>52)continue;
    const big=pick<want*.34,asset=wet?(u<.4?'washstones':'rock_small'):big?(u<.42?'rock_large':u<.72?'erratic':'schist'):(u<.55?'rock_small':'schist'),s=(big?.72:.62)+.62*hash(i,j,265);
    if(!free(x,y,reach[asset]*s*.72)||stems.some(t=>Math.hypot(t[0]-x,t[1]-y)<.55+reach[asset]*s*.5))continue;
    lying.push([x,y,reach[asset]*s*.8]);put(asset,wet?'bank':'scree',x,y,s,{zOffset:-r3((.10+.24*Math.min(1,here.slope/34))*s)});
  }
  // What lives under it all. It gives way to trunks and stones, never to a view.
  const low=[];
  for(let j=0;j<H/1.3;j++)for(let i=0;i<W/1.3;i++){
    const x=ox+(i+hash(i,j,281))*1.3,y=oy+(j+hash(i,j,282))*1.3;if(edgeOf(x,y))continue;
    const here=around(x,y);if(here.slope>46||here.wet<.6||here.way<here.half+.30||flat(x,y)<0)continue;
    const shade=stems.reduce((a,t)=>a+Math.max(0,1-Math.hypot(t[0]-x,t[1]-y)/4.6)*t[3],0),asset=forest.under(x,y,{...here,shade},hash(i,j,283),hash(i,j,284));
    if(!asset)continue;const s=.74+.62*hash(i,j,285),r=.34*s;
    if(lying.some(([a,b,c])=>Math.hypot(x-a,y-b)<c*.72+r)||onRock(x,y,r+.5)||low.some(([a,b])=>Math.hypot(x-a,y-b)<.62))continue;
    low.push([x,y]);
    // Fallen wood has come to rest across the slope, let a little into the ground.
    if(asset==='deadfall'||asset==='stump'){const [fx,fy]=fall(x,y);put(asset,'under',x,y,Math.max(.7,s*.9),{...standing(x,y,asset==='stump'?.3:.55),...(asset==='deadfall'&&{rotation:r3(Math.atan2(fx,-fy)+(hash(i,j,287)-.5)*.5)})});}
    else put(asset,'under',x,y,s);count[asset]=(count[asset]??0)+1;
  }
  const near=stems.map(a=>stems.reduce((d,b)=>a===b?d:Math.min(d,Math.hypot(a[0]-b[0],a[1]-b[1])),99)).sort((a,b)=>a-b);
  console.log('wood',Object.entries(count).map(([k,v])=>k+' '+v).join(' · '),'· all',out.length,'· to the next trunk',near[near.length>>1]?.toFixed(1)+' m');
  return out;
}
