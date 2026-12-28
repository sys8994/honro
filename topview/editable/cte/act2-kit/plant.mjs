// What stands on the ground: seeded, thinned by rules, never in the way of
// feet, of water or of the lens.
import {clamp,lerp,smooth,round,hash,seedOf,fbm} from './form.mjs';
import {vegetationProfile} from '../../../src/cte/vegetation.mjs';

const loose=new Set(['rock_small','rock_large','schist','erratic','bedrock','cave-fallen-rock']);
const pines=/^(pine_|naru-pine)/;
/** Size of one asset at scale 1: r = radius on the ground, tall = height. */
export function sizeOf(asset,doodads){
  const p=doodads[asset];if(!p)throw Error('없는 배치물: '+asset);
  const s=p.act1Model?.solid,ax=p.act1Model?.axes??[1,1,1];
  const r=s?Math.max(s[0]*(p.collisionRings?1:1),s[1])/2:Math.max(p.rx??10,(p.ry??8)*1.45)/40;
  return {r:pines.test(asset)?.55:Math.max(.12,r),tall:s?s[2]:p.physical?.height??.6,solid:!!p.movement,mount:p.surfaceMount,axes:ax};
}

export function planter({plan,land,doodads,onRock,rects}){
  const taken=[],out=[],{seed}=plan,[px0,py0,px1,py1]=plan.play;
  const stand=[];
  for(const t of land.trails)for(let i=0;i<t.line.length;i+=2)stand.push(t.line[i].slice(0,3));
  for(const s of land.shelves){const r=s.r??Math.min(...(s.half??[4,4]));for(const [a,b] of [[0,0],[-.7,0],[.7,0],[0,-.7],[0,.7]])stand.push([s.at[0]+a*r,s.at[1]+b*r,s.at[2]]);}
  /** Would a body on walked ground vanish behind this? The lens hangs 42 degrees to the south. */
  const veils=(x,y,{low=0,high,half})=>{
    const base=land.at(x,y);let hidden=0;
    for(const [ax,ay,az] of stand){const dy=y-ay;if(dy<.6||dy>10||Math.abs(x-ax)>half)continue;const line=az+1+dy*.9;if(line>base+low&&line<base+high)hidden++;}
    return hidden>1;
  };
  const dry=(x,y)=>land.sample(land.wet,x,y);
  const about=(x,y)=>{
    const z=land.at(x,y),cave=land.cave?land.sample(land.cave,x,y):null;
    return {x,y,z,slope:land.slopeAt(x,y),way:land.sample(land.way,x,y),wet:dry(x,y),deep:land.sample(land.deep,x,y),
      wall:cave===null?99:-cave,roofed:plan.caves.some(c=>Number.isFinite(c.ceiling?.(x,y)??Infinity)),
      inside:x>px0&&x<px1&&y>py0&&y<py1};
  };
  // On a big map only what stands near is asked.
  const near=new Map(),wide=8;let filed=0,most=0;
  const crowd=(x,y,r)=>{
    for(;filed<taken.length;filed++){const t=taken[filed],key=Math.floor(t[0]/wide)+','+Math.floor(t[1]/wide);(near.get(key)??near.set(key,[]).get(key)).push(t);most=Math.max(most,t[2]);}
    const n=Math.ceil((most+r)/wide),i=Math.floor(x/wide),j=Math.floor(y/wide);
    for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++)for(const [p,q,c] of near.get((i+a)+','+(j+b))??[])if(Math.hypot(x-p,y-q)<=c+r)return true;
    return false;
  };
  const free=(x,y,r)=>!crowd(x,y,r)&&rects.every(q=>x<q.x-r||y<q.y-r||x>q.x+q.width+r||y>q.y+q.height+r);
  const pose=(asset,x,y,scale,s)=>{
    if(pines.test(asset))return {slopeAdapt:true,trunkExtension:round(1.6+hash(s,3)*1.2),variation:{version:1,seed:s,strength:.49,profile:'red-pine',parameters:{bend:round(hash(s,11)*2-1),crown:round(hash(s,12)*2-1),spread:round(hash(s,13)*2-1),tint:round(hash(s,14)*2-1)}}};
    const t=(land.slopeAt(x,y)-10)/22;
    return {...(vegetationProfile(asset)&&{slopeAdapt:true}),...(loose.has(asset)&&t>0?{zOffset:-round(.27*scale*Math.min(1,t))}:{})};
  };
  let serial=0;
  function scatter({id='wild'+(++serial),of,step=2.4,density=1,scale=[.8,1.35],way=[.6,99],slope=[0,38],wet=[.6,99],deep=1.6,wall=[-99,99],roofed,margin=4,gap=.15,veil=true,limit=600,where}){
    const s0=(seed+seedOf(id))%99991,kinds=(Array.isArray(of)?of.map(r=>Array.isArray(r)?r:[r,1]):Object.entries(of)).filter(([name])=>doodads[name]),sum=kinds.reduce((a,[,b])=>a+b,0);
    const {ox,oy,w,h,cell}=land;let count=0;if(!kinds.length)return 0;
    const x0=Math.max(ox+2,px0-margin),x1=Math.min(ox+w*cell-2,px1+margin),y0=Math.max(oy+2,py0-margin),y1=Math.min(oy+h*cell-2,py1+margin);
    for(let j=0;y0+j*step<y1;j++)for(let i=0;x0+i*step<x1;i++){
      if(count>=limit)return count;
      const x=x0+(i+.5+(hash(i,j,s0+1)-.5)*.95)*step,y=y0+(j+.5+(hash(i,j,s0+2)-.5)*.95)*step;
      if(x>=x1||y>=y1||where&&!where(x,y))continue;
      const a=about(x,y),want=typeof density==='function'?density(x,y,a):density;
      if(hash(i,j,s0+3)>want)continue;
      if(a.way<way[0]||a.way>way[1]||a.slope<slope[0]||a.slope>slope[1]||a.wet<wet[0]||a.wet>wet[1]||a.deep<deep||a.wall<wall[0]||a.wall>wall[1]||roofed!==undefined&&a.roofed!==roofed)continue;
      let pick=hash(i,j,s0+4)*sum,asset=kinds[0][0];for(const [name,weight] of kinds){pick-=weight;if(pick<=0){asset=name;break;}}
      const size=lerp(...scale,hash(i,j,s0+5)),{r,tall}=sizeOf(asset,doodads),foot=r*size;
      if(land.voids[Math.floor((y-oy)/cell)*w+Math.floor((x-ox)/cell)]||onRock(x,y,foot+.35)||!free(x,y,foot+gap))continue;
      if(veil&&tall*size>1.1&&veils(x,y,pines.test(asset)?{low:2.4*size+2,high:6.8*size+2,half:1.9*size}:{high:tall*size,half:foot+.35}))continue;
      const s=1000+s0+i*97+j*13;
      out.push({asset,id:`${id}-${++count}`,kind:'doodad',x:round(x),y:round(y),rotation:round(hash(s,5)*6.283),scale:round(clamp(size,.55,1.6)),surfaceId:'ground',...pose(asset,x,y,size,s)});
      taken.push([x,y,foot]);
    }
    return count;
  }
  /** Ready mixes. `density` 0..1 multiplies the usual amount. */
  const mixes={
    woods:({density=1,...o})=>scatter({id:'pine',of:{pine_a:55,pine_b:45},step:2.6,scale:[.86,1.5],way:[1.3,26],slope:[0,47],wet:[1.5,99],roofed:false,limit:260,
      density:(x,y,a)=>density*(smooth(fbm(x*.058+4,y*.058-2,3,seed+91),.48,.63)*.8*(.35+.65*smooth(a.way,1,8))+.03),...o}),
    brush:({density=1,...o})=>scatter({id:'brush',of:{fern:50,shrub:28,'mountain-grass':22},step:1.9,scale:[.8,1.35],way:[.5,22],slope:[0,38],roofed:false,veil:false,limit:320,
      density:(x,y)=>density*(.015+.40*smooth(fbm(x*.13,y*.13,3,seed+95),.52,.66)),...o}),
    scree:({density=1,...o})=>scatter({id:'scree',of:{rock_large:30,schist:30,rock_small:40},step:2.1,scale:[.7,1.25],way:[.8,24],slope:[18,46],limit:140,density:(x,y,a)=>density*(.05+.16*smooth(a.slope,24,42)),...o}),
    bank:({density=1,...o})=>scatter({id:'bank',of:{washstones:40,rock_small:60},step:1.7,scale:[.7,1.3],way:[.7,99],slope:[0,46],wet:[.15,2.6],limit:120,density:.30*density,...o}),
    cover:({density=1,...o})=>scatter({id:'cover',of:{rock_large:50,schist:30,rock_small:20},step:5.2,scale:[.8,1.15],way:[-1.6,3.2],slope:[0,24],limit:40,density:.20*density,...o}),
    cavern:({density=1,...o})=>scatter({id:'cavern',of:{'cave-stalagmite':40,'cave-fallen-rock':16,schist:22,rock_small:22},step:1.8,scale:[.65,1.55],way:[.5,99],slope:[0,34],wall:[-.5,99],roofed:true,limit:240,
      density:(x,y,a)=>density*(.03+.30*(1-smooth(a.wall,1,9))+.42*smooth(fbm(x*.13,y*.13,3,seed+97),.52,.66)),...o}),
    fungi:({density=1,...o})=>scatter({id:'fungi',of:{'cave-fungi':1},step:1.6,scale:[.7,1.5],way:[.2,99],slope:[0,34],roofed:true,veil:false,limit:70,
      density:(x,y,a)=>density*.5*smooth(fbm(x*.16,y*.16,3,seed+99),.56,.68)*(a.wet<5||a.wall<4?1:.3),...o}),
  };
  return {out,taken,scatter,mixes,about,veils,free};
}
