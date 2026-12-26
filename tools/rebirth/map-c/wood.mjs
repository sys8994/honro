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
export function plant(land,{chapter,made,spots,onRock,rule,play}){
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
