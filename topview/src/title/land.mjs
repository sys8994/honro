// The ferry below the pass. Everything here is computed, so none of it is downloaded.
// Metres, Y up, the river runs away from the viewer along -Z.
export const ambience={canopy:.045,river:.04};
export const cameras={
  landscape:{eye:[-1.3,2.75,10.3],target:[3.0,3.3,-2],fov:47},
  portrait:{eye:[.1,3.2,13.2],target:[4.8,3.5,-2],fov:60},
};
// A covered sky: the day comes from everywhere, a little more from up there.
export const day=[-.46,.80,.38];
export const places={
  pine:{at:[6.5,1.1],yaw:0,scale:1.22},
  jetty:{at:[2.95,1.35],yaw:.16,long:4.3},
  // The boundary: two guardian posts with a straw rope between them, soul knots tied along it.
  guards:[{at:[9.5,-.5],yaw:-.72,scale:1.26,lean:.04},{at:[11.35,1.15],yaw:-.88,scale:1.28,lean:-.07}],
  waymark:{at:[7.2,-4.4],yaw:-.50,scale:1.2,lean:.10},
  stone:{at:[3.35,-1.0],yaw:-.3,scale:1.12},
  cairn:{at:[7.9,3.1],yaw:.6,scale:.98},
  house:{at:[9.4,-21.5],yaw:-.62,scale:1.22},
  // Where the cord is tied: a point on the pine's river bough.
  hook:[3.95,4.83,-.17],
};
export const cord=1.5,lantern=1.55;
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// Trodden ground: from the jetty up between the posts to the house, and off past the viewer's right.
const trails=[[[2.6,1.35],[4.6,2.5],[7.4,1.9+.9],[9.2,1.9],[10.5,.35],[11.5,-3],[11,-8],[9.6,-13],[8.6,-18]],[[7.2,2.7],[8.6,5.2],[8.8,10],[7,15]]];
export function trail(x,z){
  let best=99;
  for(const line of trails)for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1],bx=line[i][0]-ax,bz=line[i][1]-az,t=Math.min(1,Math.max(0,((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz)));
    best=Math.min(best,Math.hypot(x-ax-bx*t,z-az-bz*t));
  }
  return best;
}
export const seeded=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
const cell=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
export function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return (cell(i,j)*(1-a)+cell(i+1,j)*a)*(1-b)+(cell(i,j+1)*(1-a)+cell(i+1,j+1)*a)*b;
}
export function rough(x,y,octaves=4){let sum=0,gain=.5,total=0;for(let i=0;i<octaves;i++){sum+=noise(x,y)*gain;total+=gain;x=x*2.03+17.1;y=y*2.01+9.7;gain*=.5;}return sum/total;}

// Centre and half-width of the stream at a distance.
export function stream(z){
  const d=8-z;
  return {x:-2.7+2.9*Math.sin(d*.082-.35)+d*.052+4.2*smooth(d,30,78)*Math.sin(d*.05+1.2),half:2.75+d*.022+.5*Math.sin(d*.19)};
}
export function height(x,z){
  const s=stream(z),side=x-s.x,edge=Math.abs(side)-s.half,far=smooth(8-z,18,95);
  if(edge<0)return -.12-.9*smooth(-edge,0,1.6);
  const right=side>0,climb=right?1:.8;
  const bank=.42*smooth(edge,-.05,.8)+.35*smooth(edge,.9,3.4)+climb*.105*Math.max(0,edge-2.2);
  const wall=(right?9:10)*smooth(edge,7,36)*(.62-.30*far)*(.35+1.15*rough(x*.05+3,z*.05+8,4));
  const lumps=(rough(x*.33+40,z*.33+12,3)-.5)*(.5+far*2.2)*smooth(edge,.1,2.4);
  const knoll=Math.exp(-((x-6.6)**2/11+(z+.4)**2/9))*.72;
  const worn=-.10*(1-smooth(trail(x,z),.35,1.15))*smooth(edge,.2,1.4);
  return bank+wall+lumps+knoll+worn-.12;
}
// Ranges, far to near: what stands on the horizon at an azimuth (radians, 0 = down the river).
export const ranges=4;
export function ridge(layer,a){
  const f=[2.3,2.9,3.4,4.2][layer],s=layer*31.7+4,x=a*f+s;
  const peak=1-Math.hypot(2*rough(x,s*.37,4)-1,.11),spur=1-Math.abs(2*rough(x*3.1+7,s*.71,3)-1);
  const valley=Math.exp(-(((a-[.02,.12,.0,.10][layer])/[.26,.30,.32,.36][layer])**2)); // The river comes from here.
  const trees=layer>1?(rough(a*170+s,3.3,2)-.5)*[0,0,.004,.008][layer]:0;
  return [.095,.070,.050,.034][layer]+(peak**2.4)*[.165,.125,.085,.050][layer]+(spur-.6)*[.045,.036,.024,.014][layer]-valley*[.040,.050,.045,.030][layer]+trees;
}
