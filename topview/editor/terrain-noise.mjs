export function terrainHash(seed,x,y) {
  let n=seed^Math.imul(x,0x9e3779b9)^Math.imul(y,0x85ebca6b);
  n=Math.imul(n^n>>>16,0x7feb352d);
  n=Math.imul(n^n>>>15,0x846ca68b);
  return ((n^n>>>16)>>>0)/0xffffffff;
}

export const terrainFade=t=>t*t*t*(t*(6*t-15)+10);

export function terrainNoise(seed,x,y) {
  const i=Math.floor(x),j=Math.floor(y),s=terrainFade(x-i),t=terrainFade(y-j);
  const a=terrainHash(seed,i,j),b=terrainHash(seed,i+1,j);
  const c=terrainHash(seed,i,j+1),d=terrainHash(seed,i+1,j+1);
  const top=a+(b-a)*s,bottom=c+(d-c)*s;
  return (top+(bottom-top)*t)*2-1;
}
