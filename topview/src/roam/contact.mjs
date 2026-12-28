import {height,inside,obstacles,waterLevel,deck} from "./land.mjs";
import {polar} from "./atlas.mjs";
export {HPX_STEP as STEP} from "../hpx-parameters.mjs";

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
// The valley and native HPX share the live removal set. LOS checks for
// NPCs, deliveries and arches must change the same tick a trunk falls.
let removed;
export function useCollision(collision){removed=collision.removed;}
export function column(x,y,z,r=0){
  const floor=deck(x,z);if(floor&&y<floor.y&&y>floor.y-floor.thickness)return floor;
  for(const o of cells.get(key(x,z))||empty){
    if(o.id&&removed?.(o.id))continue;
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
