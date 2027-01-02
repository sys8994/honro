// Woods, brush and loose stone: what grows and lies where, by the ground alone (terrain directive, AGENTS.md).
import {YARD,CLIMB,LAMPS,LOGS,TREE,SHRINE,CAIRN,CART,CAMP,WALK,PLAY,BAR} from './plan.mjs';
import {hash,fbm,noise,smooth,nearest,clamp,curve} from './sculpt.mjs';
import {things,SPRING,GULLY,BROW,OFFER,PINE} from './offroad.mjs';
import {pick,oaks,hornbeams,birches,roots,floor} from '../map-c/ecology.mjs';
import {ANCHORS,ACTORS,SPAWNS,CUES} from './story.mjs';

const r3=v=>+v.toFixed(3);
export function plant(land,{inn,spots,onRock}){
  const out=[],taken=[];
  const radius={pine_a:.55,pine_b:.55,'naru-pine':.6,rock_large:1.5,rock_small:.8,schist:1.0,bedrock:1.6,washstones:.9,shrub:.6,fern:.5,'mountain-grass':.4,deadfall:1.6,stump:.5,
    'pass-lamp':.9,'log-pile':1.9,dangsan:3.2,seonang_dol:2.3,dangjip:2.2,pass_cairn_v1:.9,pass_cairn_v2:.8,chop_block:.7,wood_rick_v1:1.5,wood_rick_v2:1.2,jige:.7,lean_to:2.2,cart_wreck:2.4};
  for(const e of inn)taken.push([e.x,e.y,e.hold??(radius[e.asset]??1.2)*(e.scale??1)]);
  for(const xy of [...Object.values(ANCHORS).filter(Array.isArray),...[...Object.values(ACTORS),...Object.values(SPAWNS)].map(a=>a.site).filter(Array.isArray)])taken.push([...xy,1.15]);
  for(const [p,r] of [[TREE.xy,5.2],[SHRINE.xy,3.4],[CAIRN.xy,2.6],[CART.xy,3.0],[CAMP.xy,3.2],...LAMPS.map(l=>[l.xy,1.5]),...LOGS.map(l=>[l.xy,2.6])])taken.push([...p,r]);
  for(const t of things)taken.push([t.x,t.y,(radius[t.asset]??1.1)*(t.scale??1)]);
  for(const [x,y] of curve(BAR,1))taken.push([x,y,.95]);
  const route=[...land.climb,land.walk,land.look];
  // The ledge between the two boulders is there because people stop on it and look back: it is a bare lip with a worn fall under it.
  const seen=(x,y)=>y>15&&y<52&&Math.abs(x+22.0)<2.0+(y-15)*.085;
  const way=(x,y)=>route.reduce((b,l)=>{const n=nearest(l,x,y);return n.d<b.d?n:b;},{d:Infinity});
  const chute=(x,y)=>Math.min(...LOGS.map(l=>nearest([l.xy,[l.xy[0]+l.dir[0]*(l.run+5),l.xy[1]+l.dir[1]*(l.run+5)]],x,y).d));
  const clear=(x,y,r)=>!onRock(x,y,r*1.35+.3)&&taken.every(([a,b,c])=>Math.hypot(x-a,y-b)>c+r)&&spots.every(({rect:q})=>q.width>10||x<q.x-r-.1||y<q.y-r-.1||x>q.x+q.width+r+.1||y>q.y+q.height+r+.1);
  const water=(x,y)=>{const n=nearest(land.stream,x,y);return n.d-n.row[3];};
  const flats=(x,y)=>Math.min(99,...CLIMB.filter(c=>c.flat).map(c=>Math.hypot(x-c.at[0],y-c.at[1])-c.flat));
  const inside=(x,y,m=0)=>x>PLAY[0]-m&&x<PLAY[2]+m&&y>PLAY[1]-m&&y<PLAY[3]+m;
  // A stone on a bank sits in it: the steeper the ground, the deeper its foot.
  const stones=new Set(['rock_small','rock_large','schist','erratic','bedrock']);
  const seat=(asset,x,y,scale)=>{const t=(Math.atan(land.slopeAt(x,y))*57.3-10)/22;return stones.has(asset)&&t>0?{zOffset:-r3(.27*scale*Math.min(1,t))}:{};};
  const put=(asset,id,x,y,scale,extra={})=>{const r=(radius[asset]??.55)*scale;taken.push([x,y,r]);out.push({asset,id,kind:'doodad',x:r3(x),y:r3(y),rotation:r3(hash(x*97|0,y*89|0,5)*6.283),scale:r3(scale),surfaceId:'ground',slopeAdapt:true,...seat(asset,x,y,scale),...extra});};
  const pineKind=(seed,strong=.49)=>({trunkExtension:r3(2.1+hash(seed,3)*.9),variation:{version:1,seed,strength:strong,profile:'red-pine',parameters:{bend:r3(hash(seed,11)*2-1),crown:r3(hash(seed,12)*2-1),spread:r3(hash(seed,13)*2-1),tint:r3(hash(seed,14)*2-1)}}});

  // Moved with the walk: the knot tree, the last lantern, two ferns that stir.
  // (placed by build through inn.moved)

  // A mountain wood, by the ground alone: pines on the backs, the brows and the thin soil over rock; oaks where a hollow keeps
  // its soil and its water; hornbeam in the shade of the gorge; a few birches where the wind has opened the top. No crown is
  // left out because it stands between a walker and an eye, and neither side of the road is kept thinner than the other.
  const degrees=(x,y)=>Math.atan(land.slopeAt(x,y))*57.3;
  const around=(x,y)=>{
    const q=way(x,y),level=land.at(x,y),ring=[[3.2,0],[-3.2,0],[0,3.2],[0,-3.2]].map(([a,b])=>land.at(x+a,y+b)),brow=level-ring.reduce((a,b)=>a+b,0)/4;
    return {slope:degrees(x,y),level,way:q.d,half:q.row?.[3]??1,wet:water(x,y),damp:fbm(x*.05-7,y*.05+3,2,97),stand:fbm(x*.085+4,y*.085-2,3,91),brow};
  };
  const foot=(x,y,r)=>r3(Math.min(land.at(x,y),...[0,1,2,3,4,5].map(k=>land.at(x+Math.cos(k*1.047)*r,y+Math.sin(k*1.047)*r)))-.04);
  const standing=(x,y,r)=>({slopeAdapt:undefined,airborne:true,floor:true,z:foot(x,y,r)});
  const fall=(x,y)=>{const e=.8,a=land.at(x-e,y)-land.at(x+e,y),b=land.at(x,y-e)-land.at(x,y+e),l=Math.hypot(a,b)||1;return [a/l,b/l,l/(2*e)];};
  // Off the road people come down three ways: the gully, the brow over the valley and the line to the spring. Feet keep those bare.
  const off=(x,y)=>Math.min(nearest(SPRING,x,y).d-.55,nearest(GULLY,x,y).d-.5,Math.hypot(x-BROW.at[0]-.2,y-BROW.at[1])-2.9,Math.hypot(x-OFFER[0],y-OFFER[1])-1.6,Math.hypot(x-PINE[0],y-PINE[1])-1.5);
  const inn0=(x,y)=>Math.hypot(x-YARD.x,y-YARD.y)<15; // the yard, and what the house cuts round it
  const kind=({level,brow,wet,damp,slope},u,x,y)=>{
    const gorge=smooth(9-wet,0,6)*smooth(3.5-Math.abs(level-5),-6,3),hollow=smooth(-brow,.05,.9)*.34+smooth(damp,.50,.66)*.30+smooth(9-level,0,8)*.16-smooth(brow,.1,.9)*.4;
    const high=smooth(level,20,25),table={pine_a:.55,pine_b:.45,...oaks(Math.max(.05,hollow)*1.5*(1-high*.7)),...hornbeams(.06+.5*gorge),...birches(.03+.22*high)};
    return pick(table,u);
  };
  const stems=[];let n=0;
  const tree=(x,y,scale,u,seed,gap)=>{
    const here=around(x,y),{slope}=here;
    if(slope>50||here.wet<1.1||chute(x,y)<2.5||inn0(x,y)||seen(x,y)||off(x,y)<.2)return;
    if(here.way<here.half+.34+.30*scale||flats62(x,y)<.1)return; // a trunk stands beside a path, not in it
    const asset=kind(here,u,x,y),r=.55*scale;
    if(!clear(x,y,Math.max(.6,r))||onRock(x,y,r+(/^pine/.test(asset)?.5:.95))||stems.some(t=>Math.hypot(t.x-x,t.y-y)<gap))return;
    const id=(gap<1.3?'sapling':'pine')+'-m1-'+(++n);
    put(asset,id,x,y,scale,/^pine_/.test(asset)?pineKind(seed,.55):{...standing(x,y,.34*scale)});
    stems.push({id,x,y,scale,asset,fall:fall(x,y),...here});
  };
  // Ground that is trodden bare; on the crest the whole yard of the old tree, where everybody who crosses stops and bows.
  const flats62=(x,y)=>Math.min(99,...CLIMB.filter(c=>c.flat).map(c=>Math.hypot(x-c.at[0],y-c.at[1])-c.flat*(c.name==='crest'?.96:.62)));
  const close=(x,y,here)=>{
    // Gravel the brook turns over, ledges with no soil on them and the wind of the crest hold it back; nothing else does.
    const {level,wet,stand,brow,slope}=here,wind=1-.45*smooth(level,22,27)*smooth(brow,-.2,.6);
    return Math.min(1,(.34+.72*smooth(stand,.34,.54))*(.45+.55*smooth(wet,.9,3.2))*wind*(1+.2*smooth(slope,14,30)));
  };
  const near=(x,y)=>x>-58.4&&x<72.4&&y>-64&&y<79&&(inside(x,y,3)||way(x,y).d<26);
  // The stones lay here before anything took root between them.
  // Loose rock below the walls, on banks and as cover beside each clearing.
  const cover=[
    ['rock_large',29.6,26.6,.95],['rock_large',22.0,26.4,.9],['rock_small',29.0,22.6,1.2],['rock_large',16.2,21.2,.8],['schist',25.6,16.6,1.1],
    ['rock_large',-11.6,5.0,.95],['schist',-13.4,10.2,1.1],['rock_large',-25.2,3.0,.9],['rock_small',-14.6,-1.4,1.3],
    ['rock_large',-14.7,-17.5,.85],['schist',-4.6,-14.6,1.1],['rock_small',5.8,-24.8,1.2],['rock_large',13.0,-19.6,.9],
    ['rock_large',32.6,-14.6,.85],['schist',38.8,-26.7,1.1],['rock_large',33.1,-30.7,.9],
    ['rock_large',26.8,-39.8,1.0],['schist',20.6,-33.8,1.15],['rock_large',10.4,-35.4,.95],['rock_small',11.6,-46.8,1.3],
  ];
  cover.forEach(([asset,x,y,s],i)=>{if(clear(x,y,radius[asset]*s*.8))put(asset,'cover-m1-'+i,x,y,s);});
  let k=0;
  for(let j=0;j<78;j++)for(let i=0;i<72;i++){
    const x=-60+(i+hash(i,j,21))*1.85,y=-64+(j+hash(i,j,22))*1.85;
    if(x<-57||x>71||y>78)continue;
    const q=way(x,y);if(q.d>15&&!inside(x,y,0)||q.d>22)continue;
    if(Math.hypot(x-YARD.x,y-YARD.y)<15)continue;
    const slope=Math.atan(land.slopeAt(x,y))*57.3,wet=water(x,y),c=chute(x,y);
    if(c<2.0||q.d<q.row[3]+.5||flats(x,y)<.2&&hash(i,j,29)>.2)continue;
    const pick=hash(i,j,23),grove=fbm(x*.11,y*.11,3,95);
    if(wet<2.6&&wet>.2&&slope<50&&pick<.36){const a=pick<.14?'washstones':'rock_small',s=.7+.6*hash(i,j,24);if(clear(x,y,radius[a]*s*.7))put(a,'bank-m1-'+(++k),x,y,s);continue;}
    if(slope>26&&slope<48&&pick<.05+.10*smooth(slope,26,42)){const a=pick<.05?'rock_large':pick<.09?'schist':'rock_small',s=.7+.5*hash(i,j,25);if(clear(x,y,radius[a]*s*.8))put(a,'scree-m1-'+(++k),x,y,s);continue;}
  }
  const step=2.7;
  for(const [pass,share] of [[0,1],[1,.85]])for(let j=0;j<60;j++)for(let i=0;i<58;i++){
    const s=pass*400,x=-60+(i+.5+(hash(i,j,1+s)-.5)*.95)*step*.86,y=-62+(j+.5+(hash(i,j,2+s)-.5)*.95)*step*.9;
    if(!near(x,y))continue;
    const here=around(x,y);if(hash(i,j,3+s)>close(x,y,here)*share)continue;
    tree(x,y,Math.min(1.55,(.86+.66*hash(i,j,4+s))*(1-.22*smooth(here.level,22,27))),hash(i,j,6+s),1000+i*97+j*13+pass*7,1.75);
  }
  for(let j=0;j<72;j++)for(let i=0;i<66;i++){
    const x=-60+(i+hash(i,j,41))*2.0,y=-63+(j+hash(i,j,42))*2.0;if(!near(x,y))continue;
    if(hash(i,j,43)>close(x,y,around(x,y))*.42)continue;
    tree(x,y,.58+.26*hash(i,j,44),hash(i,j,45),5000+i*97+j*13,1.05);
  }
  for(const f of roots(1)(stems))out.push({asset:f.asset,id:'roots-m1-'+f.extra.part.replace(/\D+1-/,''),kind:'doodad',x:r3(f.x),y:r3(f.y),rotation:r3(f.rotation),scale:r3(f.scale),surfaceId:'ground',slopeAdapt:true,part:f.extra.part});
  const count={};for(const t of stems)count[t.asset]=(count[t.asset]??0)+1;console.log('trees',stems.length,JSON.stringify(count));
  // What lives under it all: fern where it stays damp, low bamboo on a shoulder, brush at the edge of the light.
  const under=floor({fern:.42,sasa:.5,brush:.11,grass:.24,fallen:.012,seed:3}),low=[];
  for(let j=0;j<112;j++)for(let i=0;i<102;i++){
    const x=-59+(i+hash(i,j,281))*1.3,y=-64+(j+hash(i,j,282))*1.3;if(!near(x,y)||inn0(x,y))continue;
    const here=around(x,y);if(here.slope>46||here.wet<.6||here.way<here.half+.30||flats62(x,y)<0||chute(x,y)<1.6||off(x,y)<.1)continue;
    const shade=stems.reduce((a,t)=>a+Math.max(0,1-Math.hypot(t.x-x,t.y-y)/4.6)*t.scale,0),asset=under(x,y,{...here,shade},hash(i,j,283),hash(i,j,284));
    if(!asset)continue;const s=.74+.62*hash(i,j,285),r=.34*s;
    if(taken.some(([a,b,c])=>Math.hypot(x-a,y-b)<c*.72+r)||onRock(x,y,r+.5)||low.some(([a,b])=>Math.hypot(x-a,y-b)<.62))continue;
    low.push([x,y]);const [fx,fy]=fall(x,y),wood=asset==='deadfall'||asset==='stump';
    out.push({asset,id:'under-m1-'+low.length,kind:'doodad',x:r3(x),y:r3(y),rotation:r3(asset==='deadfall'?Math.atan2(fx,-fy)+(hash(i,j,287)-.5)*.5:hash(x*97|0,y*89|0,5)*6.283),scale:r3(wood?Math.max(.7,s*.9):s),surfaceId:'ground',slopeAdapt:true,...(wood&&standing(x,y,asset==='stump'?.3:.55))});
  }
  return out;
}
