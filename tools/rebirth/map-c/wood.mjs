// Woods, brush and loose stone, set where they frame a view or give cover.
import {hash,fbm,smooth,nearest} from './land.mjs';

const r3=v=>+v.toFixed(3);
export const reach={pine_a:.55,pine_b:.55,'naru-pine':.6,rock_large:1.5,rock_small:.8,schist:1.0,bedrock:1.6,'bedrock-slab':1.5,erratic:1.5,washstones:.9,shrub:.6,fern:.5,'mountain-grass':.4,deadfall:1.6,stump:.5,
  hut:3.2,shed:3.6,'grain_cart':1.9,terrace_wall:1.7,palisade:1.9,'jangseung-worn':.6,'jangseung-quiet':.6,'jangseung-watch':.6,'seonang-cairn':1.1,stone_lantern:.7,'pass-lamp':.9,'firewood-stack':1.2,'cut-log':.8,
  pier:1.6,broken_pier:1.8,well:1.4,funeral_flags:.8,'ancient-guardtree':5,'sacred-zelkova':14,dangsan:3.2,ginkgo:4.2,shrine:3.4,ruin_gate:3,lookout:2.4,altar:1.5,'stone-offering-altar':1.1,bell_rack:1.8,
  pass_cairn_v1:.9,pass_cairn_v2:.8,seonang_dol:2.3,dangjip:2.2,lean_to:2.2,cart_wreck:2.4,wood_rick_v1:1.5,wood_rick_v2:1.2,jige:.7,chop_block:.7,'pine-torch':.5,cargo:1.3,cargo_crate:.8,cargo_basket:.6,cargo_sack:.5};
export const pineKind=(seed,strong=.49)=>({trunkExtension:r3(2.1+hash(seed,3)*.9),variation:{version:1,seed,strength:strong,profile:'red-pine',parameters:{bend:r3(hash(seed,11)*2-1),crown:r3(hash(seed,12)*2-1),spread:r3(hash(seed,13)*2-1),tint:r3(hash(seed,14)*2-1)}}});
const stones=new Set(['rock_small','rock_large','schist','erratic','bedrock']);

