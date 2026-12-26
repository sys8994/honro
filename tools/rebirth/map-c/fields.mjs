// Dry stone against a cut in the slope: the bank a village stands on and the
// steps of its fields. The cut itself is ground and carries everything; these
// rows only tell the game where to set the stones of its face
// (topview/src/rebirth/act1/facing.mjs). [x, y, height, turn, length, rise, lean]
import {clamp,curve,hash,within} from './land.mjs';

const fall=(land,x,y,e=land.cell*.6)=>{const gx=land.at(x+e,y)-land.at(x-e,y),gy=land.at(x,y+e)-land.at(x,y-e),l=Math.hypot(gx,gy)||1;return [-gx/l,-gy/l,l/(2*e)];};
// The cut through (x,y): its foot and its rise, followed straight down and up the slope.
function cut(land,x,y,steep){
  const [dx,dy,s]=fall(land,x,y);if(s<steep)return null;
  const reach=sign=>{let d=0;while(d<2.4&&fall(land,x+sign*dx*(d+.15),y+sign*dy*(d+.15))[2]>steep*.55)d+=.15;return d;};
  const down=reach(1),up=reach(-1),fx=x+dx*down,fy=y+dy*down,z=land.at(fx,fy),rise=land.at(x-dx*up,y-dy*up)-z;
  return {x:fx,y:fy,z,rise,run:down+up,turn:Math.atan2(dx,dy)};
}
const row=(c,length)=>[c.x,c.y,c.z,c.turn,length,c.rise,c.run].map(v=>+v.toFixed(2));

// Along a bank drawn with `land.wall`: whole, but for the gaps ways need.
export function bankFacing(land,line,{every=2.5,steep=.75,clear=1.3,low=.6}={}){
  const l=curve(line,every/10),out=[];
  for(let i=5;i<l.length;i+=10){
    const [x,y]=l[i],[px,py]=l[Math.max(0,i-3)],[qx,qy]=l[Math.min(l.length-1,i+3)],n=Math.hypot(qx-px,qy-py)||1,ax=-(qy-py)/n,ay=(qx-px)/n;
    let best=null;for(let d=-2.2;d<=2.2;d+=.2){const s=fall(land,x+ax*d,y+ay*d)[2];if(!best||s>best[0])best=[s,x+ax*d,y+ay*d];}
    const c=cut(land,best[1],best[2],steep);
    if(c&&c.rise>=low&&land.wayAt(c.x,c.y).d>clear)out.push(row(c,every*1.08));
  }
  return out;
}
// Every step inside a field cut by `land.terraces`; here and there the stones have slid away.
export function fieldFacing(land,poly,{every=2.1,steep=.7,clear=1.6,keep=.88,low=.5}={}){
  const {cell}=land,xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),spots=[],out=[];
  for(let y=Math.min(...ys);y<=Math.max(...ys);y+=cell/2)for(let x=Math.min(...xs);x<=Math.max(...xs);x+=cell/2)
    if(within(poly,x,y)>.3){const s=fall(land,x,y)[2];if(s>steep)spots.push([s,x,y]);}
  spots.sort((a,b)=>b[0]-a[0]);
  for(const [,x,y] of spots){
    if(out.some(o=>Math.hypot(o[0]-x,o[1]-y)<every))continue;
    const c=cut(land,x,y,steep);
    if(!c||c.rise<low||out.some(o=>Math.hypot(o[0]-c.x,o[1]-c.y)<every))continue;
    if(hash(out.length,poly.length,5)<keep&&land.wayAt(c.x,c.y).d>clear)out.push(row(c,clamp(every*1.3,1,3)));
  }
  return out;
}
