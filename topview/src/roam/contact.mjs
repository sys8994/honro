import {height,inside,obstacles,waterLevel,support,deck} from './land.mjs';
import {heroes,polar} from './atlas.mjs';
import {launchOrigin} from './cast-origin.mjs';
import {integrateWorld} from '../inverse-ballistics.mjs';

// Point queries share the same solid columns for footing, camera, sight and fire.
const cells=new Map(), empty=[];
const key=(x,z)=>Math.floor(x/8)*4096+Math.floor(z/8);
for(const o of obstacles){
  const margin=o.r+1.5,solid={...o,base:height(o.x,o.z)};
  for(let x=Math.floor((o.x-margin)/8);x<=Math.floor((o.x+margin)/8);x++)
    for(let z=Math.floor((o.z-margin)/8);z<=Math.floor((o.z+margin)/8);z++){
      const k=x*4096+z;
      if(!cells.has(k))cells.set(k,[]);
      cells.get(k).push(solid);
    }
}
export function column(x,y,z,r=0){
  const floor=deck(x,z);if(floor&&y<floor.y&&y>floor.y-floor.thickness)return floor;
  for(const o of cells.get(key(x,z))||empty){
    if(y<o.base+o.h&&y>o.base-2&&(x-o.x)**2+(z-o.z)**2<(r+o.r)**2)return o;
  }
}
export function freePoint(p,space=.55){
  for(let i=0;i<400;i++){
    const {x,z}=polar(p,2.39996*i,Math.sqrt(i)*.55),y=height(x,z);
    if(inside(x,z)&&y>waterLevel+.06&&!column(x,y+.05,z,space)&&
       Math.abs(y-height(x+.5,z))<.45&&Math.abs(y-height(x,z-.5))<.45)return {x,y,z};
  }
  return {...p,y:height(p.x,p.z)};
}
export function clear(a,b,raise=1.1,end=raise){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*3);
  for(let i=1;i<n;i++){
    const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+raise+(b.y+end-a.y-raise)*t;
    if(y<height(x,z)||column(x,y,z))return false;
  }
  return true;
}
// Rise per horizontal metre. Measure the face under the feet as well as the
// stride so that creeping or zigzagging cannot turn a sheer wall into stairs.
const grade=2.6;  // The bank east of the broken bridge reaches 2.55.
function steep(x,z){
  const dx=height(x+.25,z)-height(x-.25,z),dz=height(x,z+.25)-height(x,z-.25);
  return dx*dx+dz*dz>(.5*grade)**2;
}
export function walk(p,dx,dz,dt,gravity=19){
  const was=p.grounded,x0=p.x,z0=p.z;
  function move(x,z){
    if(!inside(x,z))return false;
    const y=support(x,z,p.y+.42);
    if(y>p.y+(was?.42:.09)||column(x,Math.max(p.y,y)+.01,z,.32))return false;
    // The first board of a bridge or pier is a real, discontinuous step.
    // A jump can clear the edge of a drop. It cannot use the steep face as
    // another foothold. 2.25 m covers the full jump even with the wind shoes.
    const climbing=was?y>p.y:p.y-y<2.25&&y>height(x0,z0);
    if(climbing&&deck(x,z)?.y!==y&&
       (was&&y-p.y>grade*Math.hypot(x-x0,z-z0)||steep(x,z)))return false;
    p.x=x;p.z=z;return true;
  }
  if(!move(p.x+dx,p.z+dz)&&!move(p.x+dx,p.z))move(p.x,p.z+dz);
  const floor=support(p.x,p.z,p.y+.42);
  p.vy-=gravity*dt;p.y+=p.vy*dt;
  const snap=was?Math.min(.25,grade*Math.hypot(p.x-x0,p.z-z0)):0;
  p.grounded=p.y<=floor+snap;
  let impact=0;
  if(p.grounded){
    if(!was)impact=Math.max(0,-p.vy-11);
    p.y=floor;p.vy=0;
  }
  return impact;
}

export function shoot(p,id,charge,special,wind,power){
  const hero=heroes[id],{yaw,pitch}=p;
  const start=launchOrigin(hero.kind,p.x,p.y,p.z,yaw,pitch,charge);
  const speed=hero.velocity*(.33+.67*charge),v=speed*Math.cos(pitch);
  return {...start,vx:Math.sin(yaw)*v,vz:-Math.cos(yaw)*v,vy:speed*Math.sin(pitch),
    acc:{x:wind.x,y:id===2?-5:-12,z:wind.z},hero:id,age:0,charge,special,
    radius:hero.blast*(special?1.7:1),bounces:id===1&&special?2:0,
    damage:hero.damage*(.52+.65*charge)*(special?1.65:1)*power,
    push:hero.force*(.5+.8*charge)*(special?1.8:1),from:{x:p.x,y:p.y+1.2,z:p.z}};
}
// Same fixed integration, substeps and first surface for the guide and live rounds.
// Only actor motion is unknown to the guide. No retargeting on release.
export const STEP=1/60;
export function advance(b,hittable){
  const next=integrateWorld(b,{x:b.vx,y:b.vy,z:b.vz},b.acc,.045,STEP);
  b.age+=STEP;
  const a=b.from||{x:b.x,y:b.y,z:b.z};delete b.from;
  const len=Math.hypot(next.x-a.x,next.y-a.y,next.z-a.z),steps=Math.max(1,Math.ceil(len/.14));
  for(let i=1;i<=steps;i++){
    const t=i/steps,x=a.x+(next.x-a.x)*t,y=a.y+(next.y-a.y)*t,z=a.z+(next.z-a.z)*t;
    const floor=height(x,z),o=column(x,y,z,.04);
    const water=y<=waterLevel&&floor<waterLevel;
    let hit=null;
    if(!o&&!water&&y>floor){
      for(const actor of hittable){
        if(actor.dead)continue;
        const r=actor.r||.52,h=actor.h||1.75;
        if(y>actor.y-.06&&y<actor.y+h&&(actor.x-x)**2+(actor.z-z)**2<r*r){hit=actor;break;}
      }
      if(!hit)continue;
    }
    Object.assign(b,{x,y,z});
    if(!hit&&!water&&b.bounces>0){
      let nx=o?.thickness?0:o?x-o.x:height(x-.12,z)-height(x+.12,z);
      let nz=o?.thickness?0:o?z-o.z:height(x,z-.12)-height(x,z+.12);
      let ny=o&&!o.thickness?0:.24;
      const n=Math.hypot(nx,ny,nz)||1;nx/=n;ny/=n;nz/=n;
      const d=2*(nx*b.vx+ny*b.vy+nz*b.vz);
      b.vx=(b.vx-d*nx)*.84;b.vy=(b.vy-d*ny)*.84;b.vz=(b.vz-d*nz)*.84;
      b.x+=nx*.23;b.y+=ny*.23;b.z+=nz*.23;b.bounces--;return;
    }
    return {hit,water};
  }
  Object.assign(b,next);
  if(b.age>5||!inside(b.x,b.z))return {outside:true};
}
export function guide(b,targets){
  const points=[{x:b.x,y:b.y,z:b.z}];
  for(let i=0;i<300;i++){
    const contact=advance(b,targets);
    if(i%3===2||contact)points.push({x:b.x,y:b.y,z:b.z});
    if(contact)return {points,contact,at:b};
  }
  return {points,at:b};
}