// `rule`: what this chapter's ground carries.
//   trees(x,y,{slope,level,way,wet,stand}) → 0..1, how likely a pine stands there
//   brush, bank, scree → 0..1 factors; reach → metres from the walked ground that are planted by hand
//   forest → a wood that owes nothing to a lens (AGENTS.md, terrain): see `wildwood` below
export function plant(land,input){
  if(input.rule.forest)return wildwood(land,input);
  const {chapter,made,spots,onRock,rule,play}=input;
  const out=[],taken=made.map(e=>[e.x,e.y,(reach[e.asset]??1.2)*(e.scale??1)]);
  for(const [x,y,r] of spots)taken.push([x,y,r]);
  const {cell,w,h}=land,[ox,oy]=land.grid.origin,W=w*cell,H=h*cell,within=rule.reach??20;
  const clear=(x,y,r)=>!onRock(x,y,r*1.35+.3)&&taken.every(([a,b,c])=>Math.hypot(x-a,y-b)>c+r);
  const seat=(asset,x,y,scale)=>{const t=(land.degrees(x,y)-10)/22;return stones.has(asset)&&t>0?{zOffset:-r3(.27*scale*Math.min(1,t))}:{};};
  const put=(asset,id,x,y,scale,extra={})=>{taken.push([x,y,reach[asset]*scale]);out.push({asset,id:id+'-'+chapter+'-'+out.length,kind:'doodad',x:r3(x),y:r3(y),rotation:r3(hash(x*97|0,y*89|0,5)*6.283),scale:r3(scale),surfaceId:'ground',slopeAdapt:true,...seat(asset,x,y,scale),...extra});};
  // The lens hangs 7.3 m south and 6.6 m above whoever acts. A crown on that line hides them.
  const walked=land.trails.filter(l=>l.flat).flat();
  const veils=(x,y,k,ext)=>{
    const base=land.at(x,y),low=base+2.4*k+ext,high=base+6.6*k+ext;let hidden=0;
    for(const [px,py,pz] of walked){const dy=y-py;if(dy>.8&&dy<9&&Math.abs(x-px)<1.9*k){const z=pz+1+dy*.9;if(z>low&&z<high)hidden++;}}
    return hidden>(rule.veil??1);
  };
  const flat=(x,y)=>Math.min(99,...land.flats.map(f=>Math.hypot(x-f[0],y-f[1])-f[3]));
  const inside=(x,y,m)=>x>play[0]-m&&x<play[2]+m&&y>play[1]-m&&y<play[3]+m;
  let pines=0,veiled=0;
  const step=rule.step??2.7;
  for(let j=0;j<H/step/.9;j++)for(let i=0;i<W/step/.86;i++){
    const x=ox+(i+.5+(hash(i,j,1)-.5)*.95)*step*.86,y=oy+(j+.5+(hash(i,j,2)-.5)*.95)*step*.9;
    if(x<ox+1.5||y<oy+1.5||x>ox+W-1.5||y>oy+H-1.5||land.held(x,y)>.2)continue;
    const q=land.wayAt(x,y),near=q.d;
    if(near>within&&!inside(x,y,3)||near>within+12)continue;
    const slope=land.degrees(x,y),wet=land.waterAt(x,y),level=land.at(x,y);
    if(slope>47||wet<1.5)continue;
    const south=q.row&&y>q.row[1]?1:0,open=flat(x,y);
    if(near<(q.row?.[3]??1)+(south?1.5:1.0)||open<(south?1.6:.4))continue;
    const stand=fbm(x*.085+4,y*.085-2,3,91+(rule.seed??0));
    let want=rule.trees(x,y,{slope,level,way:near,wet,stand,south,want:smooth(stand,.36,.60)*.92+.05});
    if(south&&near<8)want*=.55;
    if(hash(i,j,3)>want||!clear(x,y,.95))continue;
    const scale=Math.min(1.55,.86+.62*hash(i,j,4)*(rule.tall?.(x,y,level)??1)),kind=pineKind(1000+i*97+j*13+(rule.seed??0));
    if(veils(x,y,scale,kind.trunkExtension)){veiled++;continue;}
    pines++;put(rule.pine?.(x,y,hash(i,j,6))??(hash(i,j,6)<.55?'pine_a':'pine_b'),'pine',x,y,scale,kind);
  }
  for(let j=0;j<H/1.85;j++)for(let i=0;i<W/1.85;i++){
    const x=ox+(i+hash(i,j,21))*1.85,y=oy+(j+hash(i,j,22))*1.85;
    if(x<ox+1||y<oy+1||x>ox+W-1||y>oy+H-1||land.held(x,y)>.2)continue;
    const q=land.wayAt(x,y);if(q.d>within-3&&!inside(x,y,0)||q.d>within+6)continue;
    const slope=land.degrees(x,y),wet=land.waterAt(x,y);
    if(q.d<(q.row?.[3]??1)+.5||flat(x,y)<.2&&hash(i,j,29)>.2)continue;
    const pick=hash(i,j,23),grove=fbm(x*.11,y*.11,3,95+(rule.seed??0));
    if(wet<2.6&&wet>.2&&slope<50&&pick<.36*(rule.bank??1)){const a=pick<.14?'washstones':'rock_small',s=.7+.6*hash(i,j,24);if(clear(x,y,reach[a]*s*.7))put(a,'bank',x,y,s);continue;}
    if(slope>26&&slope<48&&pick<(.05+.10*smooth(slope,26,42))*(rule.scree??1)){const a=pick<.05?'rock_large':pick<.09?'schist':'rock_small',s=.7+.5*hash(i,j,25);if(clear(x,y,reach[a]*s*.8))put(a,'scree',x,y,s);continue;}
    if(slope<38&&wet>.6){
      const t=hash(i,j,26);
      if(t<(.05+.16*smooth(grove,.45,.62))*(rule.brush?.(x,y,{slope,wet})??1)){const u=hash(i,j,27),a=rule.herb?.(x,y,u,{wet})??(u<.5?'fern':u<.78?'shrub':'mountain-grass'),s=.8+.55*hash(i,j,28);if(clear(x,y,.35))put(a,'under',x,y,s);}
    }
  }
  console.log('pines',pines,'left out for the view',veiled,'· other',out.length-pines);
  return out;
}


