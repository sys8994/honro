// The ferry below the pass. Everything here is computed, so none of it is downloaded.
// Metres, Y up, the river runs away from the viewer along -Z.
export const ambience={canopy:.045,river:.04};
export const cameras={
  landscape:{eye:[-1.1,2.75,10.6],target:[1.35,3.55,-8],fov:47},
  portrait:{eye:[.35,2.95,12.4],target:[1.75,4.0,-8],fov:62},
};
export const moon=[.115,.276,-.954];
export const places={
  pine:{at:[6.5,1.1],yaw:0,scale:1.22},
  cairn:{at:[3.95,-3.6],yaw:.7,scale:1.05},
  boat:{at:[2.0,.6],yaw:-.52},
  // Where the cord and the wishing cloths are tied: points on the pine's river bough.
  hook:[3.95,4.83,-.17],
  cloths:[{at:[4.37,4.78,.36],long:1.05,colour:0x8f2a1c,yaw:.3},{at:[4.45,4.76,.33],long:.72,colour:0xcdc3aa,yaw:1.1},
    {at:[4.86,4.58,.28],long:.88,colour:0x31465f,yaw:-.4},{at:[4.93,4.57,.27],long:1.18,colour:0xcdc3aa,yaw:.7},{at:[3.68,4.97,.2],long:.62,colour:0x8f2a1c,yaw:-.8}],
};
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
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
  const wall=(right?9:12)*smooth(edge,7,34)*(.45+.9*far)*(.55+.9*rough(x*.035+3,z*.035+8,3));
  const lumps=(rough(x*.33+40,z*.33+12,3)-.5)*(.5+far*2.2)*smooth(edge,.1,2.4);
  const knoll=Math.exp(-((x-6.6)**2/11+(z+.4)**2/9))*.72;
  return bank+wall+lumps+knoll-.12;
}
// Five ranges, far to near: what stands on the horizon at an azimuth (radians, 0 = down the river).
export function ridge(layer,a){
  const f=[2.1,2.9,3.7,5.1,6.8][layer],s=layer*31.7+4;
  const peak=1-Math.abs(rough(a*f+s,s*.37,5)*2-1);
  const gap=Math.exp(-(((a-.115)/[.17,.2,.24,.3,.36][layer])**2)); // The road goes through here.
  const lift=[.205,.168,.128,.088,.052][layer],swing=[.17,.15,.125,.095,.07][layer];
  const trees=layer>1?(rough(a*260+s,3.3,2)-.5)*[0,0,.004,.0075,.012][layer]:0;
  return lift+swing*(peak-.62)*1.5-gap*[.035,.075,.09,.075,.05][layer]+trees;
}
