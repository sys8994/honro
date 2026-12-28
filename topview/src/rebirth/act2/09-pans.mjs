// The noise of the map kit (editable/cte/act2-kit/form.mjs), so that both read the same line.
const lerp=(a,b,t)=>a+(b-a)*t,smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const hash=(i,j=0,s=0)=>{let h=Math.imul(i|0,374761393)^Math.imul(j|0,668265263)^Math.imul(s|0,2147483647);h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return ((h^h>>>13)>>>0)/4294967296;};
const noise=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v);};
function fbm(x,y,octaves=4,s=0){let a=.5,t=0,n=0;for(let k=0;k<octaves;k++){t+=a*noise(x,y,s+k*17);n+=a;a*=.5;x=x*2.03+11.3;y=y*2.03-7.7;}return t/n;}

const dried=row=>Object.assign(row,{dry:true});

// The pans of chapter 19, as the map builds them and as they are drawn. Where the water comes over a brim it slows at
// the edges and lays down a rim, always bowed downhill: so each level is a gathering of rounds, great and small, and the
// next lower looks out from under it. A row is one level: height of its water, then x, y, radius of its rounds.
export const pans=[
  // The brook from the split in the rock down to them,
  [6.05,[106.1,17.4,1.5],[105.9,18.7,1.5],[105.6,20,1.5]],
  [5.25,[105,22.6,1.6],[104.7,24.6,2.3],[104.7,26.4,1.7],[103.9,28,1.5]],
  // a bowl under the gallery wall that fills by the drop,
  [4.74,[87.4,30.3,1.7],[88.9,31.3,1.4]],
  [4.55,[102.8,30.2,1.5],[101.6,31.5,1.6],[100.4,32.6,1.5]],
  [3.8,[99.2,33.8,1.5],[98.2,35.2,1.5]],
  [3.05,[97,37.3,1.4],[95.6,39.6,2.3],[93.2,40.9,1.3]],
  [2.5,[90.4,41.6,3.5],[93.9,43.4,1.5],[86.9,40.2,1.6],[88,44.3,1.1]],
  [1.9,[86,44.8,4.4],[91.8,46.6,2.5],[94.3,46.2,1],[81.8,42.4,1.7],[82.2,47.4,1.3]],
  [1.3,[91,50.4,2.9],[81.2,47.6,2.7],[87.2,50,1.7],[79,44.6,1.2],[84.6,50.3,1],[94.2,50.6,1.2]],
  [.72,[85.4,53.2,4.7],[92.2,54.4,1.9],[79.8,51.2,1.8],[90.5,56.4,1.1],[81,55.4,1.4]],
  [.17,[84,58.6,3.7],[89.4,59.4,3],[87.6,62.9,2.3],[93,58.2,1.3],[80.4,57.8,1.1],[91,62.6,1.3]],
  // the ones it has left, where the village comes in and sets its baskets down,
  dried([.1,[86.2,73.4,2.4],[83.3,71.7,1.8],[83.7,74.4,1.3]]),
  // and what goes on past the feet of whoever has just come in, and down beside the people going home.
  [-.04,[91.2,65.2,1.6],[91.9,67,1.5],[91.8,69,1.55],[91.6,70.8,1.6]],
  [-.95,[91.2,73.2,1.6],[91.4,75.2,1.7],[91.2,77.2,1.5],[90.8,79,1.5]]];

/** How far a place is from the edge of the nearest round and of the next nearest of one level; less than nothing inside. */
export function edgeOf(i,x,y){
  const wx=x+(fbm(x*.42,y*.42,2,201)-.5)*1.7,wy=y+(fbm(x*.42+7,y*.42,2,203)-.5)*1.7;let a=9,b=9;
  for(let j=1;j<pans[i].length;j++){const [px,py,r]=pans[i][j],q=Math.hypot(wx-px,wy-py)-r;if(q<a){b=a;a=q;}else if(q<b)b=q;}
  return [a,b];
}
/** The same for one round. */
edgeOf.one=([px,py,r],x,y)=>[Math.hypot(x+(fbm(x*.42,y*.42,2,201)-.5)*1.7-px,y+(fbm(x*.42+7,y*.42,2,203)-.5)*1.7-py)-r];
/** Which level a place belongs to: the highest that reaches it, or -1. */
export function rankAt(x,y){for(let i=0;i<pans.length;i++)if(edgeOf(i,x,y)[0]<0)return i;return -1;}
/** Distance to any of them, without their waver. */
export function away(x,y){let d=99;for(const [,...rounds] of pans)for(const [px,py,r] of rounds)d=Math.min(d,Math.hypot(x-px,y-py)-r);return d;}

// The ground carries a rim one step wide round every level, tight to the water. What stands a finger above it is drawn (pans.mjs).
const step=.8,brim=(x,y,own)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const q=rankAt(x+i*step,y+j*step);if(q<0||q>own)return true;}return false;};
export function panAt(x,y,z){
  if(away(x,y)>3.6)return z;
  let own=-1,over=9,above=0,best=9,near=0,a=9;
  for(let i=0;i<pans.length;i++){const [d]=edgeOf(i,x,y);
    if(d<best){best=d;near=pans[i][0];}
    if(d<0){own=i;a=d;break;}
    if(d<over){over=d;above=pans[i][0];}}
  if(own<0)return best>1.9?z:lerp(near+.004,z,smooth(best,.05,1.7));
  const level=pans[own][0],floor=level-(pans[own].dry?.15:.29)*(.75+.5*fbm(x*.3,y*.3,2,217)),h=brim(x,y,own)?level+.004:lerp(level,floor,smooth(-a,0,1));
  return over<1.3?Math.max(h,lerp(above+.004,floor,smooth(over,0,1.15))):h;
}
