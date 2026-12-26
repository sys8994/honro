// Woods, brush and loose stone, set where they frame a view or give cover.
import {YARD,CLIMB,LAMPS,LOGS,TREE,SHRINE,CAIRN,CART,CAMP,WALK,PLAY,BAR} from './plan.mjs';
import {hash,fbm,noise,smooth,nearest,clamp,curve} from './sculpt.mjs';
import {ANCHORS,ACTORS,SPAWNS,CUES} from './story.mjs';

const r3=v=>+v.toFixed(3);
export function plant(land,{inn,spots,onRock}){
  const out=[],taken=[];
  const radius={pine_a:.55,pine_b:.55,'naru-pine':.6,rock_large:1.5,rock_small:.8,schist:1.0,bedrock:1.6,washstones:.9,shrub:.6,fern:.5,'mountain-grass':.4,deadfall:1.6,stump:.5,
    'pass-lamp':.9,'log-pile':1.9,dangsan:3.2,seonang_dol:2.3,dangjip:2.2,pass_cairn_v1:.9,pass_cairn_v2:.8,chop_block:.7,wood_rick_v1:1.5,wood_rick_v2:1.2,jige:.7,lean_to:2.2,cart_wreck:2.4};
  for(const e of inn)taken.push([e.x,e.y,(radius[e.asset]??1.2)*(e.scale??1)]);
  for(const xy of [...Object.values(ANCHORS).filter(Array.isArray),...[...Object.values(ACTORS),...Object.values(SPAWNS)].map(a=>a.site).filter(Array.isArray)])taken.push([...xy,1.15]);
  for(const [p,r] of [[TREE.xy,5.2],[SHRINE.xy,3.4],[CAIRN.xy,2.6],[CART.xy,3.0],[CAMP.xy,3.2],...LAMPS.map(l=>[l.xy,1.5]),...LOGS.map(l=>[l.xy,2.6])])taken.push([...p,r]);
  for(const [x,y] of curve(BAR,1))taken.push([x,y,.95]);
  const route=[...land.climb,land.walk,land.look];
  // From the ledge down to the lamp nothing may stand in the way.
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
  const put=(asset,id,x,y,scale,extra={})=>{const r=radius[asset]*scale;taken.push([x,y,r]);out.push({asset,id,kind:'doodad',x:r3(x),y:r3(y),rotation:r3(hash(x*97|0,y*89|0,5)*6.283),scale:r3(scale),surfaceId:'ground',slopeAdapt:true,...seat(asset,x,y,scale),...extra});};
  const pineKind=(seed,strong=.49)=>({trunkExtension:r3(2.1+hash(seed,3)*.9),variation:{version:1,seed,strength:strong,profile:'red-pine',parameters:{bend:r3(hash(seed,11)*2-1),crown:r3(hash(seed,12)*2-1),spread:r3(hash(seed,13)*2-1),tint:r3(hash(seed,14)*2-1)}}});

  // Moved with the walk: the knot tree, the last lantern, two ferns that stir.
  // (placed by build through inn.moved)

  // The lens hangs 7.3 m south of 설오 and 6.6 m above him. A crown on that line
  // hides him and whatever he fights, so no pine may stand there.
  const walked=land.climb.flatMap(l=>l.map(r=>r.slice(0,3)));
  const veils=(x,y,k,ext)=>{
    const base=land.at(x,y),low=base+2.4*k+ext,high=base+6.6*k+ext;let hidden=0;
    for(const [px,py,pz] of walked){const dy=y-py;if(dy>.8&&dy<9&&Math.abs(x-px)<1.9*k){const z=pz+1+dy*.9;if(z>low&&z<high)hidden++;}}
    return hidden>1;
  };
  // Pines. Stands gather on shoulders and leave the trail its sky.
  let n=0,veiled=0;
  const step=2.7;
  for(let j=0;j<60;j++)for(let i=0;i<58;i++){
    const x=-60+(i+.5+(hash(i,j,1)-.5)*.95)*step*.86,y=-62+(j+.5+(hash(i,j,2)-.5)*.95)*step*.9;
    if(x<-58||x>72||y>79)continue;
    const q=way(x,y),near=q.d;
    if(near>17&&!inside(x,y,3)||near>26)continue;
    const home=Math.hypot(x-YARD.x,y-YARD.y);
    if(home<15||seen(x,y))continue;
    const flat=flats(x,y),slope=Math.atan(land.slopeAt(x,y))*57.3,level=land.at(x,y);
    if(slope>47||water(x,y)<1.5||chute(x,y)<2.5)continue;
    const south=q.row&&y>q.row[1]?1:0;             // camera side of the trail
    if(near<q.row[3]+(south?1.5:1.0)||flat<(south?1.6:.4))continue;
    const stand=fbm(x*.085+4,y*.085-2,3,91);
    let want=smooth(stand,.36,.60)*.92+.05;
    want*=1-.55*smooth(level,21,27);                 // the wood thins towards the crest
    want*=south&&near<8?.55:1;
    // Views kept open: up the gorge from the walk, and out over the lip of the yard.
    if(y<58&&y>14&&x<22&&x>-2&&water(x,y)<9)want*=.22;
    if(y>9&&y<22&&x<-9&&x>-27)want*=.35;
    if(x>13&&x<21.6&&y<-50.5)continue;               // the river, seen through the gate of the pass
    if(hash(i,j,3)>want)continue;
    const scale=.86+.62*hash(i,j,4)*(level>22?.6:1);
    if(!clear(x,y,.95))continue;
    const kind=pineKind(1000+i*97+j*13);
    if(veils(x,y,Math.min(1.55,scale),kind.trunkExtension)){veiled++;continue;}
    put(hash(i,j,6)<.55?'pine_a':'pine_b','pine-m1-'+(++n),x,y,Math.min(1.55,scale),kind);
  }
  console.log('pines',n,'left out for the view',veiled);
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
    if(slope<38&&wet>.6){
      const t=hash(i,j,26);
      if(t<.05+.16*smooth(grove,.45,.62)){const a=hash(i,j,27)<.5?'fern':hash(i,j,27)<.78?'shrub':'mountain-grass',s=.8+.55*hash(i,j,28);if(clear(x,y,.35))put(a,'under-m1-'+(++k),x,y,s);}
    }
  }
  return out;
}