// A mountain wood, planted by what grows where and by nothing else: no crown is left out because it
// stands between a walker and an eye, and neither side of a path is kept thinner than the other.
//   forest.trees(x,y,here) → how close the stand is, 0..1. here: {slope,level,way,wet,stand,damp,brow}
//   forest.kind(x,y,here,u) → asset · forest.size(asset,here,u) → scale · forest.foot → what lies at a trunk
//   forest.under(x,y,here,u) → asset or null · forest.stones(x,y,here) → 0..1
// Old trees take their ground first, then the grown, then what came up under them. Each keeps off the
// others by its own girth, so a stand closes and opens by itself.
const ages=[{name:'old',step:5.0,share:.60,size:[1.24,1.56],apart:3.0},{name:'grown',step:2.5,share:.84,size:[.94,1.24],apart:1.7},{name:'young',step:2.0,share:.46,size:[.58,.84],apart:1.05}];
function wildwood(land,{chapter,made,spots,onRock,rule,play}){
  const {forest,seed=0}=rule,out=[],stems=[],lying=made.map(e=>[e.x,e.y,(reach[e.asset]??forest.reach?.[e.asset]??1.2)*(e.scale??1)]);
  for(const [x,y,r] of spots)lying.push([x,y,r]);
  const {cell,w,h}=land,[ox,oy]=land.grid.origin,W=w*cell,H=h*cell,edge=1.4;
  const free=(x,y,r)=>!onRock(x,y,r*1.35+.3)&&lying.every(([a,b,c])=>Math.hypot(x-a,y-b)>c+r);
  const put=(asset,id,x,y,scale,extra={})=>{out.push({asset,id:id+'-'+chapter+'-'+out.length,kind:'doodad',x:r3(x),y:r3(y),rotation:r3(hash(x*97|0,y*89|0,5)*6.283),scale:r3(scale),surfaceId:'ground',slopeAdapt:true,...extra});return out.at(-1);};
  // Trees of the sculpted sets stand straight on the lowest ground their foot touches.
  const standing=(x,y,r)=>({slopeAdapt:undefined,airborne:true,floor:true,z:r3(Math.min(land.at(x,y),...[0,1,2,3,4,5].map(k=>land.at(x+Math.cos(k*1.047)*r,y+Math.sin(k*1.047)*r)))-.04)});
  const fall=(x,y)=>{const e=.8,a=land.at(x-e,y)-land.at(x+e,y),b=land.at(x,y-e)-land.at(x,y+e),l=Math.hypot(a,b)||1;return [a/l,b/l,l/(2*e)];};
  const around=(x,y)=>{
    const q=land.wayAt(x,y),level=land.at(x,y),ring=[[3.2,0],[-3.2,0],[0,3.2],[0,-3.2]].map(([a,b])=>land.at(x+a,y+b));
    return {slope:land.degrees(x,y),level,way:q.d,half:q.row?.[3]??1,wet:land.waterAt(x,y),stand:fbm(x*.085+4,y*.085-2,3,91+seed),damp:fbm(x*.05-7,y*.05+3,2,97+seed),
      // + on a brow or a back, − in a gully
      brow:level-ring.reduce((a,b)=>a+b,0)/4};
  };
  const edgeOf=(x,y)=>x<ox+edge||y<oy+edge||x>ox+W-edge||y>oy+H-edge||land.held(x,y)>.2;
  const flat=(x,y)=>Math.min(99,...land.flats.map(f=>Math.hypot(x-f[0],y-f[1])-f[3]));
  const count={};
  // A seed that came down on a path or a cliff is not the only one: `again` says how many fell in a cell.
  for(const [n,age] of ages.entries())for(let j=0;j<H/age.step;j++)for(let i=0;i<W/age.step;i++)for(let k=0,seeds=forest.again?.(ox+(i+.5)*age.step,oy+(j+.5)*age.step)??1;k<seeds;k++){
    const s=200+n*20+seed+k*400,x=ox+(i+.5+(hash(i,j,s)-.5)*.98)*age.step,y=oy+(j+.5+(hash(i,j,s+1)-.5)*.98)*age.step;
    if(edgeOf(x,y))continue;
    const here=around(x,y),scale0=age.size[0]+(age.size[1]-age.size[0])*hash(i,j,s+2);
    if(here.slope>(n===2?56:52)||here.wet<1.1)continue;
    // A trunk stands beside a path, not in it; that is all a path asks of a wood.
    if(here.way<here.half+.34+.30*scale0||flat(x,y)<-.2)continue;
    const close=forest.trees(x,y,here);if(hash(i,j,s+3)>close*age.share*1.25)continue;
    const asset=forest.kind(x,y,here,hash(i,j,s+4),age.name);if(!asset)continue;
    const scale=scale0*(forest.size?.(asset,here)??1),girth=.55*scale,gap=age.apart*(1.32-.42*Math.min(1,close));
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
    low.push([x,y]);put(asset,'under',x,y,s);count[asset]=(count[asset]??0)+1;
  }
  const near=stems.map(a=>stems.reduce((d,b)=>a===b?d:Math.min(d,Math.hypot(a[0]-b[0],a[1]-b[1])),99)).sort((a,b)=>a-b);
  console.log('wood',Object.entries(count).map(([k,v])=>k+' '+v).join(' · '),'· all',out.length,'· to the next trunk',near[near.length>>1]?.toFixed(1)+' m');
  return out;
}
