// Room for people: ground that is parted, so that one place is not seen from the next.
// These only part and close. What is inside is written by hand, once, for that place.
import {fencePath} from '../../../src/cte/boundaries.mjs';
import * as form from '../act2-kit/form.mjs';
const {curve,nearest,smooth,fbm,lerp}=form;

/** A wall round a piece of ground. `points` go once round; `open`: [[x,y,width],…] where one walks through. */
export function enclosure(k,id,points,{style='drystone',open=[],curve:bent=true}={}){
  // It begins and ends at its first opening, or in the middle of its first side.
  const n=points.length;let ring=points;
  if(open.length){let best=[Infinity,0];for(let i=0;i<n;i++){const [a,b]=[points[i],points[(i+1)%n]],l=(b[0]-a[0])**2+(b[1]-a[1])**2,t=Math.max(0,Math.min(1,((open[0][0]-a[0])*(b[0]-a[0])+(open[0][1]-a[1])*(b[1]-a[1]))/l)),d=Math.hypot(a[0]+(b[0]-a[0])*t-open[0][0],a[1]+(b[1]-a[1])*t-open[0][1]);if(d<best[0])best=[d,i];}
    const i=best[1];ring=[open[0].slice(0,2),...Array.from({length:n},(_,j)=>points[(i+1+j)%n]),open[0].slice(0,2)];}
  else ring=[...points,points[0]];
  const path=fencePath({id,style,points:ring,curve:bent,gaps:[]}),L=path.length,gaps=[];
  for(const [i,[x,y,w=1.8]] of open.entries()){
    if(!i){gaps.push([0,w/2],[L-w/2,L]);continue;}
    let at=0,low=Infinity;for(let s=1;s<path.points.length;s++){const [a,b]=[path.points[s-1],path.points[s]],l=(b[0]-a[0])**2+(b[1]-a[1])**2,t=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(y-a[1])*(b[1]-a[1]))/l)),d=Math.hypot(a[0]+(b[0]-a[0])*t-x,a[1]+(b[1]-a[1])*t-y);if(d<low){low=d;at=path.sums[s-1]+t*Math.sqrt(l);}}
    gaps.push([Math.max(0,at-w/2),Math.min(L,at+w/2)]);}
  gaps.sort((a,b)=>a[0]-b[0]);
  for(let i=1;i<gaps.length;i++)if(gaps[i][0]<gaps[i-1][1]){gaps[i-1][1]=Math.max(gaps[i][1],gaps[i-1][1]);gaps.splice(i--,1);}
  k.wall(id,ring,{style,curve:bent,gaps:gaps.map(g=>g.map(v=>+v.toFixed(2)))});return k;
}
/** A way worn or cut below the ground beside it, so that one walks between banks. */
export function sunken(k,line,{deep=1.6,half=1.5,bank=1.5,mouth=5,wander=.5}={}){
  const path=curve(line,1),ends=[path[0],path.at(-1)];
  k.form((x,y,z,c)=>{const q=nearest(path,x,y);if(q.d>half+bank+1)return z;const e=Math.min(...ends.map(p=>Math.hypot(p[0]-x,p[1]-y)));
    return z-deep*smooth(e,0,mouth)*(1-smooth(q.d+(fbm(x*.4,y*.4,2,31)-.5)*wander*2,half,half+bank));});return k;
}
/** Growth that closes round a clearing. `door`: [[bearing in degrees, 0 east, 90 south, width in degrees],…] */
export function thicket(k,id,[cx,cy],[inner,outer],{of,door=[],step=1.9,scale=[.8,1.3],full=.9,flat=1}={}){
  k.scatter({id,of,step,scale,slope:[0,44],way:[1.1,99],limit:90,density:(x,y)=>{const dx=x-cx,dy=(y-cy)/flat,r=Math.hypot(dx,dy);if(r<inner||r>outer)return 0;const a=Math.atan2(dy,dx)*180/Math.PI;return door.some(([b,w])=>Math.abs(((a-b+540)%360)-180)<w/2)?0:full;}});return k;
}
